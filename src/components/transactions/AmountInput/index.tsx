import { useEffect } from "react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { AmountDisplay } from "./AmountDisplay";
import { QuickAmountButtons } from "./QuickAmountButtons";
import { QuickZerosButtons } from "./QuickZerosButtons";
import { CurrencySelector, Currency } from "./CurrencySelector";
import { RateEditor } from "../RateEditor";
import type { ExchangeRate } from "@/hooks/useExchangeRate";

interface AmountInputProps {
  amount: string;
  handleAmountChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
  setPresetAmount: (amount: number) => void;
  addZeros: (count: number) => void;
  /** controlled: the form owns the currency, so switching split modes keeps it */
  currency: Currency;
  rate: ExchangeRate;
  /** converted = the VND value of `amount` (null while the rate is unknown) */
  onCurrencyChange: (currency: Currency, convertedAmount: number | null) => void;
}

export function AmountInput({ amount, handleAmountChange, setPresetAmount, addZeros, currency, rate, onCurrencyChange }: AmountInputProps) {
  const converted = (a: string, r: number | null) => {
    if (currency.code === "VND") return parseFloat(a) || 0;
    return r ? Math.round((parseFloat(a) || 0) * r) : null;
  };

  // keep the VND value in step with the typed amount, the currency and the rate (live or typed by hand)
  useEffect(() => {
    onCurrencyChange(currency, converted(amount, rate.value));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [amount, currency.code, rate.value]);

  return (
    <div className="rounded-[28px] bg-card p-4 shadow-soft">
      <div className="flex items-center justify-between gap-3">
        <Label htmlFor="amount" className="text-sm font-medium text-muted-foreground">Số tiền</Label>
        <div className="w-[118px]">
          <CurrencySelector selectedCurrency={currency} onCurrencyChange={(c) => onCurrencyChange(c, null)} />
        </div>
      </div>

      <div className="relative mt-1 py-2">
        <Input
          id="amount"
          placeholder="0"
          value={amount}
          onChange={handleAmountChange}
          inputMode="decimal"
          required
          className="h-auto w-full border-0 bg-transparent px-8 py-0 text-center text-5xl font-extrabold tracking-tight num shadow-none focus-visible:bg-transparent focus-visible:ring-0 short:text-4xl"
        />
        <span className="pointer-events-none absolute right-1 top-1/2 -translate-y-1/2 text-2xl font-bold text-muted-foreground">{currency.symbol}</span>
      </div>

      <AmountDisplay amount={amount} currency={currency} conversionRate={rate.value} isLoading={rate.isLoading} />
      <div className="mt-2"><RateEditor currency={currency} rate={rate} /></div>

      <QuickAmountButtons setPresetAmount={setPresetAmount} />
      <QuickZerosButtons addZeros={addZeros} />
    </div>
  );
}
