import { useState } from "react";
import { commonCurrencies, type Currency } from "@/components/transactions/AmountInput/CurrencySelector";
import { useCurrencyConversion } from "@/hooks/useCurrencyConversion";

const VND = commonCurrencies[0];

export interface ExchangeRate {
  /** VND per 1 unit of the currency; null while loading or when it could not be fetched and none was typed */
  value: number | null;
  isLoading: boolean;
  /** the live rate could not be fetched (and no manual rate is set) */
  failed: boolean;
  /** the value comes from the user, not from the live feed */
  manual: boolean;
  /** the live rate, for showing next to a manual one */
  live: number | null;
  setManual: (value: number | null) => void;
}

/**
 * One exchange rate for the whole transaction form (even and custom split share it, so switching modes keeps it).
 * Live from the rate service; the user can overwrite it, which is also the way out when the service is unreachable.
 */
export function useExchangeRate(currency: Currency): ExchangeRate {
  const isVnd = currency.code === "VND";
  const { conversionRate, isLoading, error } = useCurrencyConversion(currency, VND);
  const [manual, setManualState] = useState<{ code: string; value: number } | null>(null);
  const mine = manual && manual.code === currency.code ? manual.value : null;
  const live = isVnd ? 1 : conversionRate && !error ? conversionRate : null;
  return {
    value: isVnd ? 1 : mine ?? (isLoading ? null : live),
    isLoading: !isVnd && mine === null && isLoading,
    failed: !isVnd && mine === null && !isLoading && live === null,
    manual: mine !== null,
    live,
    setManual: (value) => setManualState(value && value > 0 ? { code: currency.code, value } : null),
  };
}
