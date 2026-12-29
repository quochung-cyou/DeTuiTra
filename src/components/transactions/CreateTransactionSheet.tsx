import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";
import { useApp } from "@/context/AppContext";
import { Fund } from "@/types";
import { useMemo, useState, useEffect } from "react";
import { Currency } from "./AmountInput/CurrencySelector";
import { useExchangeRate } from "@/hooks/useExchangeRate";
import { useTransactionForm } from "@/hooks/useTransactionForm";
import { useTransactionAI } from "@/hooks/useTransactionAI";
import { useTransactionSheet } from "@/hooks/useTransactionSheet";
import { useSplitMode } from "@/hooks/useSplitMode";
import { useSubmitTransaction } from "@/hooks/useSubmitTransaction";
import { guessCategory } from "@/utils/categories";
import { TransactionSheetHeader } from "./TransactionSheetHeader";
import { ValidationErrorsDisplay } from "./ValidationErrorsDisplay";
import { DescriptionInput } from "./DescriptionInput/index";
import { CategoryPicker } from "./CategoryPicker";
import { AmountInput } from "./AmountInput/index";
import { SplitModeSwitch, SplitSection } from "./SplitSection/index";
import { AIReasoningSection } from "./AIReasoningSection";
import { FormActionButtons } from "./FormActionButtons";

interface CreateTransactionSheetProps {
  fund: Fund;
  children: React.ReactNode;
  initialData?: {
    description?: string;
    amount?: string;
    paidBy?: string;
    splits?: { userId: string; amount: number }[];
    reasoning?: string;
    aiGenerated?: boolean;
    aiPrompt?: string;
    currency?: Currency;
    convertedAmount?: number | null;
  };
  openSheet?: boolean;
  onOpenChange?: (open: boolean) => void;
}

/** Add-transaction sheet (manual or AI-assisted): wires the form, split mode, AI and submit hooks to the visual pieces. */
export function CreateTransactionSheet({ fund, children, initialData, openSheet, onOpenChange }: CreateTransactionSheetProps) {
  const { currentUser, getUserById, createTransaction } = useApp();
  const split = useSplitMode(!!initialData?.splits?.some((x) => x.amount !== 0));
  const [category, setCategory] = useState<string | undefined>();
  const memberUsers = useMemo(() => fund.members.map((id) => getUserById(id)), [fund.members, getUserById]);

  const form = useTransactionForm({ memberUsers, currentUserId: currentUser?.id });
  const { formData, setDescription, setAmount, setSplits, validationErrors, showValidation, setShowValidation, validateForm, resetForm, initializeForm } = form;

  // every member gets a line from the start
  useEffect(() => {
    if (formData.splits.length === 0 && memberUsers.length > 0) setSplits(memberUsers.map((u) => ({ userId: u.id, amount: 0 })));
  }, [memberUsers, formData.splits, setSplits]);

  const { isReprocessingAI, handleRerunAI } = useTransactionAI({
    fund,
    memberUsers,
    validateForm,
    onAIResult: (result) => {
      setDescription(result.desc || formData.description);
      setAmount(result.totalAmount.toString());
      setSplits(fund.members.map((id) => ({ userId: id, amount: result.users[id] ? parseInt(result.users[id]) : 0 })));
      split.setMode("custom"); // the AI gives per-person amounts
      if (initialData) initialData.reasoning = result.reasoning;
    },
  });

  const { isOpen: open, handleSheetOpenChange } = useTransactionSheet({
    fund, openSheet, onOpenChange, initialData, resetForm, initializeForm,
    loadUserFunds: () => {},
    currentUserId: currentUser?.id,
    splits: formData.splits,
    handleUpdateSplit: form.handleUpdateSplit,
    validateForm,
  });

  // one live (or hand-typed) exchange rate for the whole form, shared by both split modes
  const rate = useExchangeRate(formData.currency);
  const suggestedCategory = useMemo(() => guessCategory(formData.description), [formData.description]);

  const handleSubmit = useSubmitTransaction({
    form, fundId: fund.id, userId: currentUser?.id, category: category ?? suggestedCategory,
    splitMode: split.mode, splitNote: split.note, createTransaction,
    done: () => { handleSheetOpenChange(false); resetForm(); split.reset(); setCategory(undefined); },
  });

  const descriptionError = showValidation ? validationErrors.find((e) => e.field === "description")?.message : undefined;

  const splitSection = (
    <div data-field="splits">
      <SplitSection
        mode={split.mode} memberUsers={memberUsers} splits={formData.splits} amount={formData.amount}
        currentUserId={currentUser?.id} currency={formData.currency} convertedAmount={formData.convertedAmount}
        replaceSplits={setSplits} setAmount={setAmount} onCurrencyChange={form.handleCurrencyChange} onNote={split.setNote}
      />
    </div>
  );

  return (
    <Sheet open={open} onOpenChange={handleSheetOpenChange} defaultOpen={false}>
      <SheetTrigger asChild>{children}</SheetTrigger>
      <SheetContent className="flex h-[100dvh] w-full flex-col overflow-hidden border-l-0 p-0 sm:max-w-md sm:border-l">
        <TransactionSheetHeader fundName={fund.name} />

        <form onSubmit={handleSubmit} className="flex min-h-0 flex-1 flex-col">
          <div className="transaction-form-content flex-1 space-y-6 overflow-y-auto px-6 pb-6 pt-4">
            <ValidationErrorsDisplay errors={validationErrors.map((e) => e.message)} showValidation={showValidation} onDismiss={() => setShowValidation(false)} />
            <SplitModeSwitch value={split.mode} onChange={split.change} />

            {split.mode === "even" && (
              <div data-field="amount">
                {/* @ts-ignore - TypeScript is having issues with the props */}
                <AmountInput
                  amount={formData.amount} handleAmountChange={form.handleAmountChange} setPresetAmount={form.setPresetAmount}
                  addZeros={form.addZeros} onCurrencyChange={form.handleCurrencyChange} currency={formData.currency} rate={rate}
                />
              </div>
            )}
            {split.mode === "custom" && splitSection}

            {/* @ts-ignore - TypeScript is having issues with the props */}
            <DescriptionInput description={formData.description} setDescription={setDescription} validateForm={validateForm} error={descriptionError} />
            <CategoryPicker value={category} onChange={setCategory} suggested={suggestedCategory} />
            {split.mode === "even" && splitSection}

            <AIReasoningSection
              reasoning={initialData?.reasoning} aiPrompt={initialData?.aiPrompt} aiGenerated={initialData?.aiGenerated}
              isReprocessingAI={isReprocessingAI} handleRerunAI={handleRerunAI} currentUserId={currentUser?.id || ""}
            />
          </div>
          <FormActionButtons amount={formData.amount} handleSheetOpenChange={handleSheetOpenChange} />
        </form>
      </SheetContent>
    </Sheet>
  );
}
