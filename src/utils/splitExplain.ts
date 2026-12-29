export interface SplitLine { userId: string; amount: number }

/**
 * Custom mode: every person types what THEY use/owe; the bill total is the sum of all shares (the payer's own
 * included) and the payer receives exactly what the others owe, so the split balances by construction.
 */
export function splitsFromShares(shares: Record<string, number>, memberIds: string[], payerId: string): { splits: SplitLine[]; total: number; othersOwe: number } {
  const share = (id: string) => Math.max(0, Math.round(shares[id] || 0));
  const total = memberIds.reduce((a, id) => a + share(id), 0);
  const othersOwe = memberIds.filter((id) => id !== payerId).reduce((a, id) => a + share(id), 0);
  return { total, othersOwe, splits: memberIds.map((userId) => ({ userId, amount: userId === payerId ? othersOwe : -share(userId) })) };
}

/** Inverse of splitsFromShares: read the shares back out of the saved splits and total (so nothing is stored twice). */
export function sharesFromSplits(total: number, splits: SplitLine[], payerId: string): Record<string, number> {
  const out: Record<string, number> = {};
  let others = 0;
  for (const s of splits) if (s.userId !== payerId && s.amount < 0) { out[s.userId] = -s.amount; others -= s.amount; }
  if (total > others) out[payerId] = Math.round(total - others);
  return out;
}

/** Even split among `participantIds`; the payer receives exactly what the others owe, so the sum is always 0. */
export function evenSplitAmongParticipants(total: number, participantIds: string[], allIds: string[], payerId: string): SplitLine[] {
  const share = participantIds.length ? Math.floor(total / participantIds.length) : 0;
  const debts = new Map(participantIds.filter((id) => id !== payerId).map((id) => [id, -share]));
  const payerGets = [...debts.values()].reduce((a, v) => a - v, 0);
  return allIds.map((userId) => ({ userId, amount: userId === payerId ? payerGets : debts.get(userId) ?? 0 }));
}
