import { useEffect, useState } from "react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Checkbox } from "@/components/ui/checkbox";
import { cn, formatNumberWithSeparators } from "@/lib/utils";
import { evenSplitAmongParticipants, sharesFromSplits } from "@/utils/splitExplain";
import type { SplitSectionProps } from "./types";

const vnd = (n: number) => `${formatNumberWithSeparators(Math.round(n))} ₫`;

/** Even split: the total is typed above; here you only untick the people who are not part of it. */
export function EvenSplit({ memberUsers, splits, amount, currentUserId, currency, convertedAmount, replaceSplits }: SplitSectionProps) {
  const [excluded, setExcluded] = useState<Set<string>>(new Set());
  const ids = memberUsers.map((m) => m.id);
  const selected = ids.filter((id) => !excluded.has(id));
  const foreign = !!currency?.code && currency.code !== "VND";
  const total = foreign ? convertedAmount ?? 0 : parseInt(amount) || 0;
  const key = `${selected.join(",")}|${ids.join(",")}`;

  // Live: whenever the total or the ticked people change, the split is recomputed (no "apply" button).
  useEffect(() => {
    if (!currentUserId) return;
    replaceSplits(total > 0 && selected.length > 0 ? evenSplitAmongParticipants(total, selected, ids, currentUserId) : ids.map((userId) => ({ userId, amount: 0 })));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [total, key, currentUserId]);

  const toggle = (id: string) => setExcluded((prev) => { const n = new Set(prev); if (n.has(id)) n.delete(id); else n.add(id); return n; });
  const shares = currentUserId ? sharesFromSplits(total, splits, currentUserId) : {};
  const onlyMe = selected.length > 0 && selected.every((id) => id === currentUserId);

  return (
    <div className="space-y-2">
      <div className="flex items-baseline justify-between gap-2">
        <div className="text-sm font-medium">Chia cho ai?</div>
        <div className="text-xs text-muted-foreground">{selected.length}/{ids.length} người</div>
      </div>
      <ul className="space-y-1.5">
        {memberUsers.map((m) => {
          const on = !excluded.has(m.id);
          const isMe = m.id === currentUserId;
          const share = shares[m.id] ?? 0;
          return (
            <li key={m.id}>
              <label className={cn("press flex cursor-pointer items-center gap-3 rounded-2xl border p-3", on ? "border-border bg-card" : "border-transparent bg-muted/50 opacity-70")}>
                <Checkbox checked={on} onCheckedChange={() => toggle(m.id)} aria-label={`Tính ${m.displayName}`} />
                <Avatar className="h-9 w-9 shrink-0">
                  <AvatarImage src={m.photoURL} alt="" />
                  <AvatarFallback>{m.displayName.charAt(0)}</AvatarFallback>
                </Avatar>
                <span className="min-w-0 flex-1 break-words text-[15px] font-medium leading-snug">
                  {m.displayName}{isMe && <span className="font-normal text-muted-foreground"> (bạn)</span>}
                </span>
                <span className="shrink-0 whitespace-nowrap text-right text-sm font-semibold num">
                  {!on ? <span className="font-normal text-muted-foreground">Không tham gia</span> : total > 0 && share > 0 ? vnd(share) : <span className="font-normal text-muted-foreground">—</span>}
                </span>
              </label>
            </li>
          );
        })}
      </ul>
      {onlyMe && <p className="px-1 text-[13px] text-destructive">Hãy chọn thêm ít nhất một người khác ngoài bạn.</p>}
    </div>
  );
}
