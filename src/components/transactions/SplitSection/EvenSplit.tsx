import { useEffect, useState } from "react";
import { Minus, Plus } from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Checkbox } from "@/components/ui/checkbox";
import { cn, formatNumberWithSeparators } from "@/lib/utils";
import { evenSplitAmongParticipants, sharesFromSplits } from "@/utils/splitExplain";
import type { SplitSectionProps } from "./types";

const vnd = (n: number) => `${formatNumberWithSeparators(Math.round(n))} ₫`;

/**
 * Even split: the total is typed above; here you untick people who are not in, and give a person more than one
 * "phần" when they count for more (a couple = 2). Shares update live, there is no apply button.
 */
export function EvenSplit({ memberUsers, splits, amount, currentUserId, currency, convertedAmount, replaceSplits }: SplitSectionProps) {
  const [excluded, setExcluded] = useState<Set<string>>(new Set());
  const [weights, setWeights] = useState<Record<string, number>>({});
  const ids = memberUsers.map((m) => m.id);
  const selected = ids.filter((id) => !excluded.has(id));
  const foreign = !!currency?.code && currency.code !== "VND";
  const total = foreign ? convertedAmount ?? 0 : parseInt(amount) || 0;
  const weightKey = selected.map((id) => weights[id] ?? 1).join(",");
  const key = `${selected.join(",")}|${ids.join(",")}|${weightKey}`;

  useEffect(() => {
    if (!currentUserId) return;
    replaceSplits(total > 0 && selected.length > 0 ? evenSplitAmongParticipants(total, selected, ids, currentUserId, weights) : ids.map((userId) => ({ userId, amount: 0 })));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [total, key, currentUserId]);

  const toggle = (id: string) => setExcluded((prev) => { const n = new Set(prev); if (n.has(id)) n.delete(id); else n.add(id); return n; });
  const bump = (id: string, d: number) => setWeights((p) => ({ ...p, [id]: Math.min(20, Math.max(1, (p[id] ?? 1) + d)) }));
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
          const w = weights[m.id] ?? 1;
          return (
            <li key={m.id} className={cn("flex items-center gap-3 rounded-2xl border p-3", on ? "border-border bg-card" : "border-transparent bg-muted/50 opacity-70")}>
              <label className="press flex min-w-0 flex-1 cursor-pointer items-center gap-3">
                <Checkbox checked={on} onCheckedChange={() => toggle(m.id)} aria-label={`Tính ${m.displayName}`} />
                <Avatar className="h-9 w-9 shrink-0">
                  <AvatarImage src={m.photoURL} alt="" />
                  <AvatarFallback>{m.displayName.charAt(0)}</AvatarFallback>
                </Avatar>
                <span className="min-w-0 flex-1 break-words text-[15px] font-medium leading-snug">
                  {m.displayName}{isMe && <span className="font-normal text-muted-foreground"> (bạn)</span>}
                </span>
              </label>
              <div className="flex shrink-0 flex-col items-end gap-1">
                <span className="whitespace-nowrap text-sm font-semibold num">
                  {!on ? <span className="font-normal text-muted-foreground">Không tham gia</span> : total > 0 && share > 0 ? vnd(share) : <span className="font-normal text-muted-foreground">—</span>}
                </span>
                {on && (
                  <span className="flex items-center gap-1 rounded-full bg-muted px-1 text-xs" role="group" aria-label={`Số phần của ${m.displayName}`}>
                    <button type="button" className="press grid h-6 w-6 place-items-center rounded-full disabled:opacity-30" disabled={w <= 1} onClick={() => bump(m.id, -1)} aria-label="Bớt một phần"><Minus className="h-3 w-3" /></button>
                    <span className="min-w-[3.2rem] text-center font-medium">{w} phần</span>
                    <button type="button" className="press grid h-6 w-6 place-items-center rounded-full" onClick={() => bump(m.id, 1)} aria-label="Thêm một phần"><Plus className="h-3 w-3" /></button>
                  </span>
                )}
              </div>
            </li>
          );
        })}
      </ul>
      {onlyMe && <p className="px-1 text-[13px] text-destructive">Hãy chọn thêm ít nhất một người khác ngoài bạn.</p>}
    </div>
  );
}
