import type { Currency } from "../AmountInput/CurrencySelector";
import type { ExchangeRate } from "@/hooks/useExchangeRate";

export interface SplitMember {
  id: string;
  displayName: string;
  photoURL?: string;
}

export interface SplitSectionProps {
  memberUsers: SplitMember[];
  splits: { userId: string; amount: number }[];
  amount: string;
  currentUserId?: string;
  currency?: { code: string; name: string; symbol: string; flag?: string };
  convertedAmount?: number | null;
  replaceSplits: (splits: { userId: string; amount: number }[]) => void;
  setAmount: (amount: string) => void;
  onCurrencyChange: (currency: Currency, convertedAmount: number | null) => void;
  /** shared with the even-mode amount field, so the same rate is used in both modes */
  rate: ExchangeRate;
}
