import type { FormEvent } from "react";
import { toast } from "sonner";
import { feedback } from "@/utils/feedback";
import { formatNumberWithSeparators } from "@/lib/utils";
import { focusProblem } from "@/components/transactions/FocusProblem";
import type { useTransactionForm } from "@/hooks/useTransactionForm";
import type { SplitMode } from "@/components/transactions/SplitSection/index";

type Form = ReturnType<typeof useTransactionForm>;

interface Options {
  form: Form;
  fundId: string;
  userId?: string;
  category: string;
  splitMode: SplitMode;
  splitNote: string;
  createTransaction: (tx: Record<string, unknown>) => void;
  /** closes the sheet and clears everything that belongs to this transaction */
  done: () => void;
}

/** The description the transaction is saved with: foreign-currency and multi-currency details go in front. */
function describe(form: Form, splitMode: SplitMode, splitNote: string) {
  const { formData } = form;
  const total = parseFloat(formData.amount);
  let text = formData.description || "Giao dịch mới";
  if (formData.currency?.code !== "VND" && formData.convertedAmount && total > 0) {
    const rate = Math.round(formData.convertedAmount / total);
    text = `(${total} ${formData.currency.code}) (Rate: ${formatNumberWithSeparators(rate)} VND/${formData.currency.code}) ${text}`;
  }
  return splitMode === "custom" && splitNote ? `${splitNote} ${text}` : text;
}

/** Validates, takes the user to the first problem when there is one, otherwise saves and closes. */
export function useSubmitTransaction({ form, fundId, userId, category, splitMode, splitNote, createTransaction, done }: Options) {
  return (e: FormEvent) => {
    e.preventDefault();
    const { formData, validateForm, distributeEvenly } = form;

    if (!validateForm({ showErrors: true, forceUpdate: true })) {
      feedback.error();
      const amountOk = parseFloat(formData.amount) > 0;
      const descOk = formData.description.trim().length >= 3;
      focusProblem(!amountOk ? "amount" : !descOk ? "description" : "splits");
      return;
    }
    if (!userId || !formData.amount) return;

    if (formData.splits.every((s) => s.amount === 0)) {
      distributeEvenly();
      toast.info("Đã tự động chia đều số tiền");
      return;
    }

    const total = parseFloat(formData.amount);
    const foreign = !!formData.currency?.code && formData.currency.code !== "VND";
    createTransaction({
      fundId,
      description: describe(form, splitMode, splitNote),
      category,
      amount: foreign && formData.convertedAmount ? formData.convertedAmount : total,
      paidBy: userId,
      splits: formData.splits,
      currencyCode: formData.currency?.code,
      originalAmount: foreign ? total : undefined,
      exchangeRate: foreign && formData.convertedAmount ? formData.convertedAmount / total : undefined,
    });
    feedback.success(); // the row appears optimistically, so the reward is instant
    done();
  };
}
