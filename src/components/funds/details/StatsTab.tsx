import { useMemo } from "react";
import { FitText, formatVND } from "@/components/app";
import { compactVND, DeltaChip, Donut, DonutCentre, Gauge, SpendingTrend } from "@/components/charts";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { useApp } from "@/context/AppContext";
import { useShortNames } from "@/hooks/useShortNames";
import { cn } from "@/lib/utils";
import type { Transaction } from "@/types";
import { calculateTransactionAmount } from "@/utils/transactionUtils";
import { settledRatio } from "@/utils/settlements";
import { categoryById, OTHER } from "@/utils/categories";
import { insights, monthOverMonth, spendByCategory, spendByPayer } from "@/utils/spendingStats";

interface Props {
  transactions: Transaction[];
  balances: { userId: string; amount: number }[];
  stats: { total: number; spent: number; avg: number };
  loaded: boolean;
  members: number;
}

const PALETTE: [string, string][] = [
  ["#8B5CF6", "#5B3CFF"], ["#34D399", "#10A36B"], ["#FBBF24", "#F59E0B"], ["#FB7185", "#F0541E"], ["#38BDF8", "#2563EB"], ["#C4B5FD", "#A78BFA"],
];

/** Full amount while it fits a narrow tile, compact ("741tỷ ₫") beyond that. */
const tileMoney = (n: number) => (formatVND(n).length > 11 ? `${compactVND(n)} ₫` : formatVND(n));

function Card({ title, aside, children }: { title: string; aside?: React.ReactNode; children: React.ReactNode }) {
  return (
    <section className="min-w-0 rounded-3xl bg-card p-4 shadow-soft">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-x-2 gap-y-2 px-1">
        <h2 className="whitespace-nowrap font-semibold">{title}</h2>
        {aside}
      </div>
      <div className="overflow-x-auto overscroll-x-contain">{children}</div>
    </section>
  );
}

/** Insights: month-over-month, spending over time, who pays most, and how settled the fund is. */
export function StatsTab({ transactions, balances, stats, loaded, members }: Props) {
  const { getUserById } = useApp();
  const nameOf = useShortNames(spendByPayer(transactions).map((p) => p.userId));
  const mom = useMemo(() => monthOverMonth(transactions), [transactions]);
  const payers = useMemo(() => spendByPayer(transactions), [transactions]);
  const settled = settledRatio(balances, stats.spent);
  const cats = useMemo(() => spendByCategory(transactions), [transactions]);
  const facts = useMemo(() => insights(transactions, members), [transactions, members]);
  const top = payers.slice(0, 5);
  const rest = payers.slice(5).reduce((s, p) => s + p.amount, 0);
  const slices = [...top.map((p, i) => ({ key: p.userId.replace(/\W/g, ""), value: p.amount, color: PALETTE[i] })), ...(rest > 0 ? [{ key: "other", value: rest, color: PALETTE[5] }] : [])];

  if (loaded && stats.total === 0) {
    return <p className="rounded-3xl bg-card p-8 text-center text-sm text-muted-foreground shadow-soft">Chưa có giao dịch để thống kê. Thêm khoản chi đầu tiên nhé.</p>;
  }

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-3 gap-2 [&>*]:min-w-0">
        {[
          { label: "Giao dịch", value: String(stats.total), tint: "bg-tint-blue" },
          { label: "Tổng chi", value: tileMoney(stats.spent), tint: "bg-tint-green" },
          { label: "Trung bình", value: tileMoney(stats.avg), tint: "bg-tint-yellow" },
        ].map((c) => (
          <div key={c.label} className={cn("rounded-2xl p-3.5", c.tint)}>
            <p className="text-xs font-medium text-foreground/70">{c.label}</p>
            <div className="mt-1"><FitText chars={c.value.length} max={15} min={10} className="font-semibold num">{loaded ? c.value : "···"}</FitText></div>
          </div>
        ))}
      </div>

      <Card title="Tháng này">
        <div className="px-1"><FitText chars={formatVND(mom.current).length} max={30} min={18} className="font-extrabold tracking-tight num">{formatVND(mom.current)}</FitText></div>
        <div className="mt-1 px-1"><DeltaChip pct={mom.pct} /></div>
      </Card>

      <Card title="Chi tiêu theo thời gian">
        <SpendingTrend transactions={transactions} />
      </Card>

      {cats.length > 0 && (
        <Card title="Theo danh mục">
          <Donut slices={cats.map((c) => ({ key: `c${c.id}`, value: c.amount, color: (categoryById(c.id) ?? OTHER).color }))}>
            <DonutCentre label={`${cats.length} danh mục`} value={stats.spent} />
          </Donut>
          <ul className="mt-4 space-y-2.5">
            {cats.map((c) => {
              const cat = categoryById(c.id) ?? OTHER;
              return (
                <li key={c.id} className="flex items-center gap-3 text-sm">
                  <span className="grid h-8 w-8 shrink-0 place-items-center rounded-xl text-base" style={{ background: `linear-gradient(135deg, ${cat.color[0]}33, ${cat.color[1]}33)` }}>{cat.emoji}</span>
                  <span className="min-w-0 flex-1"><span className="block truncate font-medium">{cat.label}</span><span className="text-xs text-muted-foreground">{c.count} giao dịch</span></span>
                  <span className="shrink-0 text-muted-foreground num">{Math.round((c.amount / stats.spent) * 100)}%</span>
                  <span className="shrink-0 whitespace-nowrap text-right font-medium num">{formatVND(c.amount)}</span>
                </li>
              );
            })}
          </ul>
        </Card>
      )}

      <div className="grid grid-cols-2 gap-2 [&>*]:min-w-0">
        <div className="col-span-2 rounded-3xl bg-tint-violet p-4">
          <p className="text-xs font-medium text-foreground/70">Khoản chi lớn nhất</p>
          <p className="mt-1 truncate text-[15px] font-semibold">{facts.biggest?.description ?? "—"}</p>
          <FitText chars={facts.biggest ? formatVND(calculateTransactionAmount(facts.biggest)).length : 1} max={24} min={14} className="font-extrabold num">{facts.biggest ? formatVND(calculateTransactionAmount(facts.biggest)) : "—"}</FitText>
        </div>
        <div className="rounded-3xl bg-tint-peach p-4">
          <p className="text-xs font-medium text-foreground/70">Ngày nhiều nhất</p>
          <p className="mt-1 text-lg font-bold num">{facts.busiestDay?.label ?? "—"}</p>
          <p className="text-xs text-foreground/60">{facts.busiestDay ? `${facts.busiestDay.count} giao dịch` : ""}</p>
        </div>
        <div className="rounded-3xl bg-tint-blue p-4">
          <p className="text-xs font-medium text-foreground/70">Bình quân mỗi người</p>
          <div className="mt-1"><FitText chars={formatVND(facts.perPerson).length} max={18} min={11} className="font-bold num">{formatVND(facts.perPerson)}</FitText></div>
          <p className="text-xs text-foreground/60">{members} thành viên</p>
        </div>
      </div>

      <Card title="Ai trả nhiều nhất">
        <Donut slices={slices}>
          <DonutCentre label="Tổng chi" value={stats.spent} />
        </Donut>
        <ul className="mt-4 space-y-2">
          {slices.map((s) => {
            const p = top.find((t) => t.userId.replace(/\W/g, "") === s.key);
            const u = p ? getUserById(p.userId) : null;
            return (
              <li key={s.key} className="flex items-center gap-3 text-sm">
                <span className="h-3 w-3 shrink-0 rounded-full" style={{ background: `linear-gradient(135deg, ${s.color[0]}, ${s.color[1]})` }} />
                {u && (
                  <Avatar className="h-6 w-6"><AvatarImage src={u.photoURL} alt="" /><AvatarFallback className="bg-secondary text-[10px]">{u.displayName.charAt(0).toUpperCase()}</AvatarFallback></Avatar>
                )}
                <span className="min-w-0 flex-1 break-words leading-snug">{p ? nameOf(p.userId, { plain: true }) : "Khác"}</span>
                <span className="shrink-0 text-muted-foreground num">{Math.round((s.value / stats.spent) * 100)}%</span>
                <span className="shrink-0 whitespace-nowrap text-right font-medium num">{formatVND(s.value)}</span>
              </li>
            );
          })}
        </ul>
      </Card>

      <Card title="Mức độ đã cân bằng">
        <Gauge value={settled * 100} label="Đã cân bằng" caption={settled >= 0.999 ? "Mọi người đã huề nhau" : "Phần tiền đã thanh toán xong"} />
      </Card>
    </div>
  );
}
