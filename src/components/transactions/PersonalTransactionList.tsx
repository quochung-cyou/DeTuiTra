import { useMemo, useState } from "react";
import { format, isWithinInterval, startOfDay, endOfDay } from "date-fns";
import { vi } from "date-fns/locale";
import { ArrowDownLeft, ArrowUpRight } from "lucide-react";
import { useApp } from "@/context/AppContext";
import { useShortNames } from "@/hooks/useShortNames";
import { Fund } from "@/types";
import { cn } from "@/lib/utils";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { EmptyState, formatVND } from "@/components/app";

interface DateRange { from: Date | undefined; to: Date | undefined }
interface Props { fund: Fund; searchQuery?: string; dateRange?: DateRange }

type Side = "owed" | "owes";
type Sort = "newest" | "oldest" | "amount";

/** "My money" view: transactions where I'm owed (Tiền nhận) vs where I owe (Tiền trả). */
export function PersonalTransactionList({ fund, searchQuery = "", dateRange }: Props) {
  const { transactions, getUserById, currentUser } = useApp();
  const nameOf = useShortNames(fund.members ?? []);
  const [side, setSide] = useState<Side>("owed");
  const [sort, setSort] = useState<Sort>("newest");

  const items = useMemo(() => {
    if (!currentUser) return [];
    const q = searchQuery.toLowerCase();
    const from = dateRange?.from ? startOfDay(dateRange.from) : null;
    const to = dateRange?.from && dateRange?.to ? endOfDay(dateRange.to) : null;
    const mySplit = (t: (typeof transactions)[number]) => t.splits.find((s) => s.userId === currentUser.id)?.amount ?? 0;

    return transactions
      .filter((t) => t.fundId === fund.id)
      .filter((t) => {
        const m = mySplit(t);
        return side === "owed" ? m > 0 : m < 0;
      })
      .filter((t) => {
        if (!q) return true;
        return (
          t.description.toLowerCase().includes(q) ||
          t.amount.toString().includes(q) ||
          t.splits.some((s) => (side === "owed" ? s.amount < 0 : s.amount > 0) && getUserById(s.userId)?.displayName.toLowerCase().includes(q))
        );
      })
      .filter((t) => {
        if (from && to) return isWithinInterval(new Date(t.createdAt), { start: from, end: to });
        if (from) return new Date(t.createdAt) >= from;
        return true;
      })
      .sort((a, b) =>
        sort === "newest" ? b.createdAt - a.createdAt : sort === "oldest" ? a.createdAt - b.createdAt : Math.abs(mySplit(b)) - Math.abs(mySplit(a)),
      )
      .map((t) => ({
        t,
        mine: Math.abs(mySplit(t)),
        // the people on the other side of the money
        others: t.splits
          .filter((s) => (side === "owed" ? s.amount < 0 : s.amount > 0))
          .map((s) => nameOf(s.userId))
          .join(", "),
      }));
  }, [transactions, fund.id, currentUser, side, sort, searchQuery, dateRange?.from, dateRange?.to, getUserById, nameOf]);

  const total = useMemo(() => items.reduce((sum, i) => sum + i.mine, 0), [items]);
  const isOwed = side === "owed";

  return (
    <div>
      <div className="mb-3 flex items-center gap-2">
        {([
          ["owed", "Tiền nhận", ArrowDownLeft],
          ["owes", "Tiền trả", ArrowUpRight],
        ] as const).map(([key, label, Icon]) => (
          <button
            key={key}
            onClick={() => setSide(key)}
            className={cn("press inline-flex h-9 items-center gap-1.5 rounded-full px-4 text-sm font-medium", side === key ? "bg-foreground text-background" : "bg-card text-foreground/70")}
          >
            <Icon className="h-4 w-4" /> {label}
          </button>
        ))}
        <div className="ml-auto">
          <Select value={sort} onValueChange={(v) => setSort(v as Sort)}>
            <SelectTrigger className="h-9 w-[112px] rounded-full border-0 bg-card text-sm shadow-none"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="newest">Mới nhất</SelectItem>
              <SelectItem value="oldest">Cũ nhất</SelectItem>
              <SelectItem value="amount">Số tiền</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      {total > 0 && (
        <div className={cn("mb-3 flex items-center justify-between rounded-2xl px-4 py-3", isOwed ? "bg-tint-green/60" : "bg-tint-pink/70")}>
          <span className="text-sm font-medium">{isOwed ? "Tổng tiền nhận" : "Tổng tiền trả"}</span>
          <span className="text-lg font-semibold num">{formatVND(total)}</span>
        </div>
      )}

      {items.length === 0 ? (
        <EmptyState
          title={searchQuery || dateRange?.from ? "Không có kết quả phù hợp" : isOwed ? "Chưa có ai nợ bạn" : "Bạn chưa nợ ai"}
          hint={isOwed ? "Những khoản người khác nợ bạn sẽ hiện ở đây." : "Những khoản bạn cần trả sẽ hiện ở đây."}
        />
      ) : (
        <ul className="space-y-2">
          {items.map(({ t, mine, others }) => (
            <li key={t.id} className="flex items-center gap-3 rounded-2xl bg-card p-3.5 shadow-soft [content-visibility:auto] [contain-intrinsic-size:auto_68px]">
              <div className={cn("grid h-11 w-11 shrink-0 place-items-center rounded-full", isOwed ? "bg-tint-green" : "bg-tint-pink")}>
                {isOwed ? <ArrowDownLeft className="h-5 w-5" /> : <ArrowUpRight className="h-5 w-5" />}
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate text-[15px] font-medium">{t.description}</p>
                <p className="truncate text-[13px] text-muted-foreground">
                  {isOwed ? "Từ " : "Cho "}{others || "—"} · {format(t.createdAt, "dd/MM", { locale: vi })}
                </p>
              </div>
              <p className={cn("shrink-0 text-[15px] font-semibold num", isOwed ? "text-success" : "text-destructive")}>
                {isOwed ? "+" : "−"}{formatVND(mine)}
              </p>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
