import {
  arrayUnion, collection, type DocumentData, deleteDoc, doc, getDoc, getDocs, increment, query, serverTimestamp, setDoc, Timestamp, updateDoc,
  where, writeBatch,
} from 'firebase/firestore';
import { auth, db } from './config';

/** A shareable invite link. The document id is the secret token. */
export interface FundInvite {
  token: string;
  fundId: string;
  fundName: string;
  createdBy: string;
  createdByName: string;
  expiresAt: Date;
  maxUses: number;
  uses: number;
  revoked: boolean;
}

export type InviteProblem = 'missing' | 'revoked' | 'expired' | 'full';

const DAY = 86_400_000;
export const INVITE_DEFAULTS = { days: 7, maxUses: 5 };

const inviteRef = (token: string) => doc(db, 'fundInvites', token);

/** 128 random bits, url-safe (22 chars). Never derived from the fund id. */
export const newToken = (): string => {
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  let bin = '';
  bytes.forEach((b) => { bin += String.fromCharCode(b); });
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
};

export const inviteUrl = (token: string): string => `${window.location.origin}/join/${token}`;

const fromDoc = (token: string, d: DocumentData): FundInvite => ({
  token, fundId: d.fundId, fundName: d.fundName ?? '', createdBy: d.createdBy, createdByName: d.createdByName ?? '',
  expiresAt: (d.expiresAt as Timestamp).toDate(), maxUses: d.maxUses, uses: d.uses ?? 0, revoked: !!d.revoked,
});

/** Why a link cannot be used (null = fine). Pure, so it is easy to test. */
export const inviteProblem = (i: FundInvite, now = Date.now()): InviteProblem | null =>
  i.revoked ? 'revoked' : i.expiresAt.getTime() <= now ? 'expired' : i.uses >= i.maxUses ? 'full' : null;

export const createFundInvite = async (
  fund: { id: string; name: string }, me: { displayName: string }, opts = INVITE_DEFAULTS,
): Promise<FundInvite> => {
  const uid = auth.currentUser?.uid;
  if (!uid) throw new Error('Chưa đăng nhập');
  const token = newToken();
  const expiresAt = new Date(Date.now() + opts.days * DAY);
  await setDoc(inviteRef(token), {
    fundId: fund.id, fundName: fund.name, createdBy: uid, createdByName: me.displayName,
    expiresAt: Timestamp.fromDate(expiresAt), maxUses: opts.maxUses, uses: 0, usedBy: [], revoked: false,
    createdAt: serverTimestamp(),
  });
  return { token, fundId: fund.id, fundName: fund.name, createdBy: uid, createdByName: me.displayName, expiresAt, maxUses: opts.maxUses, uses: 0, revoked: false };
};

/** What the person who opened a link sees before accepting. Null when the token does not exist. */
export const getFundInvite = async (token: string): Promise<FundInvite | null> => {
  if (!/^[A-Za-z0-9_-]{20,}$/.test(token)) return null;
  const snap = await getDoc(inviteRef(token));
  return snap.exists() ? fromDoc(token, snap.data()) : null;
};

/** My links for one fund that are still usable. */
export const listActiveInvites = async (fundId: string): Promise<FundInvite[]> => {
  const uid = auth.currentUser?.uid;
  if (!uid) return [];
  const snap = await getDocs(query(collection(db, 'fundInvites'), where('fundId', '==', fundId), where('createdBy', '==', uid)));
  return snap.docs.map((d) => fromDoc(d.id, d.data())).filter((i) => !inviteProblem(i)).sort((a, b) => b.expiresAt.getTime() - a.expiresAt.getTime());
};

export const revokeFundInvite = (token: string): Promise<void> => updateDoc(inviteRef(token), { revoked: true });

/**
 * Join through a link. One atomic batch: proof doc, use counter +1, me added to members.
 * The security rules verify each part (see firestore.rules), so a tampered client cannot skip a step.
 */
export const joinWithInvite = async (invite: FundInvite): Promise<void> => {
  const uid = auth.currentUser?.uid;
  if (!uid) throw new Error('Chưa đăng nhập');
  const joinRef = doc(db, 'joins', `${invite.fundId}_${uid}`);
  await deleteDoc(joinRef).catch(() => undefined); // a stale proof from an earlier join would block create
  const batch = writeBatch(db);
  batch.set(joinRef, { uid, fundId: invite.fundId, token: invite.token, createdAt: serverTimestamp() });
  batch.update(inviteRef(invite.token), { uses: increment(1), usedBy: arrayUnion(uid) });
  batch.update(doc(db, 'funds', invite.fundId), { members: arrayUnion(uid), updatedAt: serverTimestamp() });
  await batch.commit();
  await deleteDoc(joinRef).catch(() => undefined);
};
