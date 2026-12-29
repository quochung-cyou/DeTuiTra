import { db } from './config';
import { collection, doc, onSnapshot, setDoc, addDoc, getDoc, getDocs, updateDoc, deleteDoc, query, where, orderBy, serverTimestamp, Timestamp } from 'firebase/firestore';
import { Transaction } from '@/types';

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

  const committed = setDoc(docRef, filteredData).then(() => {
    void notifyTransactionMembers(newTransaction); // fire-and-forget
  });
  return { transaction: newTransaction, committed };
};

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

const mapTransactionDoc = (d: { id: string; data: (o?: any) => any }): Transaction => {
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
    
    // Add updated timestamp
    await updateDoc(docRef, {
      ...transactionData,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    console.error('Error updating transaction:', error);
    throw error;
  }
};

/**
 * Delete a transaction
 * @param transactionId Transaction ID
 * @returns Promise that resolves when deletion is complete
 */
export const deleteTransaction = async (transactionId: string): Promise<void> => {
  try {
    const docRef = doc(db, TRANSACTIONS_COLLECTION, transactionId);
    await deleteDoc(docRef);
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

/**
 * One-shot read of every transaction in several funds (home overview). Firestore `in` accepts up to 30 values;
 * chunks run in parallel. Served from the persistent cache when offline.
 */
export const getTransactionsForFunds = async (fundIds: string[]): Promise<Transaction[]> => {
  const chunks: string[][] = [];
  for (let i = 0; i < fundIds.length; i += 10) chunks.push(fundIds.slice(i, i + 10));
  const snaps = await Promise.all(chunks.map((ids) => getDocs(query(transactionsRef, where('fundId', 'in', ids)))));
  return snaps.flatMap((s) => s.docs.map(mapTransactionDoc));
};
