import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import type { ExchangeRate } from "@/hooks/useRates";
import { formatNumberWithSeparators } from "@/lib/utils";
import { CurrencySelector, type Currency } from "../AmountInput/CurrencySelector";
import { RateEditor } from "../RateEditor";
import { AmountChips } from "./AmountChips";

export interface KnownTotal { on: boolean; text: string; meIn: boolean }

interface Props {
  /** currency new rows start with; a row can pick its own */
  defaultCurrency: Currency;
  onDefaultCurrency: (c: Currency) => void;
  /** every foreign currency in use, each with its own (editable) rate */
  rates: { currency: Currency; rate: ExchangeRate }[];
  known: KnownTotal;
  onKnown: (k: KnownTotal) => void;
  steps: number[];
  /** the "chia phần còn lại" outcome, in the default currency */
  rest: number;
  poolSize: number;
  poolShare: number;
}

const fx = (n: number) => formatNumberWithSeparators(Math.round(n * 100) / 100);

/** Slim controls above the person list: default currency, rates in use, and the optional "I know the bill total". */
export function CustomOptions({ defaultCurrency, onDefaultCurrency, rates, known, onKnown, steps, rest, poolSize, poolShare }: Props) {
  const total = parseFloat(known.text) || 0;
  const sym = defaultCurrency.symbol;
  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between gap-3 text-sm">
        <span className="min-w-0 text-muted-foreground">Đơn vị tiền mặc định (mỗi người đổi riêng được)</span>
        <div className="w-[104px] shrink-0"><CurrencySelector selectedCurrency={defaultCurrency} onCurrencyChange={onDefaultCurrency} label="Đơn vị tiền mặc định" /></div>
      </div>
      {rates.map(({ currency, rate }) => <RateEditor key={currency.code} currency={currency} rate={rate} />)}

      {known.on ? (
        <div className="rounded-2xl border border-border bg-card p-3">
          <div className="flex items-center justify-between gap-3">
            <span className="text-sm font-medium">Tổng hóa đơn</span>
            <button type="button" className="press text-xs text-primary underline" onClick={() => onKnown({ ...known, on: false, text: "" })}>Bỏ</button>
          </div>
          <div className="relative mt-1">
            <Input
              inputMode="decimal" placeholder="0" aria-label="Tổng hóa đơn" value={known.text}
              onChange={(e) => onKnown({ ...known, text: e.target.value.replace(/[^\d.]/g, "").replace(/(\..*)\./g, "$1") })}
              className="h-12 pr-8 text-right text-xl font-bold num"
            />
            <span className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-muted-foreground">{sym}</span>
          </div>
          <AmountChips value={total} tone="neutral" steps={steps} zeros={defaultCurrency.code === "VND"} onChange={(n) => onKnown({ ...known, text: n > 0 ? String(n) : "" })} />
          <label className="mt-2 flex cursor-pointer items-center gap-2 text-[13px]">
            <Checkbox checked={known.meIn} onCheckedChange={(v) => onKnown({ ...known, meIn: !!v })} />
            Bạn cũng dùng một phần
          </label>
          <p className={`mt-1 text-[13px] leading-snug ${rest < 0 ? "text-destructive" : "text-muted-foreground"}`}>
            {rest < 0
              ? `Số đã nhập vượt tổng hóa đơn ${fx(-rest)} ${sym}. Giảm bớt hoặc tăng tổng.`
              : poolSize > 0
                ? `Còn lại ${fx(rest)} ${sym} chia đều cho ${poolSize} người chưa có số tiền: mỗi người ${fx(poolShare)} ${sym}.`
                : `Mọi người đã có số tiền. Phần còn lại (${fx(rest)} ${sym}) tính là phần của bạn.`}
          </p>
        </div>
      ) : (
        <button type="button" className="press w-full rounded-2xl border border-dashed border-border py-2 text-center text-xs font-medium text-primary" onClick={() => onKnown({ ...known, on: true })}>
          Đã biết tổng hóa đơn? Chia phần còn lại cho những người chưa có số
        </button>
      )}
    </div>
  );
}
