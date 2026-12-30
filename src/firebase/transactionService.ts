import { db } from './config';
import { type DocumentData, collection, doc, onSnapshot, writeBatch, setDoc, updateDoc, deleteDoc, addDoc, getDoc, getDocs, query, where, orderBy, serverTimestamp, Timestamp } from 'firebase/firestore';
import { Transaction } from '@/types';
import { deltaOf, mergeDelta, parseStats } from '@/utils/fundStats';
import { fundStatsRef, stageStatsUpdate } from './fundStatsWrite';
import type { WriteBatch } from 'firebase/firestore';

// We'll dynamically import the messaging service to prevent initialization issues

// Collection reference
const TRANSACTIONS_COLLECTION = 'transactions';
const transactionsRef = collection(db, TRANSACTIONS_COLLECTION);

/**
 * Create a transaction optimistically.
 * The id is generated client-side so the caller can show the row immediately; `committed`
 * resolves when the server has acknowledged the write. Notification fan-out (fund read, creator
 * lookup, notification write...) runs in the background and never blocks the UI.
 */
export const createTransactionOptimistic = (
  transaction: Omit<Transaction, 'id' | 'createdAt'>
): { transaction: Transaction; committed: Promise<void> } => {
  const now = Date.now();
  const description = transaction.description || 'Giao dịch';
  const amount = typeof transaction.amount === 'number' ? transaction.amount : 0;
  const splits = Array.isArray(transaction.splits) ? transaction.splits : [];

  const docRef = doc(transactionsRef); // client-generated id, no round trip
  const filteredData = Object.fromEntries(
    Object.entries({
      ...transaction,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
      date: now,
      splits,
      amount,
      description,
    }).filter(([_, v]) => v !== undefined)
  );

  const newTransaction = { ...transaction, id: docRef.id, createdAt: now, updatedAt: now, date: now, splits, amount, description } as Transaction;

  // The aggregate (fundStats/{fundId}) is updated in the SAME atomic batch as the transaction itself.
  const batch = writeBatch(db);
  batch.set(docRef, filteredData);
  stageStatsUpdate(batch, transaction.fundId, deltaOf(newTransaction), newTransaction);
  const committed = commitOrFallback(batch, () => setDoc(docRef, filteredData)).then(() => {
    void notifyTransactionMembers(newTransaction); // fire-and-forget
  });
  return { transaction: newTransaction, committed };
};


/**
 * Commit a transaction write together with its fundStats update. If only the aggregate is rejected
 * (security rules not published yet) redo the transaction write on its own: the aggregate is a cache that
 * the self-healing loader rebuilds from the transactions, so it must never be able to block a real write.
 */
async function commitOrFallback(batch: WriteBatch, withoutStats: () => Promise<void>): Promise<void> {
  try {
    await batch.commit();
  } catch (error) {
    if ((error as { code?: string }).code !== 'permission-denied') throw error;
    console.warn('fundStats write rejected, saving the transaction without the aggregate');
    await withoutStats();
  }
}

async function notifyTransactionMembers(t: Transaction): Promise<void> {
  try {
    const fundDoc = await getDoc(doc(db, 'funds', t.fundId));
    const members: string[] = fundDoc.exists() ? fundDoc.data().members || [] : [];
    if (members.length === 0) return;
    const messagingService = await import('./messagingService');
    await messagingService.sendTransactionNotification(t.paidBy, t.fundId, t.id, t.description, t.amount, members);
  } catch (error) {
    // Never fail the transaction because notifications failed
    console.error('Error sending transaction notifications:', error);
  }
}

/**
 * Create a new transaction (awaits the server acknowledgement)
 * @param transaction Transaction data without id and createdAt
 * @returns The created transaction with ID
 */
export const createTransaction = async (
  transaction: Omit<Transaction, 'id' | 'createdAt'>
): Promise<Transaction> => {
  const { transaction: created, committed } = createTransactionOptimistic(transaction);
  await committed;
  return created;
};

const mapTransactionDoc = (d: { id: string; data: (o?: { serverTimestamps?: 'estimate' | 'previous' | 'none' }) => DocumentData }): Transaction => {
  const data = d.data({ serverTimestamps: 'estimate' });
  let createdAt = Date.now();
  if (data.createdAt instanceof Timestamp) createdAt = data.createdAt.toMillis();
  else if (typeof data.createdAt === 'number') createdAt = data.createdAt;
  let date = createdAt;
  if (data.date instanceof Timestamp) date = data.date.toMillis();
  else if (typeof data.date === 'number') date = data.date;
  return {
    ...data,
    id: d.id,
    createdAt,
    date,
    splits: Array.isArray(data.splits) ? data.splits : [],
    amount: typeof data.amount === 'number' ? data.amount : 0,
    description: data.description || 'Giao dịch',
  } as Transaction;
};

/**
 * Realtime subscription to a fund's transactions: one initial load (cache first when available),
 * then only deltas. Replaces re-downloading every transaction on a 30s timer.
 */
export const subscribeFundTransactions = (
  fundId: string,
  onData: (transactions: Transaction[]) => void,
  onError?: (error: Error) => void
): (() => void) =>
  onSnapshot(
    query(transactionsRef, where('fundId', '==', fundId)),
    (snapshot) => onData(snapshot.docs.map(mapTransactionDoc)),
    (error) => onError?.(error)
  );

/**
 * Get all transactions for a fund
 * @param fundId Fund ID
 * @returns Array of transactions
 */
export const getFundTransactions = async (fundId: string): Promise<Transaction[]> => {
  try {
    // Query transactions for the fund
    const q = query(
      transactionsRef, 
      where('fundId', '==', fundId)
      // Remove orderBy to avoid index issues
    );
    
    const querySnapshot = await getDocs(q);
    
    return querySnapshot.docs.map(doc => {
      const data = doc.data();
      
      // Convert Firestore Timestamp to milliseconds
      let createdAt = Date.now();
      if (data.createdAt instanceof Timestamp) {
        createdAt = data.createdAt.toMillis();
      } else if (typeof data.createdAt === 'number') {
        createdAt = data.createdAt;
      }
      
      // Ensure date field exists
      let date = createdAt;
      if (data.date instanceof Timestamp) {
        date = data.date.toMillis();
      } else if (typeof data.date === 'number') {
        date = data.date;
      }
      
      // Create a complete transaction object
      return {
        ...data,
        id: doc.id,
        createdAt,
        date,
        // Ensure splits is always an array
        splits: Array.isArray(data.splits) ? data.splits : [],
        // Ensure amount is a number
        amount: typeof data.amount === 'number' ? data.amount : 0,
        // Ensure description is a string
        description: data.description || 'Giao dịch',
      } as Transaction;
    });
  } catch (error) {
    console.error('Error getting fund transactions:', error);
    throw error;
  }
};

/**
 * Get a transaction by ID
 * @param transactionId Transaction ID
 * @returns Transaction data or null if not found
 */
export const getTransactionById = async (transactionId: string): Promise<Transaction | null> => {
  try {
    const docRef = doc(db, TRANSACTIONS_COLLECTION, transactionId);
    const docSnap = await getDoc(docRef);
    
    if (docSnap.exists()) {
      const data = docSnap.data();
      // Convert Firestore Timestamp to milliseconds
      const createdAt = data.createdAt instanceof Timestamp 
        ? data.createdAt.toMillis() 
        : Date.now();
      
      return {
        ...data,
        id: docSnap.id,
        createdAt,
      } as Transaction;
    }
    
    return null;
  } catch (error) {
    console.error('Error getting transaction:', error);
    throw error;
  }
};

/**
 * Update a transaction
 * @param transactionId Transaction ID
 * @param transactionData Updated transaction data
 * @returns Promise that resolves when update is complete
 */
export const updateTransaction = async (
  transactionId: string, 
  transactionData: Partial<Omit<Transaction, 'id' | 'createdAt'>>
): Promise<void> => {
  try {
    const docRef = doc(db, TRANSACTIONS_COLLECTION, transactionId);
    const snap = await getDoc(docRef);
    const batch = writeBatch(db);
    batch.update(docRef, { ...transactionData, updatedAt: serverTimestamp() });
    if (snap.exists()) {
      // update = reverse(old) + apply(new), merged into one delta
      const old = mapTransactionDoc(snap);
      const next = { ...old, ...transactionData } as Transaction;
      const isLast = parseStats((await getDoc(fundStatsRef(old.fundId)).catch(() => null))?.data())?.lastTx?.id === transactionId;
      stageStatsUpdate(batch, old.fundId, mergeDelta(deltaOf(old, -1), deltaOf(next)), isLast ? next : undefined);
    }
    await commitOrFallback(batch, () => updateDoc(docRef, { ...transactionData, updatedAt: serverTimestamp() }));
  } catch (error) {
    console.error('Error updating transaction:', error);
    throw error;
  }
};

/**
 * Delete a transaction (and take its contribution out of the fund aggregate, atomically)
 * @param transactionId Transaction ID
 * @returns Promise that resolves when deletion is complete
 */
export const deleteTransaction = async (transactionId: string): Promise<void> => {
  try {
    const docRef = doc(db, TRANSACTIONS_COLLECTION, transactionId);
    const snap = await getDoc(docRef);
    const batch = writeBatch(db);
    batch.delete(docRef);
    if (snap.exists()) {
      const old = mapTransactionDoc(snap);
      const isLast = parseStats((await getDoc(fundStatsRef(old.fundId)).catch(() => null))?.data())?.lastTx?.id === transactionId;
      // a deleted "latest" is cleared; the next self-healing read restores it from the transactions
      stageStatsUpdate(batch, old.fundId, deltaOf(old, -1), isLast ? 'clear' : undefined);
    }
    await commitOrFallback(batch, () => deleteDoc(docRef));
  } catch (error) {
    console.error('Error deleting transaction:', error);
    throw error;
  }
};

/**
 * Get transactions by user (where user is payer or included in splits)
 * @param userId User ID
 * @returns Array of transactions
 */
export const getUserTransactions = async (userId: string): Promise<Transaction[]> => {
  try {
    // First get transactions where user is payer
    const payerQuery = query(
      transactionsRef, 
      where('paidBy', '==', userId),
      orderBy('date', 'desc')
    );
    
    const payerSnapshot = await getDocs(payerQuery);
    const payerTransactions = payerSnapshot.docs.map(doc => {
      const data = doc.data();
      const createdAt = data.createdAt instanceof Timestamp 
        ? data.createdAt.toMillis() 
        : Date.now();
      
      return {
        ...data,
        id: doc.id,
        createdAt,
      } as Transaction;
    });
    
    // Unfortunately, Firestore doesn't support array-contains queries on nested fields
    // So we need to get all transactions and filter client-side for splits
    // In a production app, you might want to denormalize this data for better querying
    const allTransactionsQuery = query(
      transactionsRef,
      orderBy('date', 'desc')
    );
    
    const allSnapshot = await getDocs(allTransactionsQuery);
    const splitTransactions = allSnapshot.docs
      .map(doc => {
        const data = doc.data();
        const createdAt = data.createdAt instanceof Timestamp 
          ? data.createdAt.toMillis() 
          : Date.now();
        
        return {
          ...data,
          id: doc.id,
          createdAt,
        } as Transaction;
      })
      .filter(transaction => 
        transaction.splits.some(split => split.userId === userId)
      );
    
    // Combine and deduplicate transactions
    const allUserTransactions = [...payerTransactions, ...splitTransactions];
    const uniqueTransactions = Array.from(
      new Map(allUserTransactions.map(item => [item.id, item])).values()
    );
    
    return uniqueTransactions;
  } catch (error) {
    console.error('Error getting user transactions:', error);
    throw error;
  }
};
