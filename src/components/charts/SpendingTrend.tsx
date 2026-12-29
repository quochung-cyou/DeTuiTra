import { useMemo, useState } from "react";
import type { Transaction } from "@/types";
import { bucketTransactions, dailySeriesFromBuckets, monthlySeriesFromBuckets, previousPeriodFromBuckets, type Buckets } from "@/utils/spendingStats";
import { AreaChart } from "./AreaChart";
import { BarChart } from "./BarChart";
import { RangeSwitch, type RangeKey } from "./RangeSwitch";

interface Props {
  /** raw transactions (fund page) ... */
  transactions?: Transaction[];
  /** ... or pre-aggregated buckets (home, from fundStats) */
  buckets?: Buckets;
  initial?: RangeKey;
}

/** Spending over time with a range switch: area for days, bars for months. */
export function SpendingTrend({ transactions, buckets, initial = "30" }: Props) {
  const [range, setRange] = useState<RangeKey>(initial);
  const b = useMemo(() => buckets ?? bucketTransactions(transactions ?? []), [buckets, transactions]);
  const series = useMemo(() => (range === "6m" ? monthlySeriesFromBuckets(b.byMonth, 6) : dailySeriesFromBuckets(b.byDay, Number(range))), [b, range]);
  const prev = useMemo(() => (range === "6m" ? undefined : previousPeriodFromBuckets(b.byDay, Number(range))), [b, range]);
  return (
    <div>
      <div className="mb-2 flex justify-end"><RangeSwitch value={range} onChange={setRange} /></div>
      {range === "6m" ? <BarChart data={series} /> : <AreaChart data={series} compare={prev} />}
      {prev && <p className="mt-1 flex items-center justify-center gap-4 text-[11px] text-muted-foreground"><span className="inline-flex items-center gap-1.5"><i className="h-0.5 w-4 rounded bg-primary" />Kỳ này</span><span className="inline-flex items-center gap-1.5"><i className="h-0 w-4 border-t-2 border-dashed border-foreground/30" />Kỳ trước</span></p>}
    </div>
  );
}
