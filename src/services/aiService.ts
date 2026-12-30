
import { Fund, User } from "@/types";
import { doc, getDoc } from 'firebase/firestore';
import { db } from '@/firebase/config';
import { generateTransactionParserPrompt } from '@/prompts/transactionParser';
import { callGemini, discoverGeminiModels } from './geminiModels';
import { readReply, parseJsonContent, checkReply } from './aiReply';
import { getActiveApiKey, getApiKeyForProvider, updateAIUsageStats } from './aiKeys';

export { getActiveApiKey, getApiKeyForProvider, updateAIUsageStats };

export interface LLMTransactionResponse {
  desc: string;
  totalAmount: number;
  payer: string;
  users: Record<string, string>; // username: amount (positive for receiving, negative for paying)
  reasoning?: string; // Vietnamese reasoning explaining the transaction split logic
}

export interface AIModel {
  id: string;
  name: string;
  provider: 'google' | 'openai' | 'groq';
  apiEndpoint: string;
  maxTokens: number;
  isAvailable: boolean;
  description: string;
}

export const AI_MODELS: AIModel[] = [
  {
    id: 'gemini-2.5-flash',
    name: 'Gemini 2.5 Flash',
    provider: 'google',
    apiEndpoint: 'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent',
    maxTokens: 8192,
    isAvailable: true,
    description: 'Thế hệ mới, nhanh và biết suy luận'
  },
  {
    id: 'llama-3.3-70b',
    name: 'Llama 3.3 70B',
    provider: 'groq',
    apiEndpoint: 'https://api.groq.com/openai/v1/chat/completions',
    maxTokens: 4096,
    isAvailable: true,
    description: 'Mô hình mã nguồn mở chất lượng cao'
  }
];

/** Gemini models found for the current key (newest first); the static list above is only the offline fallback. */
let discoveredGoogle: AIModel[] = [];
export const googlePool = (): AIModel[] => (discoveredGoogle.length ? discoveredGoogle : AI_MODELS.filter((m) => m.provider === 'google'));
const findModel = (id: string): AIModel => [...googlePool(), ...AI_MODELS].find((m) => m.id === id) || googlePool()[0] || AI_MODELS[0];

/**
 * Get available models based on existing API keys
 * @param fund Fund containing the API keys
 * @returns Object with model availability information
 */
export const getAvailableModels = async (
  fund: Fund
): Promise<{ availableModels: AIModel[], availableProviders: ('google' | 'openai' | 'groq')[] }> => {
  try {
    // Check which providers have active API keys
    const activeProviders: ('google' | 'openai' | 'groq')[] = [];

    // Try to get fund with latest data including API keys
    let fundWithKeys = fund;
    if (fund.id) {
      const fundRef = doc(db, 'funds', fund.id);
      const fundDoc = await getDoc(fundRef);
      if (fundDoc.exists()) {
        fundWithKeys = { ...fundDoc.data(), id: fundDoc.id } as Fund;
      }
    }

    // Only check providers that have models defined
    const modelProviders = [...new Set(AI_MODELS.map(model => model.provider))];

    // Check each provider
    for (const provider of modelProviders as ('google' | 'openai' | 'groq')[]) {
      // Look for an active API key for this provider
      if (fundWithKeys.aiApiKeys && fundWithKeys.aiApiKeys.length > 0) {
        const hasActiveKey = fundWithKeys.aiApiKeys.some(
          key => key.isActive && key.provider === provider
        );

        if (hasActiveKey) {
          activeProviders.push(provider);
        }
      }
    }

    // Google: ask the key which Gemini models exist right now (cached), instead of a hard-coded 2.5
    const googleKey = fundWithKeys.aiApiKeys?.find(k => k.isActive && k.provider === 'google');
    if (googleKey) {
      discoveredGoogle = await discoverGeminiModels(googleKey.key, AI_MODELS.filter(m => m.provider === 'google'));
    }

    // Filter available models to only those with active API keys
    const availableModels = [...googlePool(), ...AI_MODELS.filter(m => m.provider !== 'google')].filter(model =>
      activeProviders.includes(model.provider as 'google' | 'openai' | 'groq')
    );

    // If no models available, return all models but mark them as unavailable
    if (availableModels.length === 0) {
      return {
        availableModels: AI_MODELS.map(model => ({ ...model, isAvailable: false })),
        availableProviders: []
      };
    }

    return { availableModels, availableProviders: activeProviders };
  } catch (error) {
    console.error('Error getting available models:', error);
    // In case of error, return all models but mark them as unavailable
    return {
      availableModels: AI_MODELS.map(model => ({ ...model, isAvailable: false })),
      availableProviders: []
    };
  }
};

const vietnamNow = () =>
  new Intl.DateTimeFormat('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hour12: false }).format(new Date());

const nice = (e: unknown) => (e instanceof Error ? e.message : 'lỗi không xác định');

/** One request to the chosen provider (Gemini falls through the ranked pool on rate limits). */
async function requestModel(model: AIModel, key: string, system: string, message: string): Promise<{ response: Response; model: AIModel }> {
  if (model.provider === 'google') return callGemini(key, model, googlePool(), system, message);
  if (model.provider === 'groq') {
    const response = await fetch(model.apiEndpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${key}` },
      body: JSON.stringify({
        model: model.id,
        messages: [{ role: 'system', content: system }, { role: 'user', content: message }],
        response_format: { type: 'json_object' }, temperature: 0.2, max_tokens: model.maxTokens,
      }),
    });
    return { response, model };
  }
  throw new Error(`Nhà cung cấp AI chưa được hỗ trợ: ${model.provider}`);
}

export const parseTransactionWithLLM = async (
  message: string,
  fund: Fund,
  members: User[],
  currentUserId?: string,
  modelId: string = '' // empty = the best discovered Gemini model
): Promise<LLMTransactionResponse> => {
  try {
    const chosen = findModel(modelId);
    const apiKey = await getApiKeyForProvider(fund, chosen.provider);
    if (!apiKey) throw new Error(`Chưa có API key cho ${chosen.provider}. Hãy thêm API key trong phần cài đặt quỹ.`);

    const system = generateTransactionParserPrompt(fund, members, members.find(m => m.id === currentUserId), vietnamNow());
    const { response, model } = await requestModel(chosen, apiKey, system, message);
    if (!response.ok) throw new Error(`${model.provider} API error (${response.status}): ${await response.text()}`);

    const reply = await readReply(model.provider, response);
    if (fund.id) updateAIUsageStats(fund.id).catch(error => console.error('Failed to update AI usage stats:', error));
    return checkReply(parseJsonContent(reply));
  } catch (error) {
    console.error('Error calling LLM API:', error);
    throw new Error(`AI không xử lý được yêu cầu: ${nice(error)}. Hãy thử lại với mô tả cụ thể hơn.`);
  }
};
