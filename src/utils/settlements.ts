export interface Balance {
  userId: string;
  /** + is owed money, - owes money */
  amount: number;
}

export interface Transfer {
  from: string;
  to: string;
  amount: number;
}

/**
 * Minimum-transfers settlement: repeatedly match the biggest debtor with the biggest creditor.
 * For n people with non-zero balances this yields at most n-1 transfers and leaves everyone at zero
 * (balances are expected to sum to ~0; any residue below `epsilon` is ignored).
 */
export function suggestSettlements(balances: Balance[], epsilon = 1): Transfer[] {
  const creditors = balances.filter((b) => b.amount > epsilon).map((b) => ({ id: b.userId, left: b.amount })).sort((a, b) => b.left - a.left);
  const debtors = balances.filter((b) => b.amount < -epsilon).map((b) => ({ id: b.userId, left: -b.amount })).sort((a, b) => b.left - a.left);

  const transfers: Transfer[] = [];
  let i = 0;
  let j = 0;
  while (i < debtors.length && j < creditors.length) {
    const pay = Math.min(debtors[i].left, creditors[j].left);
    if (pay > epsilon) transfers.push({ from: debtors[i].id, to: creditors[j].id, amount: Math.round(pay) });
    debtors[i].left -= pay;
    creditors[j].left -= pay;
    if (debtors[i].left <= epsilon) i++;
    if (creditors[j].left <= epsilon) j++;
  }
  return transfers;
}

/** Share of the money spent that has already been squared away (1 = everyone is even). */
export function settledRatio(balances: Balance[], totalSpent: number): number {
  if (totalSpent <= 0) return 1;
  const outstanding = balances.reduce((sum, b) => sum + (b.amount > 0 ? b.amount : 0), 0);
  return Math.min(1, Math.max(0, 1 - outstanding / totalSpent));
}

/** Friendly, ready-to-send Vietnamese reminder for a debt (shared via the Share sheet or copied). */
export function reminderMessage(debtor: string, fundName: string, amount: number): string {
  const money = new Intl.NumberFormat("vi-VN").format(Math.round(amount));
  return `Ê ${debtor} ơi, quỹ "${fundName}" đang còn ${money} ₫ chưa chuyển nha. Khi nào tiện bạn gửi giúp mình nhé, cảm ơn! 🙏`;
}
