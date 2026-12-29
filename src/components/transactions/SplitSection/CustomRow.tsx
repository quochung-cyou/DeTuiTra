import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { AmountChips } from "./AmountChips";
import type { SplitMember } from "./types";

export type Role = "debt" | "credit";

interface Props {
  member: SplitMember;
  role: Role;
  /** always positive; the role gives the sign */
  magnitude: number;
  text: string;
  open: boolean;
  disabled: boolean;
  steps: number[];
  zeros: boolean;
  /** filled in automatically from "chia phần còn lại" (shown as a hint until the user types a number) */
  auto?: string;
  onFocus: () => void;
  onRole: (r: Role) => void;
  onText: (text: string) => void;
  onBlur: () => void;
  onMagnitude: (n: number) => void;
}

/** One person: role switch (Nợ tiền is the default), the amount, and, while selected, the tap-to-add chips. */
export function CustomRow({ member, role, magnitude, text, open, disabled, steps, zeros, auto, onFocus, onRole, onText, onBlur, onMagnitude }: Props) {
  return (
    <li className={cn("rounded-2xl border bg-card p-3", open ? "border-primary/40" : "border-border")}>
      <div className="flex items-center gap-3">
        <Avatar className="h-9 w-9 shrink-0">
          <AvatarImage src={member.photoURL} alt="" />
          <AvatarFallback>{member.displayName.charAt(0)}</AvatarFallback>
        </Avatar>
        <span className="min-w-0 flex-1 break-words text-[15px] font-medium leading-snug">{member.displayName}</span>
      </div>
      <div className="mt-2 flex items-center gap-2">
        <div role="radiogroup" aria-label={`Vai của ${member.displayName}`} className="grid shrink-0 grid-cols-2 rounded-full bg-muted p-0.5 text-xs font-semibold">
          {(["debt", "credit"] as Role[]).map((r) => (
            <button
              key={r} type="button" role="radio" aria-checked={role === r} onClick={() => onRole(r)}
              className={cn("press rounded-full px-3 py-1.5", role === r ? (r === "debt" ? "bg-destructive text-destructive-foreground" : "bg-success text-primary-foreground") : "text-muted-foreground")}
            >
              {r === "debt" ? "Nợ tiền" : "Được trả"}
            </button>
          ))}
        </div>
        {auto && <span className="shrink-0 rounded-full bg-secondary px-2 py-1 text-[11px] font-medium text-muted-foreground">tự chia</span>}
        <Input
          inputMode="decimal" placeholder={auto ?? "0"} disabled={disabled} aria-label={`Số tiền của ${member.displayName}`}
          value={text} onFocus={onFocus} onBlur={onBlur} onChange={(e) => onText(e.target.value)}
          onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); (e.currentTarget.closest("li")?.nextElementSibling?.querySelector("input") as HTMLInputElement | null)?.focus(); } }}
          className={cn("h-11 min-w-0 flex-1 text-right text-base font-semibold num", magnitude > 0 && (role === "debt" ? "text-destructive" : "text-success"))}
        />
      </div>
      {open && !disabled && <AmountChips value={magnitude} tone={role} steps={steps} zeros={zeros} onChange={onMagnitude} />}
    </li>
  );
}
