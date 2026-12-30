import { cloneElement } from "react";
import { Fund } from "@/types";
import { Button } from "@/components/ui/button";
import { SparklesIcon, Loader2Icon } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { cn } from "@/lib/utils";
import { useAiTransaction } from "@/hooks/useAiTransaction";
import { AiInputPanel } from "./AiInputPanel";
import { AiResultSheet } from "./AiResultSheet";

interface AiTransactionButtonProps {
  fund: Fund;
  variant?: "default" | "outline" | "magical";
  className?: string;
  /** Custom trigger (replaces the default purple button) */
  trigger?: React.ReactElement;
}

export function AiTransactionButton({
  fund,
  variant = "magical",
  className = "",
  trigger,
}: AiTransactionButtonProps) {
  const ai = useAiTransaction(fund);
  const { setIsOpen } = ai;

  return (
    <>
      {trigger ? (
        cloneElement(trigger, { onClick: () => setIsOpen(true) })
      ) : (
        <Button variant="soft" className={className} onClick={() => setIsOpen(true)}>
          <SparklesIcon />
          <span>Trợ lý AI</span>
        </Button>
      )}

      <Dialog open={ai.isOpen} onOpenChange={setIsOpen}>
        <DialogContent className="sm:max-w-[425px] max-h-[85vh] flex flex-col">
          <DialogHeader className="flex-shrink-0">
            <DialogTitle className="flex items-center gap-2">
              <SparklesIcon className="h-5 w-5 text-primary" />
              <span>Trợ lý thông minh</span>
            </DialogTitle>
            <DialogDescription>
              Mô tả giao dịch bằng ngôn ngữ tự nhiên và để AI giúp bạn tạo giao dịch
            </DialogDescription>
          </DialogHeader>

          <AiInputPanel
            fund={fund}
            input={ai.input}
            onInputChange={ai.setInput}
            processing={ai.processing}
            models={ai.availableModels}
            providers={ai.availableProviders}
            selectedModelId={ai.selectedModelId}
            isLoadingModels={ai.isLoadingModels}
            onSelectModel={ai.setSelectedModelId}
          />

          <DialogFooter className="flex-shrink-0 bottom-0 pt-3 pb-1 bg-background border-t mt-2">
            <Button
              variant="outline"
              onClick={() => setIsOpen(false)}
              className="h-10 px-4"
            >
              Hủy
            </Button>
            <Button
              onClick={ai.processMessage}
              disabled={!ai.input.trim() || ai.processing}
              className={cn(
                "relative h-10 px-4",
                variant === "magical" ? "bg-gradient-to-r from-violet-500 to-indigo-500 hover:from-violet-600 hover:to-indigo-600" : ""
              )}
            >
              {ai.processing ? (
                <Loader2Icon className="h-4 w-4 animate-spin" />
              ) : (
                <>
                  <SparklesIcon className="h-4 w-4 mr-1" />
                  <span>Xử lý bằng AI</span>
                </>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <AiResultSheet
        fund={fund}
        response={ai.response}
        prompt={ai.currentPrompt}
        open={ai.openTransactionSheet}
        onOpenChange={ai.handleSheetOpenChange}
      />
    </>
  );
}
