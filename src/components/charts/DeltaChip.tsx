import { ArrowDownRight, ArrowUpRight } from "lucide-react";
import { cn } from "@/lib/utils";

/** "↑ 12.5%" pill. For spending, up is "bad" (coral) and down is "good" (green) unless `upIsGood`. */
export function DeltaChip({ pct, upIsGood = false, suffix = "so với tháng trước" }: { pct: number | null; upIsGood?: boolean; suffix?: string }) {
  if (pct === null) return <span className="text-xs text-muted-foreground">Chưa có dữ liệu tháng trước</span>;
  const up = pct >= 0;
  const good = up === upIsGood;
  return (
    <span className="inline-flex items-center gap-1.5 text-xs text-muted-foreground">
      <span className={cn("inline-flex items-center gap-0.5 rounded-full px-2 py-0.5 font-semibold num", good ? "bg-tint-green text-[#2f6b12]" : "bg-tint-pink text-[#b23a14]")}>
        {up ? <ArrowUpRight className="h-3 w-3" /> : <ArrowDownRight className="h-3 w-3" />}
        {Math.abs(pct).toFixed(1)}%
      </span>
      {suffix}
    </span>
  );
}
