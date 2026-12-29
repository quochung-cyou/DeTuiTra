import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { cn } from "@/lib/utils";
import { CurrencySelector, type Currency } from "../AmountInput/CurrencySelector";
import { AmountChips } from "./AmountChips";
import type { SplitMember } from "./types";

export type Role = "debt" | "credit";

/** Your own line: balances itself by default, or is typed like everybody else's. */
export interface SelfLine {
  auto: boolean;
  onAuto: (on: boolean) => void;
  /** the computed amount, e.g. "+150.000 ₫" */
  valueText: string;
  tone: "plus" | "minus" | "zero";
}

interface Props {
  member: SplitMember;
  self?: SelfLine;
  role: Role;
  /** always positive; the role gives the sign */
  magnitude: number;
  text: string;
  currency: Currency;
  onCurrency: (c: Currency) => void;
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

/** One person: role (Nợ tiền by default), currency, amount, and while selected the tap-to-add chips. */
export function CustomRow({ member, self, role, magnitude, text, currency, onCurrency, open, disabled, steps, zeros, auto, onFocus, onRole, onText, onBlur, onMagnitude }: Props) {
  const typing = !self || !self.auto;
  return (
    <li className={cn("rounded-2xl border bg-card p-3", open && typing ? "border-primary/40" : "border-border")}>
      <div className="flex items-center gap-3">
        <Avatar className="h-9 w-9 shrink-0">
          <AvatarImage src={member.photoURL} alt="" />
          <AvatarFallback>{member.displayName.charAt(0)}</AvatarFallback>
        </Avatar>
        <span className="min-w-0 flex-1 break-words text-[15px] font-medium leading-snug">
          {member.displayName}{self && <span className="font-normal text-muted-foreground"> (bạn)</span>}
        </span>
        {self && (
          <label className="flex shrink-0 cursor-pointer items-center gap-2 text-xs text-muted-foreground">
            Tự cân bằng
            <Switch checked={self.auto} onCheckedChange={self.onAuto} aria-label="Dòng của bạn tự cân bằng" />
          </label>
        )}
      </div>

      {self?.auto ? (
        <p className={cn("mt-2 text-right text-base font-bold num", self.tone === "plus" ? "text-success" : self.tone === "minus" ? "text-destructive" : "text-muted-foreground")}>{self.valueText}</p>
      ) : (
        <>
          <div className="mt-2 flex items-center gap-2">
            <div role="radiogroup" aria-label={`Vai của ${member.displayName}`} className="grid shrink-0 grid-cols-2 rounded-full bg-muted p-0.5 text-xs font-semibold">
              {(["debt", "credit"] as Role[]).map((r) => (
                <button
                  key={r} type="button" role="radio" aria-checked={role === r} onClick={() => onRole(r)}
                  className={cn("press rounded-full px-2.5 py-1.5", role === r ? (r === "debt" ? "bg-destructive text-destructive-foreground" : "bg-success text-primary-foreground") : "text-muted-foreground")}
                >
                  {r === "debt" ? "Nợ tiền" : "Được trả"}
                </button>
              ))}
            </div>
            <CurrencySelector compact selectedCurrency={currency} onCurrencyChange={onCurrency} label={`Đơn vị tiền của ${member.displayName}`} />
            <Input
              inputMode="decimal" placeholder={auto ?? "0"} disabled={disabled} aria-label={`Số tiền của ${member.displayName}`}
              value={text} onFocus={onFocus} onBlur={onBlur} onChange={(e) => onText(e.target.value)}
              onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); (e.currentTarget.closest("li")?.nextElementSibling?.querySelector("input") as HTMLInputElement | null)?.focus(); } }}
              className={cn("h-11 min-w-0 flex-1 text-right text-base font-semibold num", magnitude > 0 && (role === "debt" ? "text-destructive" : "text-success"))}
            />
          </div>
          {auto && <p className="mt-1 text-right text-[11px] text-muted-foreground">tự chia phần còn lại</p>}
          {open && !disabled && <AmountChips value={magnitude} tone={role} steps={steps} zeros={zeros} onChange={onMagnitude} />}
        </>
      )}
    </li>
  );
}
