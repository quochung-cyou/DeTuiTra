
import {
  Sheet,
  SheetContent,
  SheetTrigger,
} from "@/components/ui/sheet";
import { useApp } from "@/context/AppContext";
import { Fund } from "@/types";
import { useMemo, useState, useEffect, useRef, ChangeEvent } from "react";
import { Currency } from "./AmountInput/CurrencySelector";
import { useExchangeRate } from "@/hooks/useExchangeRate";

const SPLIT_MODE_KEY = "detuitra.splitMode";
import { toast } from "sonner";
import { feedback } from "@/utils/feedback";

// Custom hooks
import { useTransactionForm } from "@/hooks/useTransactionForm";
import { useTransactionAI } from "@/hooks/useTransactionAI";
import { useTransactionSheet } from "@/hooks/useTransactionSheet";

// Custom components
import { TransactionSheetHeader } from "./TransactionSheetHeader";
import { ValidationErrorsDisplay } from "./ValidationErrorsDisplay";
import { DescriptionInput } from "./DescriptionInput/index";
import { CategoryPicker } from "./CategoryPicker";
import { guessCategory } from "@/utils/categories";
import { AmountInput } from "./AmountInput/index";
import { SplitModeSwitch, SplitSection, type SplitMode } from "./SplitSection/index";
import { AIReasoningSection } from "./AIReasoningSection";
import { FormActionButtons } from "./FormActionButtons";

// Utilities and services
import { formatNumberWithSeparators } from "@/lib/utils";

// Re-export types to fix TypeScript errors
type ValidateFormOptions = { showErrors?: boolean; forceUpdate?: boolean };
type ValidateFormFunction = (options: ValidateFormOptions) => boolean;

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

// No need for timing constants anymore with effect-based architecture

/**
 * CreateTransactionSheet component for creating new transactions
 * Supports both manual creation and AI-assisted transaction creation
 */
export function CreateTransactionSheet({
  fund,
  children,
  initialData,
  openSheet,
  onOpenChange,
}: CreateTransactionSheetProps) {
  const { currentUser, getUserById, createTransaction } = useApp();
  // even: type the total, untick who is not in. custom: type each person's amount, the total is the sum.
  // remembered across sessions: people who always split by hand don't have to switch every time
  const startMode: SplitMode = initialData?.splits?.some((x) => x.amount !== 0) ? "custom" : (localStorage.getItem(SPLIT_MODE_KEY) as SplitMode) === "custom" ? "custom" : "even";
  const [splitMode, setSplitMode] = useState<SplitMode>(startMode);
  const [splitNote, setSplitNote] = useState("");

  // Get user objects for fund members
  const memberUsers = useMemo(() => {
    return fund.members.map(memberId => getUserById(memberId));
  }, [fund.members, getUserById]);

  // Use custom hooks for transaction functionality
  const {
    formData,
    setDescription,
    setAmount,
    setSplits,
    setAiPrompt,
    validationErrors,
    showValidation,
    setShowValidation,
    validateForm,
    handleAmountChange,
    addZeros,
    setPresetAmount,
    distributeEvenly,
    handleUpdateSplit,
    handleCurrencyChange,
    resetForm,
    initializeForm,
  } = useTransactionForm({
    memberUsers,
    currentUserId: currentUser?.id,
  });
  
  // Initialize splits for all members if empty
  useEffect(() => {
    if (formData.splits.length === 0 && memberUsers.length > 0) {
      const initialSplits = memberUsers.map(user => ({
        userId: user.id,
        amount: 0,
      }));
      setSplits(initialSplits);
    }
  }, [memberUsers, formData.splits, setSplits]);

  // Use AI hook for transaction processing
  const {
    isReprocessingAI,
    processAIPrompt,
    handleRerunAI,
  } = useTransactionAI({
    fund,
    memberUsers,
    onAIResult: (result) => {
      // Update form with AI results
      setDescription(result.desc || formData.description);
      setAmount(result.totalAmount.toString());
      
      // Update splits with the new amounts
      const newSplits = fund.members.map(memberId => {
        const amountStr = result.users[memberId];
        const amount = amountStr ? parseInt(amountStr) : 0;
        return { userId: memberId, amount };
      });
      
      setSplits(newSplits);
      setSplitMode("custom"); // AI gives per-person amounts
      
      // Update the reasoning field in the initialData object if possible
      if (initialData) {
        initialData.reasoning = result.reasoning;
      }
    },
    validateForm,
  });

  // Use sheet hook for managing the sheet state and split editing
  const {
    isOpen: open,
    isClosing,
    localFund,
    handleSheetOpenChange,
    editingSplitUserId,
    editingSplitValue,
    startEditingSplit,
    handleEditingSplitChange,
    toggleSplitValueSign,
    saveEditingSplit,
    cancelEditingSplit,
  } = useTransactionSheet({
    fund,
    openSheet,
    onOpenChange,
    initialData,
    resetForm,
    initializeForm,
    loadUserFunds: () => {}, // Placeholder - this should be implemented
    currentUserId: currentUser?.id,
    splits: formData.splits,
    handleUpdateSplit,
    validateForm,
  });

  // one live (or hand-typed) exchange rate for the whole form, shared by both split modes
  const rate = useExchangeRate(formData.currency);

  // References to prevent circular updates
  const descriptionInputRef = useRef<HTMLInputElement>(null);
  const [showDescriptionPresets, setShowDescriptionPresets] = useState(false);
  const [category, setCategory] = useState<string | undefined>();
  const suggestedCategory = useMemo(() => guessCategory(formData.description), [formData.description]);

  // Debug effect to log state changes
  useEffect(() => {
  }, [open]);
  
  // Sheet closing is now handled by useTransactionSheet hook

  // Using handleAmountChange from useTransactionForm hook
  
  // Using addZeros from useTransactionForm hook
  
  // Using setPresetAmount from useTransactionForm hook
  
  // Format the amount as currency while user is typing
  const formatAmountForDisplay = (value: string) => {
    if (!value) return '';
    
    // Parse the numeric value, preserving negative sign
    const isNegative = value.startsWith('-');
    const numericValue = parseInt(value);
    if (isNaN(numericValue)) return '';
    
    // Format with thousand separators, preserving negative sign
    return formatNumberWithSeparators(numericValue);
  };

  // Using distributeEvenly from useTransactionForm hook

  // Using handleUpdateSplit from useTransactionForm hook
  
  // Handle currency change from AmountInput
  const onCurrencyChangeHandler = (currency: Currency, convertedAmount: number | null) => {
    // Use the handleCurrencyChange function from useTransactionForm
    handleCurrencyChange(currency, convertedAmount);
  };

  // Using startEditingSplit from useTransactionSheet hook

  // Using saveEditingSplit from useTransactionSheet hook

  // Using cancelEditingSplit from useTransactionSheet hook
  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    // Force validation with errors shown
    const isValid = validateForm({ showErrors: true, forceUpdate: true });
    
    if (!isValid) {
      feedback.error();
      // Scroll to the top where errors are displayed
      const contentElement = document.querySelector('.transaction-form-content');
      if (contentElement) {
        contentElement.scrollTop = 0;
      }
      return;
    }
    
    if (!currentUser || !formData.amount) {
      return;
    }
    
    const totalAmount = parseFloat(formData.amount);
    
    const allZero = formData.splits.every(split => split.amount === 0);
    if (allZero) {
      distributeEvenly();
      toast.info("Đã tự động chia đều số tiền");
      return;
    }
    
    const isForeignCurrency = formData.currency?.code !== "VND" && formData.currency?.code;
    const finalAmount = isForeignCurrency && formData.convertedAmount ? 
      formData.convertedAmount : 
      totalAmount;

    let finalDescription = formData.description || "Giao dịch mới";
    if (isForeignCurrency && formData.convertedAmount && totalAmount > 0) {
      const rate = Math.round(formData.convertedAmount / totalAmount);
      finalDescription = `(${totalAmount} ${formData.currency.code}) (Rate: ${formatNumberWithSeparators(rate)} VND/${formData.currency.code}) ${finalDescription}`;
    }
    // amounts entered in several currencies: say so in the description, the saved amounts are all VND
    if (splitMode === "custom" && splitNote) finalDescription = `${splitNote} ${finalDescription}`;
      
    createTransaction({
      fundId: fund.id,
      description: finalDescription,
      category: category ?? suggestedCategory,
      amount: finalAmount,
      paidBy: currentUser.id,
      splits: formData.splits,
      currencyCode: formData.currency?.code,
      originalAmount: isForeignCurrency ? totalAmount : undefined,
      exchangeRate: isForeignCurrency && formData.convertedAmount ? 
        formData.convertedAmount / totalAmount : 
        undefined
    });
    
    feedback.success(); // the row appears optimistically, so the reward is instant
    // Close the sheet
    handleSheetOpenChange(false);
    
    // Reset the form
    resetForm();
    setSplitNote("");
    setSplitMode("even");
    setCategory(undefined);
  };

  const changeSplitMode = (mode: SplitMode) => {
    setSplitMode(mode); // the currency, rate, total and shares carry over in both directions
    localStorage.setItem(SPLIT_MODE_KEY, mode);
  };

  const splitSection = (
    <SplitSection
      mode={splitMode}
      memberUsers={memberUsers}
      splits={formData.splits}
      amount={formData.amount}
      currentUserId={currentUser?.id}
      currency={formData.currency}
      convertedAmount={formData.convertedAmount}
      replaceSplits={setSplits}
      setAmount={setAmount}
      onCurrencyChange={handleCurrencyChange}
      onNote={setSplitNote}
    />
  );

  // Using formatCurrency from transactionUtils

  return (
    <Sheet 
      open={open} 
      onOpenChange={handleSheetOpenChange}
      defaultOpen={false}
    >
      <SheetTrigger asChild>
        {children}
      </SheetTrigger>
      <SheetContent className="flex h-[100dvh] w-full flex-col overflow-hidden border-l-0 p-0 sm:max-w-md sm:border-l">
        <TransactionSheetHeader fundName={fund.name} />
        
        <form onSubmit={handleSubmit} className="flex min-h-0 flex-1 flex-col">
          <div className="flex-1 overflow-y-auto px-6 pb-6 pt-4 space-y-6 transaction-form-content">
            <ValidationErrorsDisplay 
              errors={validationErrors.map(error => error.message)} 
              showValidation={showValidation} 
              onDismiss={() => setShowValidation(false)} 
            />
            
            <SplitModeSwitch value={splitMode} onChange={changeSplitMode} />

            {splitMode === "even" && (
              <>
                {/* @ts-ignore - TypeScript is having issues with the props */}
                <AmountInput
                  amount={formData.amount}
                  handleAmountChange={handleAmountChange}
                  setPresetAmount={setPresetAmount}
                  addZeros={addZeros}
                  onCurrencyChange={onCurrencyChangeHandler}
                  currency={formData.currency}
                  rate={rate}
                />
              </>
            )}

            {splitMode === "custom" && splitSection}

            {/* @ts-ignore - TypeScript is having issues with the props */}
            <DescriptionInput 
              description={formData.description} 
              setDescription={setDescription} 
              validateForm={validateForm} 
            />
            
            <CategoryPicker value={category} onChange={setCategory} suggested={suggestedCategory} />

            {splitMode === "even" && splitSection}

            <AIReasoningSection 
              reasoning={initialData?.reasoning}
              aiPrompt={initialData?.aiPrompt}
              aiGenerated={initialData?.aiGenerated}
              isReprocessingAI={isReprocessingAI}
              handleRerunAI={handleRerunAI}
              currentUserId={currentUser?.id || ''}
            />
          </div>
          
          <FormActionButtons 
            amount={formData.amount}
            handleSheetOpenChange={handleSheetOpenChange}
          />
        </form>
      </SheetContent>
    </Sheet>
  );
}
