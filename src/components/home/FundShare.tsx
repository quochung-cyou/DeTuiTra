import { formatVND } from "@/components/app";
import { Donut, type Slice } from "@/components/charts";
import type { FundSummary } from "@/utils/overview";

const COLORS: [string, string][] = [["#8B5CF6", "#5B3CFF"], ["#34D399", "#10A36B"], ["#FBBF24", "#F59E0B"], ["#FB7185", "#F0541E"], ["#38BDF8", "#2563EB"], ["#C4B5FD", "#A78BFA"]];

/** Where the money goes: donut of spending per fund. */
export function FundShare({ funds, spent }: { funds: FundSummary[]; spent: number }) {
  const sorted = [...funds].filter((f) => f.spent > 0).sort((a, b) => b.spent - a.spent);
  const top = sorted.slice(0, 5);
  const rest = sorted.slice(5).reduce((s, f) => s + f.spent, 0);
  const slices: Slice[] = [...top.map((f, i) => ({ key: `f${i}`, value: f.spent, color: COLORS[i] })), ...(rest > 0 ? [{ key: "rest", value: rest, color: COLORS[5] }] : [])];
  if (!spent) return <p className="py-6 text-center text-sm text-muted-foreground">Chưa có chi tiêu nào.</p>;
  return (
    <div className="grid items-center gap-4 sm:grid-cols-[200px_1fr]">
      <Donut slices={slices}>
        <div><p className="text-xs text-muted-foreground">Tổng chi</p><p className="text-base font-bold num">{formatVND(spent)}</p></div>
      </Donut>
      <ul className="space-y-2">
        {slices.map((s, i) => (
          <li key={s.key} className="flex items-center gap-2.5 text-sm">
            <span className="h-3 w-3 shrink-0 rounded-full" style={{ background: `linear-gradient(135deg, ${s.color[0]}, ${s.color[1]})` }} />
            <span className="min-w-0 flex-1 truncate">{top[i]?.fund.name ?? "Khác"}</span>
            <span className="text-muted-foreground num">{Math.round((s.value / spent) * 100)}%</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
