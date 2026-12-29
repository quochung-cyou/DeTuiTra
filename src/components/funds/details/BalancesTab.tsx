import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { formatVND } from "@/components/app";
import { PersonalTransactionList } from "@/components/transactions/PersonalTransactionList";
import { useApp } from "@/context/AppContext";
import { useShortNames } from "@/hooks/useShortNames";
import { ArrowRight, BellRing } from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { reminderMessage, suggestSettlements } from "@/utils/settlements";
import type { Fund } from "@/types";
import type { DateRange } from "./TransactionFilters";

interface Props {
  fund: Fund;
  balances: { userId: string; amount: number }[];
  query: string;
  range: DateRange;
}

/** Who owes whom, plus my own money in/out. */
export function BalancesTab({ fund, balances, query, range }: Props) {
  const { getUserById, currentUser } = useApp();
  const rows = [...balances].filter((b) => fund.members?.includes(b.userId)).sort((a, b) => b.amount - a.amount);

  const transfers = suggestSettlements(rows);
  const name = useShortNames(rows.map((r) => r.userId));

  const remind = async (to: string, amount: number) => {
    const text = reminderMessage(getUserById(to)?.displayName ?? "bạn", fund.name, amount);
    try {
      if (navigator.share) await navigator.share({ text });
      else { await navigator.clipboard.writeText(text); toast.success("Đã sao chép lời nhắc, dán vào chat nhé"); }
    } catch (e) { if ((e as Error).name !== "AbortError") toast.error("Không chia sẻ được lời nhắc"); }
  };

  return (
    <div className="space-y-6">
      <section>
        <h2 className="mb-1 text-lg font-semibold">Cách thanh toán gọn nhất</h2>
        <p className="mb-3 text-[13px] text-muted-foreground">{transfers.length ? `Chỉ cần ${transfers.length} lần chuyển để mọi người huề nhau.` : "Mọi người đã huề nhau 🎉"}</p>
        <ul className="space-y-2">
          {transfers.map((t) => (
            <li key={`${t.from}-${t.to}`} className={cn("flex items-center gap-2 rounded-2xl p-3.5", t.from === currentUser?.id ? "bg-tint-pink" : t.to === currentUser?.id ? "bg-tint-green" : "bg-card shadow-soft")}>
              <span className="flex min-w-0 flex-1 flex-wrap items-center gap-x-2 gap-y-0.5 text-[15px] font-medium">
                <span className="min-w-0 break-words">{name(t.from)}</span>
                <ArrowRight className="h-4 w-4 shrink-0 text-muted-foreground" />
                <span className="min-w-0 break-words">{name(t.to)}</span>
              </span>
              <span className="shrink-0 whitespace-nowrap text-[15px] font-semibold num">{formatVND(t.amount)}</span>
              {t.to === currentUser?.id && (
                <button type="button" onClick={() => remind(t.from, t.amount)} aria-label={`Nhắc ${name(t.from)} trả tiền`} className="press ml-1 grid h-9 w-9 shrink-0 place-items-center rounded-full bg-white/70 text-foreground">
                  <BellRing className="h-4 w-4" />
                </button>
              )}
            </li>
          ))}
        </ul>
      </section>
      <section>
        <h2 className="mb-3 text-lg font-semibold">Số dư từng người</h2>
        <ul className="space-y-2">
          {rows.map((b) => {
            const u = getUserById(b.userId);
            if (!u) return null;
            const pos = b.amount > 0.5;
            const neg = b.amount < -0.5;
            return (
              <li key={b.userId} className="flex items-center gap-3 rounded-2xl bg-card p-3.5 shadow-soft">
                <Avatar className="h-11 w-11">
                  <AvatarImage src={u.photoURL} alt={u.displayName} />
                  <AvatarFallback className="bg-tint-blue font-semibold">{u.displayName.charAt(0).toUpperCase()}</AvatarFallback>
                </Avatar>
                <div className="min-w-0 flex-1">
                  <p className="break-words text-[15px] font-medium leading-snug">{u.displayName}{u.id === currentUser?.id && <span className="text-muted-foreground"> (bạn)</span>}</p>
                  <p className="text-[13px] text-muted-foreground">{pos ? "Được nhận lại" : neg ? "Cần trả" : "Đã cân bằng"}</p>
                </div>
                <p className={cn("text-[15px] font-semibold num", pos && "text-success", neg && "text-destructive", !pos && !neg && "text-muted-foreground")}>
                  {pos ? "+" : neg ? "−" : ""}{formatVND(Math.abs(b.amount))}
                </p>
              </li>
            );
          })}
        </ul>
        <p className="mt-3 px-1 text-[13px] leading-relaxed text-muted-foreground">
          Mẹo: bạn có thể trả cho bất kỳ ai đang có số dư dương (xanh), không cần đúng người bạn nợ. Mọi người sẽ cân bằng dần.
        </p>
      </section>
      <section>
        <h2 className="mb-3 text-lg font-semibold">Khoản của tôi</h2>
        <PersonalTransactionList fund={fund} searchQuery={query} dateRange={range} />
      </section>
    </div>
  );
}
