import { useState, useEffect } from "react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { AmountDisplay } from "./AmountDisplay";
import { QuickAmountButtons } from "./QuickAmountButtons";
import { QuickZerosButtons } from "./QuickZerosButtons";
import { CurrencySelector, Currency, commonCurrencies } from "./CurrencySelector";
import { useCurrencyConversion } from "@/hooks/useCurrencyConversion";

interface AmountInputProps {
  amount: string;
  handleAmountChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
  setPresetAmount: (amount: number) => void;
  addZeros: (count: number) => void;
  onCurrencyChange?: (currency: Currency, convertedAmount: number) => void;
}

export function AmountInput({
  amount,
  handleAmountChange,
  setPresetAmount,
  addZeros,
  onCurrencyChange
}: AmountInputProps) {
  const [selectedCurrency, setSelectedCurrency] = useState<Currency>(commonCurrencies[0]); // Default to VND
  
  // Only use conversion if not VND
  const targetCurrency = commonCurrencies[0]; // Always convert to VND
  const { conversionRate, isLoading, convertAmount } = useCurrencyConversion(selectedCurrency, targetCurrency);
  
  const handleCurrencyChange = (currency: Currency) => {
    
    setSelectedCurrency(currency);
    
    // If we have an amount, convert the amount
    if (amount && onCurrencyChange) {
      const amountNum = parseFloat(amount) || 0;
      
      // For VND, no conversion needed
      if (currency.code === "VND") {
        onCurrencyChange(currency, amountNum);
        return;
      }
      
      // For other currencies, always set the currency immediately
      // If conversion rate is not available, we'll update it in the useEffect when it arrives
      if (!conversionRate) {
        onCurrencyChange(currency, null);
        return;
      }
      
      // We have a conversion rate, so convert the amount
      const convertedAmountToVND = Math.round(convertAmount(amountNum));
      
      onCurrencyChange(currency, convertedAmountToVND);
    }
  };
  
  // Effect to update converted amount when conversion rate becomes available
  useEffect(() => {
    // Skip if no amount, no onCurrencyChange, or if currency is VND
    if (!amount || !onCurrencyChange || selectedCurrency.code === "VND") return;
    
    // Skip if conversion rate is not available yet
    if (!conversionRate) return;
    
    const amountNum = parseFloat(amount) || 0;
    const convertedAmountToVND = Math.round(convertAmount(amountNum));
    
    
    // Update the converted amount with the new conversion rate
    onCurrencyChange(selectedCurrency, convertedAmountToVND);
  }, [conversionRate, amount, selectedCurrency, onCurrencyChange]);
  return (
    <div className="rounded-[28px] bg-card p-4 shadow-soft">
      <div className="flex items-center justify-between gap-3">
        <Label htmlFor="amount" className="text-sm font-medium text-muted-foreground">Số tiền</Label>
        <div className="w-[118px]">
          <CurrencySelector selectedCurrency={selectedCurrency} onCurrencyChange={handleCurrencyChange} />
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
        <span className="pointer-events-none absolute right-1 top-1/2 -translate-y-1/2 text-2xl font-bold text-muted-foreground">{selectedCurrency.symbol}</span>
      </div>

      <AmountDisplay amount={amount} currency={selectedCurrency} conversionRate={conversionRate} isLoading={isLoading} />

      <QuickAmountButtons setPresetAmount={setPresetAmount} />
      <QuickZerosButtons addZeros={addZeros} />
    </div>
  );
}
