import { useMemo } from "react";
import { ChevronRight } from "lucide-react";
import { formatVND } from "@/components/app";
import { useShortNames } from "@/hooks/useShortNames";
import type { Transaction } from "@/types";

const SHOWN = 4;
const day = new Intl.DateTimeFormat("vi-VN", { day: "2-digit", month: "2-digit" });

/** The latest few transactions under the balances; tapping anywhere on it opens the full list. */
export function RecentTransactions({ transactions, onOpenAll }: { transactions: Transaction[]; onOpenAll: () => void }) {
  const recent = useMemo(() => [...transactions].sort((a, b) => b.createdAt - a.createdAt).slice(0, SHOWN), [transactions]);
  const name = useShortNames(recent.map((t) => t.paidBy));
  if (recent.length === 0) return null;
  return (
    <section>
      <div className="mb-3 flex items-center justify-between">
        <h2 className="text-lg font-semibold">Giao dịch gần đây</h2>
        <button type="button" onClick={onOpenAll} className="press inline-flex items-center gap-0.5 text-sm font-medium text-primary">
          Xem tất cả ({transactions.length}) <ChevronRight className="h-4 w-4" />
        </button>
      </div>
      <button type="button" onClick={onOpenAll} aria-label="Mở danh sách giao dịch" className="press block w-full rounded-2xl bg-card p-1 text-left shadow-soft">
        <ul className="divide-y divide-border/60">
          {recent.map((t) => (
            <li key={t.id} className="flex items-center gap-3 px-3 py-3">
              <div className="min-w-0 flex-1">
                <p className="break-words text-[15px] font-medium leading-snug">{t.description}</p>
                <p className="text-[13px] text-muted-foreground">{name(t.paidBy)} trả · {day.format(t.createdAt)}</p>
              </div>
              <p className="shrink-0 whitespace-nowrap text-[15px] font-semibold num">{formatVND(t.amount)}</p>
            </li>
          ))}
        </ul>
      </button>
    </section>
  );
}
