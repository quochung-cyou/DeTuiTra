import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn, formatNumberWithSeparators, numberToVietnameseText } from "@/lib/utils";

const PRESETS: [number, string][] = [[10000, "10K"], [50000, "50K"], [100000, "100K"], [200000, "200K"], [500000, "500K"], [1000000, "1 triệu"], [2000000, "2 triệu"], [5000000, "5 triệu"]];

export interface Suggestion { key: string; label: string; amount: number; best?: boolean }

/**
 * Suggested amounts from the balances: the amount that settles both (when I owe and they are owed),
 * then my balance and theirs, each labelled by who owes / is owed. Zero balances are skipped.
 */
export function suggestReturnAmounts(myBalance: number, theirBalance: number, theirName: string): Suggestion[] {
  const mine = Math.round(Math.abs(myBalance));
  const theirs = Math.round(Math.abs(theirBalance));
  const myDebt = myBalance < 0 ? mine : 0;
  const theirCredit = theirBalance > 0 ? theirs : 0;
  const settle = myDebt && theirCredit ? Math.min(myDebt, theirCredit) : 0;
  const out: Suggestion[] = [];
  if (settle) out.push({ key: "settle", label: "Vừa đủ cân bằng", amount: settle, best: true });
  // both balances are offered whatever their sign: "you owe / are owed" and "they owe / are owed"
  const add = (key: string, label: string, amount: number) => { if (amount && !out.some((o) => o.amount === amount && o.key !== key)) out.push({ key, label, amount }); };
  add("mine", myBalance < 0 ? "Bạn đang nợ" : "Bạn được nhận", mine);
  add("theirs", theirBalance < 0 ? `${theirName} đang nợ` : `${theirName} được nhận`, theirs);
  return out;
}

interface Props {
  amount: string;
  suggestions: Suggestion[];
  onChange: (value: string) => void;
}

/** The amount field with one-tap suggestions on top, fixed presets and "+000" below. */
export function ReturnAmountSection({ amount, suggestions, onChange }: Props) {
  const value = parseInt(amount) || 0;
  const addZeros = (n: number) => onChange(amount ? amount + "0".repeat(n) : "");
  return (
    <div className="space-y-2">
      <Label htmlFor="amount">Số tiền</Label>

      {suggestions.length > 0 && (
        <div className="space-y-1.5" role="group" aria-label="Số tiền gợi ý">
          <p className="text-xs text-muted-foreground">Gợi ý theo số dư, bấm để điền:</p>
          <div className="flex flex-wrap gap-2">
            {suggestions.map((s) => (
              <button
                key={s.key} type="button" onClick={() => onChange(String(s.amount))}
                className={cn("press min-w-0 rounded-2xl border px-3 py-2 text-left", s.best ? "border-primary bg-primary/10" : "border-border bg-card", value === s.amount && "ring-2 ring-primary/40")}
              >
                <span className="block break-words text-xs text-muted-foreground">{s.label}{s.best && " ✓"}</span>
                <span className="block whitespace-nowrap text-[15px] font-bold num">{formatNumberWithSeparators(s.amount)} ₫</span>
              </button>
            ))}
          </div>
        </div>
      )}

      <div className="relative">
        <Input
          id="amount" placeholder="Nhập số tiền" value={amount} inputMode="numeric" required
          onChange={(e) => onChange(e.target.value.replace(/\D/g, ""))}
          className="h-12 pl-12 text-right text-lg font-medium"
        />
        <span className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3 font-medium text-muted-foreground">VND</span>
      </div>
      {value > 0 && (
        <div className="mt-1 space-y-1 text-sm text-muted-foreground">
          <div className="font-medium">{formatNumberWithSeparators(amount)} VND</div>
          <div className="text-xs italic">{numberToVietnameseText(amount)}</div>
        </div>
      )}

      <div className="grid grid-cols-4 gap-2">
        {PRESETS.map(([n, label]) => (
          <Button key={n} type="button" variant="outline" size="sm" onClick={() => onChange(String(n))} className="h-8 text-xs">{label}</Button>
        ))}
      </div>
      <div className="flex gap-2">
        {[3, 4, 5].map((n) => (
          <Button key={n} type="button" variant="ghost" size="sm" onClick={() => addZeros(n)} className="h-8 flex-1 text-xs">+ {"0".repeat(n)}</Button>
        ))}
      </div>
    </div>
  );
}
