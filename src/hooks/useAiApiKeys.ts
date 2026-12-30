import { useState } from "react";
import { toast } from "sonner";
import { v4 as uuidv4 } from "uuid";
import { AIApiKey } from "@/types";

const emptyKey = (): Partial<AIApiKey> => ({
  provider: "google",
  label: "",
  key: "",
  isActive: true,
});

/** State and actions for the list of AI API keys being edited on a fund. */
export function useAiApiKeys(initial: AIApiKey[] | undefined) {
  const [apiKeys, setApiKeys] = useState<AIApiKey[]>(initial || []);
  const [newApiKey, setNewApiKey] = useState<Partial<AIApiKey>>(emptyKey());
  const [showKeys, setShowKeys] = useState<Record<string, boolean>>({});

  const toggleKeyVisibility = (id: string) => {
    setShowKeys((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const addApiKey = () => {
    if (!newApiKey.label || !newApiKey.key) {
      toast.error("Vui lòng nhập nhãn và key");
      return;
    }

    const created: AIApiKey = {
      id: uuidv4(),
      provider: newApiKey.provider as "google" | "openai" | "groq",
      label: newApiKey.label,
      key: newApiKey.key,
      isActive: newApiKey.isActive || true,
      createdAt: Date.now(),
    };

    setApiKeys((prev) => [...prev, created]);
    setNewApiKey(emptyKey());
    toast.success("Đã thêm API key");
  };

  const removeApiKey = (id: string) => {
    setApiKeys((prev) => prev.filter((key) => key.id !== id));
    toast.success("Đã xóa API key");
  };

  const toggleApiKeyActive = (id: string) => {
    setApiKeys((prev) =>
      prev.map((key) => (key.id === id ? { ...key, isActive: !key.isActive } : key)),
    );
  };

  return {
    apiKeys,
    setApiKeys,
    newApiKey,
    setNewApiKey,
    showKeys,
    toggleKeyVisibility,
    addApiKey,
    removeApiKey,
    toggleApiKeyActive,
  };
}

export type AiApiKeysState = ReturnType<typeof useAiApiKeys>;
