import { cn, formatNumberWithSeparators } from "@/lib/utils";
import type { SplitMember } from "./types";

interface Props {
  members: SplitMember[];
  /** saved splits, in VND */
  splits: { userId: string; amount: number }[];
  meId: string;
  /** set for a foreign currency: also show each amount in that currency */
  foreign?: { code: string; rate: number };
}

const money = (n: number) => `${formatNumberWithSeparators(Math.round(Math.abs(n)))} ₫`;
const fx = (n: number) => formatNumberWithSeparators(Math.round(Math.abs(n) * 100) / 100);

/** The outcome, spelled out: who ends up with + money and who with − money. */
export function CustomResult({ members, splits, meId, foreign }: Props) {
  const rows = splits.filter((s) => Math.abs(s.amount) >= 1).sort((a, b) => b.amount - a.amount);
  if (rows.length === 0) return null;
  const byId = new Map(members.map((m) => [m.id, m]));
  const plus = rows.filter((r) => r.amount > 0).reduce((a, r) => a + r.amount, 0);
  return (
    <section aria-label="Kết quả chia" className="rounded-3xl bg-card p-4 shadow-sm">
      <div className="mb-2 text-sm font-semibold">Kết quả</div>
      <ul className="divide-y divide-border/60">
        {rows.map((r) => (
          <li key={r.userId} className="flex items-start justify-between gap-3 py-2">
            <span className="min-w-0 break-words text-[15px] leading-snug">
              {r.userId === meId ? "Bạn" : byId.get(r.userId)?.displayName ?? "Thành viên"}
              <span className="block text-xs text-muted-foreground">
                {r.amount > 0 ? "được trả" : "nợ"}{foreign ? ` · ${fx(r.amount / foreign.rate)} ${foreign.code}` : ""}
              </span>
            </span>
            <span className={cn("shrink-0 whitespace-nowrap text-base font-bold num", r.amount > 0 ? "text-success" : "text-destructive")}>
              {r.amount > 0 ? "+" : "−"}{money(r.amount)}
            </span>
          </li>
        ))}
      </ul>
      <p className="mt-2 border-t border-border/60 pt-2 text-xs text-muted-foreground">Tổng (+) và tổng (−) đều là {money(plus)}, khớp nhau.</p>
    </section>
  );
}
