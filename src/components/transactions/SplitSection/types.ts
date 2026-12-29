import type { Currency } from "../AmountInput/CurrencySelector";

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
  /** text for the description when amounts were entered in several currencies, e.g. "(20 USD + 10 EUR)" */
  onNote: (note: string) => void;
}
