import { formatNumberWithSeparators } from "@/lib/utils";

export interface SplitLine { userId: string; amount: number }

const vnd = (n: number) => `${formatNumberWithSeparators(Math.round(Math.abs(n)))} ₫`;

export interface SplitSummary {
  /** people who owe money (negative amounts), excluding the payer */
  debtors: SplitLine[];
  /** what the payer gets back = sum of everyone else's debts */
  payerGets: number;
  /** all amounts add up to zero (required to save) */
  balanced: boolean;
  /** difference that has to be fixed when not balanced (> 0: payer is owed too much) */
  gap: number;
  /** every debtor owes the same amount */
  even: boolean;
  share: number;
  /** people sharing the bill = debtors + the payer when the payer also consumed (payerGets < total) */
  people: number;
}

/**
 * Plain-language reading of a split. The payer (the person adding the transaction) paid the whole bill up front;
 * `splits` say who owes what: negative = "phải trả", positive = "được nhận lại".
 */
export function summarizeSplit(total: number, splits: SplitLine[], payerId: string): SplitSummary {
  const debtors = splits.filter((s) => s.userId !== payerId && s.amount < 0);
  const payerGets = debtors.reduce((a, s) => a - s.amount, 0);
  const sum = splits.reduce((a, s) => a + s.amount, 0);
  const share = debtors.length ? Math.abs(debtors[0].amount) : 0;
  const even = debtors.length > 0 && debtors.every((d) => Math.abs(Math.abs(d.amount) - share) <= 10 /* the rounding remainder lands on one person */);
  const payerShare = Math.max(0, total - payerGets);
  return { debtors, payerGets, balanced: Math.abs(sum) < 0.5, gap: sum, even, share, people: debtors.length + (payerShare > 0.5 ? 1 : 0) };
}

/** Make `userId` the one who is paid back: they get exactly what everybody else owes (sum of all other amounts, negated). */
export function amountToCollectAll(splits: SplitLine[], userId: string): number {
  return Math.round(-splits.filter((s) => s.userId !== userId).reduce((a, s) => a + s.amount, 0));
}

/** One to three sentences a first-time user can follow. `nameOf` turns an id into a short name. */
export function explainSplit(total: number, splits: SplitLine[], payerId: string, nameOf: (id: string) => string = (id) => id): string[] {
  if (!(total > 0)) return ["Nhập tổng số tiền trước, rồi bấm “Chia đều” để chia cho cả nhóm."];
  const debtors = splits.filter((s) => s.amount < 0);
  const creditors = splits.filter((s) => s.amount > 0);
  if (debtors.length === 0) return ["Chưa ai nợ khoản này. Bấm “Chia đều”, hoặc chạm vào số tiền của từng người để nhập."];
  const owed = debtors.reduce((a, s) => a - s.amount, 0);
  const lines: string[] = [];
  const s = summarizeSplit(total, splits, payerId);
  const own = Math.max(0, total - s.payerGets);
  const onlyPayerPaid = creditors.length === 1 && creditors[0].userId === payerId && debtors.every((d) => d.userId !== payerId);
  if (onlyPayerPaid && s.even) {
    lines.push(`${vnd(total)} chia đều cho ${s.people} người, mỗi người ${vnd(own > 0.5 ? own : s.share)}.`);
    lines.push(
      own > 0.5
        ? `Bạn đã trả ${vnd(total)} và cũng dùng phần của mình (${vnd(own)}), nên bạn chỉ được trả lại ${vnd(total)} − ${vnd(own)} = ${vnd(s.payerGets)}.`
        : `Bạn đã trả ${vnd(total)} và không dùng phần nào, nên bạn được trả lại đủ ${vnd(s.payerGets)}.`,
    );
  } else {
    lines.push(`${debtors.length} người đang nợ, tổng ${vnd(owed)}.`);
    lines.push(creditors.length ? `Số tiền này sẽ được trả cho ${creditors.map((c) => `${nameOf(c.userId)} (${vnd(c.amount)})`).join(", ")}.` : "Chưa có ai được trả. Chạm “Là người được trả” ở người đã bỏ tiền ra.");
  }
  const sum = splits.reduce((a, x) => a + x.amount, 0);
  if (Math.abs(sum) >= 0.5) lines.push(`Chưa khớp: ${sum > 0 ? "số được trả đang lớn hơn số nợ" : "số nợ đang lớn hơn số được trả"} ${vnd(sum)}. Chạm “Là người được trả” để tự cân bằng.`);
  return lines;
}

/** Even split among `participantIds`; the payer receives exactly what the others owe, so the sum is always 0. */
export function evenSplitAmongParticipants(total: number, participantIds: string[], allIds: string[], payerId: string): SplitLine[] {
  const share = participantIds.length ? Math.floor(total / participantIds.length) : 0;
  const debts = new Map(participantIds.filter((id) => id !== payerId).map((id) => [id, -share]));
  const payerGets = [...debts.values()].reduce((a, v) => a - v, 0);
  return allIds.map((userId) => ({ userId, amount: userId === payerId ? payerGets : debts.get(userId) ?? 0 }));
}
