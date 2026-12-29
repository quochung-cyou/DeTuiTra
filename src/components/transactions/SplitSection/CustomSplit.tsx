import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Input } from "@/components/ui/input";
import { formatNumberWithSeparators } from "@/lib/utils";
import { sharesFromSplits, splitsFromShares } from "@/utils/splitExplain";
import type { SplitSectionProps } from "./types";

const vnd = (n: number) => `${formatNumberWithSeparators(Math.round(n))} ₫`;

/**
 * Custom split: type what each person owes (and optionally your own share). The bill total is the sum, so there is
 * no total to type and nothing to add up by hand. Values are read back from the form state, never stored twice.
 */
export function CustomSplit({ memberUsers, splits, amount, currentUserId, replaceSplits, setAmount }: SplitSectionProps) {
  if (!currentUserId) return null;
  const ids = [currentUserId, ...memberUsers.map((m) => m.id).filter((id) => id !== currentUserId)];
  const total = parseInt(amount) || 0;
  const shares = sharesFromSplits(total, splits, currentUserId);

  const setShare = (id: string, value: number) => {
    const next = splitsFromShares({ ...shares, [id]: value }, ids, currentUserId);
    replaceSplits(next.splits);
    setAmount(next.total > 0 ? String(next.total) : "");
  };

  const byId = new Map(memberUsers.map((m) => [m.id, m]));

  return (
    <div className="space-y-3">
      <div className="rounded-3xl bg-card p-4 shadow-sm">
        <div className="text-sm text-muted-foreground">Tổng hóa đơn (tự cộng)</div>
        <div className="mt-1 break-words text-3xl font-extrabold tracking-tight num">{vnd(total)}</div>
      </div>
      <p className="px-1 text-[13px] leading-snug text-muted-foreground">
        Nhập số tiền của <b className="font-semibold text-foreground">mỗi người</b>. Để trống nếu họ không tham gia. Bạn là người trả tiền nên phần của người khác sẽ được trả lại cho bạn.
      </p>
      <ul className="space-y-1.5">
        {ids.map((id) => {
          const m = byId.get(id);
          if (!m) return null;
          const isMe = id === currentUserId;
          const value = shares[id] ?? 0;
          return (
            <li key={id} className="flex items-center gap-3 rounded-2xl border border-border bg-card p-3">
              <Avatar className="h-9 w-9 shrink-0">
                <AvatarImage src={m.photoURL} alt="" />
                <AvatarFallback>{m.displayName.charAt(0)}</AvatarFallback>
              </Avatar>
              <label htmlFor={`share-${id}`} className="min-w-0 flex-1 break-words text-[15px] font-medium leading-snug">
                {m.displayName}
                <span className="block text-xs font-normal text-muted-foreground">{isMe ? "Phần của bạn (không bắt buộc)" : "Số tiền người này nợ"}</span>
              </label>
              <div className="relative w-32 shrink-0">
                <Input
                  id={`share-${id}`} inputMode="numeric" placeholder="0" aria-label={`Số tiền của ${m.displayName}`}
                  value={value > 0 ? formatNumberWithSeparators(value) : ""}
                  onChange={(e) => setShare(id, parseInt(e.target.value.replace(/\D/g, "")) || 0)}
                  className="h-11 pr-7 text-right font-semibold num"
                />
                <span className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-sm text-muted-foreground">₫</span>
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
