import { useRates, type ExchangeRate } from "@/hooks/useRates";
import type { Currency } from "@/components/transactions/AmountInput/CurrencySelector";

export type { ExchangeRate };

/** The rate of one currency (the even split and its amount field use a single currency). */
export function useExchangeRate(currency: Currency): ExchangeRate {
  return useRates([currency.code])(currency.code);
}
