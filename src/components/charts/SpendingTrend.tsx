import { useMemo, useState } from "react";
import type { Transaction } from "@/types";
import { dailySeries, monthlySeries, previousPeriod } from "@/utils/spendingStats";
import { AreaChart } from "./AreaChart";
import { BarChart } from "./BarChart";
import { RangeSwitch, type RangeKey } from "./RangeSwitch";

/** Spending over time with a range switch: area for days, bars for months. */
export function SpendingTrend({ transactions, initial = "30" }: { transactions: Transaction[]; initial?: RangeKey }) {
  const [range, setRange] = useState<RangeKey>(initial);
  const series = useMemo(() => (range === "6m" ? monthlySeries(transactions, 6) : dailySeries(transactions, Number(range))), [transactions, range]);
  const prev = useMemo(() => (range === "6m" ? undefined : previousPeriod(transactions, Number(range))), [transactions, range]);
  return (
    <div>
      <div className="mb-2 flex justify-end"><RangeSwitch value={range} onChange={setRange} /></div>
      {range === "6m" ? <BarChart data={series} /> : <AreaChart data={series} compare={prev} />}
      {prev && <p className="mt-1 flex items-center justify-center gap-4 text-[11px] text-muted-foreground"><span className="inline-flex items-center gap-1.5"><i className="h-0.5 w-4 rounded bg-primary" />Kỳ này</span><span className="inline-flex items-center gap-1.5"><i className="h-0 w-4 border-t-2 border-dashed border-foreground/30" />Kỳ trước</span></p>}
    </div>
  );
}
