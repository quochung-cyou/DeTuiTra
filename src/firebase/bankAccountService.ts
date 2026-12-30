import { doc, getDoc, updateDoc } from 'firebase/firestore';
import { db } from './config';
import type { BankAccount, User } from '@/types';

/** Fresh copy of my profile (the context copy can lag behind a just-saved bank account). */
export const fetchProfile = async (fallback: User): Promise<User> => {
  const snap = await getDoc(doc(db, 'users', fallback.id));
  if (!snap.exists()) return fallback;
  const d = snap.data();
  return {
    id: snap.id,
    displayName: d.displayName || fallback.displayName,
    email: d.email || fallback.email,
    photoURL: d.photoURL || fallback.photoURL,
    bankAccount: d.bankAccount || undefined,
  };
};

/** `null` clears the bank account. */
export const saveBankAccount = (userId: string, bankAccount: BankAccount | null): Promise<void> =>
  updateDoc(doc(db, 'users', userId), { bankAccount, updatedAt: Date.now() });
