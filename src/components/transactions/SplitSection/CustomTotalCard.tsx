import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { formatNumberWithSeparators } from "@/lib/utils";
import type { ExchangeRate } from "@/hooks/useExchangeRate";
import { CurrencySelector, type Currency } from "../AmountInput/CurrencySelector";
import { RateEditor } from "../RateEditor";
import { AmountChips } from "./AmountChips";

export interface KnownTotal { on: boolean; text: string; meIn: boolean }

interface Props {
  currency: Currency;
  rate: ExchangeRate;
  onCurrency: (c: Currency) => void;
  /** money that moves, in the chosen currency (the sum of what was typed) */
  sum: number;
  known: KnownTotal;
  onKnown: (k: KnownTotal) => void;
  steps: number[];
  zeros: boolean;
  /** the "chia phần còn lại" outcome */
  rest: number;
  poolSize: number;
  poolShare: number;
}

const fx = (n: number) => formatNumberWithSeparators(Math.round(n * 100) / 100);

/** Top of the custom split: the total (auto-summed, or typed when the bill total is known) and the currency/rate. */
export function CustomTotalCard({ currency, rate, onCurrency, sum, known, onKnown, steps, zeros, rest, poolSize, poolShare }: Props) {
  const isVnd = currency.code === "VND";
  const total = parseFloat(known.text) || 0;
  const shown = known.on ? total : sum;
  return (
    <div className="rounded-[28px] bg-card p-4 shadow-soft">
      <div className="flex items-center justify-between gap-3">
        <span className="text-sm font-medium text-muted-foreground">{known.on ? "Tổng hóa đơn" : "Tổng tiền (tự cộng)"}</span>
        <div className="w-[118px]"><CurrencySelector selectedCurrency={currency} onCurrencyChange={onCurrency} /></div>
      </div>

      {known.on ? (
        <div className="relative py-2">
          <Input
            inputMode="decimal" placeholder="0" aria-label="Tổng hóa đơn" value={known.text}
            onChange={(e) => onKnown({ ...known, text: e.target.value.replace(/[^\d.]/g, "").replace(/(\..*)\./g, "$1") })}
            className="h-auto w-full border-0 bg-transparent px-8 py-0 text-center text-4xl font-extrabold tracking-tight num shadow-none focus-visible:bg-transparent focus-visible:ring-0"
          />
          <span className="pointer-events-none absolute right-1 top-1/2 -translate-y-1/2 text-2xl font-bold text-muted-foreground">{currency.symbol}</span>
        </div>
      ) : (
        <div className="break-words py-2 text-center text-4xl font-extrabold tracking-tight num">
          {fx(shown)} <span className="text-2xl font-bold text-muted-foreground">{currency.symbol}</span>
        </div>
      )}

      {known.on && <AmountChips value={total} tone="neutral" steps={steps} zeros={zeros} onChange={(n) => onKnown({ ...known, text: n > 0 ? String(n) : "" })} />}

      {known.on && (
        <div className="mt-2 space-y-2 text-[13px] leading-snug">
          <label className="flex cursor-pointer items-center gap-2">
            <Checkbox checked={known.meIn} onCheckedChange={(v) => onKnown({ ...known, meIn: !!v })} />
            <span>Bạn cũng dùng một phần</span>
          </label>
          {rest < 0 ? (
            <p className="text-destructive">Số đã nhập vượt tổng hóa đơn {fx(-rest)} {currency.symbol}. Giảm bớt hoặc tăng tổng.</p>
          ) : poolSize > 0 ? (
            <p className="text-muted-foreground">Còn lại {fx(rest)} {currency.symbol} chia đều cho {poolSize} người chưa có số tiền: mỗi người {fx(poolShare)} {currency.symbol}.</p>
          ) : (
            <p className="text-muted-foreground">Mọi người đã có số tiền. Phần còn lại ({fx(rest)} {currency.symbol}) tính là phần của bạn.</p>
          )}
        </div>
      )}

      {!isVnd && rate.value && shown > 0 && <p className="mt-2 text-center text-sm text-muted-foreground">≈ {formatNumberWithSeparators(Math.round(shown * rate.value))} ₫</p>}
      <div className="mt-2"><RateEditor currency={currency} rate={rate} /></div>

      <button
        type="button" className="press mt-3 w-full text-center text-xs font-medium text-primary underline-offset-2 hover:underline"
        onClick={() => onKnown({ ...known, on: !known.on, text: known.on ? "" : sum > 0 ? String(Math.round(sum * 100) / 100) : "" })}
      >
        {known.on ? "Bỏ nhập tổng, tự cộng từ số của từng người" : "Đã biết tổng hóa đơn? Chia phần còn lại cho những người chưa có số"}
      </button>
    </div>
  );
}
