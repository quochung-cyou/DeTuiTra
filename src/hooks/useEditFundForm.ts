import { useState } from "react";
import { toast } from "sonner";
import { useApp } from "@/context/AppContext";
import { Fund } from "@/types";
import { useAiApiKeys } from "@/hooks/useAiApiKeys";

/** Form state, reset-on-open and save logic for the edit-fund sheet. */
export function useEditFundForm(fund: Fund) {
  const [name, setName] = useState(fund.name);
  const [description, setDescription] = useState(fund.description || "");
  const [selectedIcon, setSelectedIcon] = useState(fund.icon);
  const [budget, setBudget] = useState(fund.budget ? String(fund.budget) : "");
  const [isOpen, setIsOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [activeTab, setActiveTab] = useState("general");
  const keys = useAiApiKeys(fund.aiApiKeys);
  const { setSelectedFund, updateFund } = useApp();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);

    try {
      const changes = {
        name,
        description,
        icon: selectedIcon,
        budget: Number(budget.replace(/\D/g, "")) || 0,
        aiApiKeys: keys.apiKeys,
      };
      await updateFund(fund.id, changes);
      setSelectedFund({ ...fund, ...changes });
      setIsOpen(false);
      toast.success("Cập nhật quỹ thành công!");
    } catch (error) {
      console.error("Error updating fund:", error);
      toast.error("Không thể cập nhật quỹ. Vui lòng thử lại.");
    } finally {
      setIsLoading(false);
    }
  };

  // Reset form values when the sheet opens
  const handleOpenChange = (open: boolean) => {
    setIsOpen(open);
    if (open) {
      setName(fund.name);
      setDescription(fund.description || "");
      setSelectedIcon(fund.icon);
      keys.setApiKeys(fund.aiApiKeys || []);
      setActiveTab("general");
    }
  };

  return {
    name, setName,
    description, setDescription,
    selectedIcon, setSelectedIcon,
    budget, setBudget,
    isOpen, isLoading,
    activeTab, setActiveTab,
    keys,
    handleSubmit,
    handleOpenChange,
  };
}
