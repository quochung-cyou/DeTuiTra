import { Fund, AIApiKey, AIUsageStats } from "@/types";
import { doc, getDoc, updateDoc, Timestamp } from 'firebase/firestore';
import { db } from '@/firebase/config';

/**
 * Get active API key for a fund
 * @param fund Fund data containing potential API keys
 * @param preferredProvider Optional preferred provider
 * @returns Active API key or null if none found
 */
export const getActiveApiKey = async (
  fund: Fund,
  preferredProvider: 'google' | 'openai' | 'groq' = 'google'
): Promise<AIApiKey | null> => {
  try {
    // First check for API keys in the fund data
    if (fund.aiApiKeys && fund.aiApiKeys.length > 0) {
      // Try to find an active key with the preferred provider
      const preferredKey = fund.aiApiKeys.find(
        key => key.isActive && key.provider === preferredProvider
      );

      if (preferredKey) {
        return preferredKey;
      }

      // If no preferred provider key found, return any active key
      const anyActiveKey = fund.aiApiKeys.find(key => key.isActive);
      if (anyActiveKey) {
        return anyActiveKey;
      }
    }

    // If we couldn't find an appropriate key in the fund, 
    // fetch the latest fund data to ensure we have the most up-to-date keys
    if (fund.id) {
      const fundRef = doc(db, 'funds', fund.id);
      const fundDoc = await getDoc(fundRef);

      if (fundDoc.exists()) {
        const latestFund = fundDoc.data() as Fund;
        if (latestFund.aiApiKeys && latestFund.aiApiKeys.length > 0) {
          // Try again with the latest data
          const freshPreferredKey = latestFund.aiApiKeys.find(
            key => key.isActive && key.provider === preferredProvider
          );

          if (freshPreferredKey) {
            return freshPreferredKey;
          }

          const freshAnyKey = latestFund.aiApiKeys.find(key => key.isActive);
          if (freshAnyKey) {
            return freshAnyKey;
          }
        }
      }
    }

    // If still no keys found, return null
    return null;
  } catch (error) {
    console.error('Error getting active API key:', error);
    return null;
  }
};


export const updateAIUsageStats = async (fundId: string, increment: number = 1): Promise<void> => {
  if (!fundId) return;

  try {
    const fundRef = doc(db, 'funds', fundId);
    const fundDoc = await getDoc(fundRef);

    if (!fundDoc.exists()) {
      console.error('Fund not found for updating AI usage stats');
      return;
    }

    const fund = fundDoc.data() as Fund;
    const now = new Date();
    const today = now.toISOString().split('T')[0]; // YYYY-MM-DD format

    const usageStats: AIUsageStats = fund.aiUsageStats || {
      lastUpdated: Date.now(),
      todayCalls: 0,
      todayDate: today,
      totalCalls: 0,
      history: []
    };

    // Reset today's count if it's a new day
    if (usageStats.todayDate !== today) {
      // Add yesterday's stats to history if we have data
      if (usageStats.todayCalls > 0) {
        usageStats.history.push({
          date: usageStats.todayDate,
          calls: usageStats.todayCalls
        });
      }

      // Only keep the last 30 days in history
      if (usageStats.history.length > 30) {
        usageStats.history = usageStats.history.slice(-30);
      }

      usageStats.todayDate = today;
      usageStats.todayCalls = 0;
    }

    // Update counters
    usageStats.todayCalls += increment;
    usageStats.totalCalls += increment;
    usageStats.lastUpdated = Date.now();

    // Update the fund document
    await updateDoc(fundRef, {
      aiUsageStats: usageStats,
      updatedAt: Timestamp.now()
    });
  } catch (error) {
    console.error('Error updating AI usage stats:', error);
  }
};

/**
 * Get an API key for a specific provider (improved version with fallback logic and error handling)
 * @param fund Fund containing the API keys
 * @param provider Provider name (google, groq, openai)
 * @returns API key string or null if not available
 */
export const getApiKeyForProvider = async (
  fund: Fund,
  provider: 'google' | 'openai' | 'groq'
): Promise<string | null> => {
  try {
    // Try to get an active API key for the requested provider
    const apiKey = await getActiveApiKey(fund, provider);

    if (apiKey) {
      return apiKey.key;
    }

    return null;
  } catch (error) {
    console.error(`Error getting ${provider} API key:`, error);
    return null;
  }
};
