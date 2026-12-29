import { useMemo } from "react";
import { formatVND } from "@/components/app";
import { HatchedProgress } from "@/components/charts";
import { cn } from "@/lib/utils";
import type { Fund, Transaction } from "@/types";
import { monthOverMonth } from "@/utils/spendingStats";

/** Monthly spending limit (reference 4): bar fills toward the budget, warns at 80% and turns red when over. */
export function BudgetCard({ fund, transactions }: { fund: Fund; transactions: Transaction[] }) {
  const spent = useMemo(() => monthOverMonth(transactions).current, [transactions]);
  const budget = fund.budget ?? 0;
  if (budget <= 0) return null;
  const ratio = spent / budget;
  const over = ratio > 1;
  const warn = ratio >= 0.8;
  const daysLeft = (() => { const d = new Date(); return new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate() - d.getDate(); })();
  return (
    <section className="rounded-3xl bg-card p-4 shadow-soft" aria-label="Ngân sách tháng này">
      <div className="flex items-baseline justify-between gap-2">
        <h2 className="text-sm font-semibold">Ngân sách tháng này</h2>
        <span className={cn("text-xs font-semibold num", over ? "text-destructive" : warn ? "text-[#b8730a]" : "text-muted-foreground")}>{Math.round(ratio * 100)}%</span>
      </div>
      <p className="mt-2 text-[22px] font-extrabold leading-none tracking-tight num">{formatVND(spent)}<span className="ml-1.5 text-[13px] font-medium text-muted-foreground">/ {formatVND(budget)}</span></p>
      <HatchedProgress className="mt-3" value={Math.min(100, ratio * 100)} tone={over ? "coral" : warn ? "coral" : "primary"} />
      <p className="mt-2 text-xs text-muted-foreground">
        {over ? `Đã vượt ${formatVND(spent - budget)}` : `Còn ${formatVND(budget - spent)}`} · còn {daysLeft} ngày trong tháng
      </p>
    </section>
  );
}
