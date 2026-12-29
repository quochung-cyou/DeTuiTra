export interface SplitLine { userId: string; amount: number }

const noNegZero = (n: number) => (n === 0 ? 0 : n);

/**
 * Custom mode. Each other person has a SIGNED entry: negative = owes ("Nợ tiền"), positive = is paid back ("Được trả tiền").
 * The payer's own line is never typed, it is whatever makes the split add up to 0. `total` is the money that moves
 * (sum of everything positive = sum of everything negative).
 */
export function splitsFromEntries(entries: Record<string, number>, ids: string[], payerId: string, payerAuto = true): { splits: SplitLine[]; total: number; gap: number } {
  const val = (id: string) => (id === payerId && payerAuto ? 0 : Math.round(Number.isFinite(entries[id]) ? entries[id] : 0));
  const mine = payerAuto ? -ids.reduce((a, id) => a + val(id), 0) : val(payerId);
  const splits = ids.map((userId) => ({ userId, amount: noNegZero(userId === payerId ? mine : val(userId)) }));
  // gap: what the lines add up to. 0 when balanced (always, while the payer's line balances itself)
  return { splits, total: splits.reduce((a, s) => a + Math.max(0, s.amount), 0), gap: noNegZero(splits.reduce((a, s) => a + s.amount, 0)) };
}

/** Inverse of splitsFromShares: read the shares back out of the saved splits and total (so nothing is stored twice). */
export function sharesFromSplits(total: number, splits: SplitLine[], payerId: string): Record<string, number> {
  const out: Record<string, number> = {};
  let others = 0;
  for (const s of splits) if (s.userId !== payerId && s.amount < 0) { out[s.userId] = -s.amount; others -= s.amount; }
  if (total > others) out[payerId] = Math.round(total - others);
  return out;
}

/**
 * Even split among `participantIds`, optionally weighted ("phần": a couple counts 2, a single person 1).
 * The payer receives exactly what the others owe, so the sum is always 0 (rounding stays on the payer's side).
 */
export function evenSplitAmongParticipants(total: number, participantIds: string[], allIds: string[], payerId: string, weights: Record<string, number> = {}): SplitLine[] {
  const w = (id: string) => Math.max(1, Math.round(weights[id] ?? 1));
  const sumW = participantIds.reduce((a, id) => a + w(id), 0);
  const debts = new Map(participantIds.filter((id) => id !== payerId).map((id) => [id, -Math.floor((total * w(id)) / sumW)]));
  const payerGets = [...debts.values()].reduce((a, v) => a - v, 0);
  return allIds.map((userId) => ({ userId, amount: noNegZero(userId === payerId ? payerGets : debts.get(userId) ?? 0) }));
}

export type Role = "debt" | "credit";

export interface CustomInput {
  /** what was typed per OTHER person, signed (negative = owes, positive = is paid back), in the chosen currency */
  typed: Record<string, number>;
  others: string[];
  roles: Record<string, Role>;
  /** the bill total when the user knows it ("chia phần còn lại"), otherwise null = total is the sum of what was typed */
  total: number | null;
  /** the payer also uses a share of the remainder */
  meIn: boolean;
  /** smallest unit of the currency: 1 for VND, 0.01 for others */
  step: number;
}

export interface CustomResolved {
  /** the signed amount each other person ends up with */
  amounts: Record<string, number>;
  /** people whose amount was filled in automatically from the remainder */
  pool: string[];
  poolShare: number;
  /** what is left of the total after fixed amounts (can be negative: typed more than the total) */
  rest: number;
}

/** Fixed amounts stay as typed; with a known total, every debtor who has no amount shares what is left equally. */
export function resolveCustom({ typed, others, roles, total, meIn, step }: CustomInput): CustomResolved {
  const amounts: Record<string, number> = Object.fromEntries(others.map((id) => [id, typed[id] ?? 0]));
  if (total === null) return { amounts, pool: [], poolShare: 0, rest: 0 };
  const fixedDebt = others.reduce((a, id) => a + Math.max(0, -(typed[id] ?? 0)), 0);
  const rest = Math.round((total - fixedDebt) / step) * step;
  const pool = others.filter((id) => (typed[id] ?? 0) === 0 && (roles[id] ?? "debt") === "debt");
  const size = pool.length + (meIn ? 1 : 0);
  const poolShare = rest > 0 && size > 0 ? Math.floor(rest / size / step + 1e-9) * step : 0;
  for (const id of pool) amounts[id] = noNegZero(-poolShare);
  return { amounts, pool, poolShare, rest };
}
