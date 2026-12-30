import { useRef } from "react";
import { Fund } from "@/types";
import { LLMTransactionResponse } from "@/services/aiService";
import { CreateTransactionSheet } from "@/components/transactions/CreateTransactionSheet";

interface AiResultSheetProps {
  fund: Fund;
  response: LLMTransactionResponse | null;
  prompt: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

/** Transaction sheet pre-filled with the AI result; data is only passed when available. */
export function AiResultSheet({ fund, response, prompt, open, onOpenChange }: AiResultSheetProps) {
  const transactionSheetRef = useRef<HTMLButtonElement>(null);

  return (
    <CreateTransactionSheet
      fund={fund}
      initialData={response ? {
        description: response.desc,
        amount: response.totalAmount.toString(),
        splits: fund.members.map(memberId => {
          const amountStr = response.users[memberId];
          const amount = amountStr ? parseInt(amountStr) : 0;
          return { userId: memberId, amount };
        }),
        reasoning: response.reasoning,
        aiGenerated: true,
        aiPrompt: prompt
      } : undefined}
      openSheet={open}
      onOpenChange={onOpenChange}
    >
      <button ref={transactionSheetRef} className="hidden">Mở</button>
    </CreateTransactionSheet>
  );
}
