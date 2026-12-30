import { useState, useEffect } from "react";
import { toast } from "sonner";
import { Fund, Split } from "@/types";
import { useApp } from "@/context/AppContext";
import { parseTransactionWithLLM, LLMTransactionResponse, AIModel, getAvailableModels } from "@/services/aiService";
import { saveAIPrompt } from "@/services/aiPromptStorage";

type Provider = 'google' | 'openai' | 'groq';
type MemberUser = { id: string; displayName: string; email: string; photoURL: string };

/** Validates the AI answer against the fund and normalises splits for every member. */
function processAIResult(
  result: LLMTransactionResponse,
  fund: Fund,
  memberUsers: MemberUser[]
): LLMTransactionResponse | null {
  if (!result) return null;

  try {
    const payerUser = memberUsers.find(user => user.id === result.payer);
    if (!payerUser) {
      toast.error('Không tìm thấy người trả tiền trong quỹ');
      return null;
    }

    const processedSplits: Split[] = fund.members.map(memberId => {
      const amountStr = result.users[memberId];
      const amount = amountStr ? parseInt(amountStr) : 0;
      return { userId: memberId, amount };
    });

    return {
      ...result,
      payer: payerUser.id,
      desc: result.desc || 'Giao dịch mới',
      users: Object.fromEntries(
        processedSplits.map(split => [split.userId, split.amount.toString()])
      )
    };
  } catch (error) {
    console.error('Error processing AI result:', error);
    toast.error('Không thể chuẩn bị dữ liệu giao dịch');
    return null;
  }
}

/** Loads the models available for the fund's API keys and keeps the selection. */
function useAiModels(fund: Fund) {
  const [availableModels, setAvailableModels] = useState<AIModel[]>([]);
  const [availableProviders, setAvailableProviders] = useState<Provider[]>([]);
  const [selectedModelId, setSelectedModelId] = useState<string>("");
  const [isLoadingModels, setIsLoadingModels] = useState(false);

  useEffect(() => {
    const loadAvailableModels = async () => {
      try {
        setIsLoadingModels(true);
        const { availableModels: models, availableProviders: providers } = await getAvailableModels(fund);
        setAvailableModels(models);
        setAvailableProviders(providers);

        const storedModelId = localStorage.getItem(`ai-model-preference-${fund.id}`);

        if (storedModelId && models.some(m => m.id === storedModelId && m.isAvailable)) {
          setSelectedModelId(storedModelId);
        } else if (models.length > 0) {
          const defaultModel = models.find(m => m.provider === 'google') || models[0];
          setSelectedModelId(defaultModel.id);
        } else {
          // no key yet: leave empty, the UI asks for an API key
          setSelectedModelId('');
        }
      } catch (error) {
        console.error('Error loading available models:', error);
      } finally {
        setIsLoadingModels(false);
      }
    };

    loadAvailableModels();
  }, [fund]);

  return { availableModels, availableProviders, selectedModelId, setSelectedModelId, isLoadingModels };
}

export function useAiTransaction(fund: Fund) {
  const [isOpen, setIsOpen] = useState(false);
  const [input, setInput] = useState("");
  const [processing, setProcessing] = useState(false);
  const [response, setResponse] = useState<LLMTransactionResponse | null>(null);
  const [openTransactionSheet, setOpenTransactionSheet] = useState(false);
  const [currentPrompt, setCurrentPrompt] = useState("");
  const models = useAiModels(fund);
  const { availableProviders, selectedModelId } = models;

  const { getUserById, currentUser } = useApp();

  const memberUsers: MemberUser[] = fund.members.map(id => {
    const user = getUserById(id);
    return user || { id, displayName: 'Unknown', email: '', photoURL: '' };
  });

  const processMessage = async () => {
    if (!input.trim() || processing) return;

    if (availableProviders.length === 0) {
      toast.error('Không thể sử dụng trợ lý AI', {
        description: 'Vui lòng thêm API key trong cài đặt quỹ'
      });
      return;
    }

    setResponse(null);
    setOpenTransactionSheet(false);

    const currentInput = input.trim();
    setCurrentPrompt(currentInput);
    setProcessing(true);

    try {
      const result = await parseTransactionWithLLM(
        currentInput,
        fund,
        memberUsers,
        currentUser?.id,
        selectedModelId
      );

      saveAIPrompt(currentInput, fund, result.desc);

      if (fund.id) {
        localStorage.setItem(`ai-model-preference-${fund.id}`, selectedModelId);
      }

      const processedResult = processAIResult(result, fund, memberUsers);
      if (!processedResult) return;

      setIsOpen(false);
      setInput("");
      // The effect below opens the transaction sheet once the response is set
      setResponse(processedResult);
    } catch (error) {
      console.error('Error processing message:', error);
      const errorMessage = error instanceof Error ? error.message : 'Không thể xử lý yêu cầu';
      toast.error(errorMessage, {
        duration: 5000,
        description: 'Vui lòng thử lại với mô tả chi tiết hơn'
      });
    } finally {
      setProcessing(false);
    }
  };

  // Clean up state when component unmounts
  useEffect(() => {
    return () => {
      setOpenTransactionSheet(false);
      setResponse(null);
      setInput("");
    };
  }, []);

  // Synchronise response state with the transaction sheet's open state
  useEffect(() => {
    if (response && !openTransactionSheet && !processing) {
      setOpenTransactionSheet(true);
    }
    // No response but sheet open: close it (prevents ghost reopening)
    if (!response && openTransactionSheet && !processing) {
      setOpenTransactionSheet(false);
    }
  }, [response, openTransactionSheet, processing]);

  // Clear the input when the dialog closes (unless processing)
  useEffect(() => {
    if (!isOpen && !processing) {
      setInput("");
    }
  }, [isOpen, processing]);

  const handleSheetOpenChange = (open: boolean) => {
    setOpenTransactionSheet(open);
    if (!open) {
      // Clear response/prompt so the sheet cannot reopen
      setResponse(null);
      setCurrentPrompt("");
    }
  };

  return {
    ...models,
    isOpen,
    setIsOpen,
    input,
    setInput,
    processing,
    response,
    currentPrompt,
    openTransactionSheet,
    processMessage,
    handleSheetOpenChange,
  };
}
