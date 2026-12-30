import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { Fund } from "@/types";
import { AIModel } from "@/services/aiService";
import { AiModelPicker } from "./AiModelPicker";
import { AiUsageStats } from "./AiUsageStats";

const SUGGESTED_PROMPTS = [
  "Hôm nay ăn sáng mỗi người 15k",
  "Hung trả tiền taxi 200k, Thiện trả 120k",
  "Tiền ăn tổng 600k, chia đều"
];

interface AiInputPanelProps {
  fund: Fund;
  input: string;
  onInputChange: (value: string) => void;
  processing: boolean;
  models: AIModel[];
  providers: ('google' | 'openai' | 'groq')[];
  selectedModelId: string;
  isLoadingModels: boolean;
  onSelectModel: (id: string) => void;
}

export function AiInputPanel({
  fund,
  input,
  onInputChange,
  processing,
  models,
  providers,
  selectedModelId,
  isLoadingModels,
  onSelectModel,
}: AiInputPanelProps) {
  return (
    <div className="py-4 overflow-y-auto flex-grow pr-1 mobile-scrollbar">
      <div className="mb-4">
        <Textarea
          value={input}
          onChange={(e) => onInputChange(e.target.value)}
          placeholder="Ví dụ: Hùng trả tiền taxi 200k, chia đều cho mọi người"
          className="w-full min-h-[80px]"
          disabled={processing}
        />
      </div>

      <AiModelPicker
        models={models}
        providers={providers}
        selectedModelId={selectedModelId}
        isLoading={isLoadingModels}
        processing={processing}
        onSelect={onSelectModel}
      />

      <AiUsageStats fund={fund} />

      <div className="mb-4">
        <div className="text-xs text-muted-foreground mb-2">Gợi ý:</div>
        <div className="flex flex-wrap gap-2">
          {SUGGESTED_PROMPTS.map((prompt, index) => (
            <Badge
              key={index}
              variant="outline"
              className="cursor-pointer hover:bg-accent py-1.5 px-3 text-sm"
              onClick={() => onInputChange(prompt)}
            >
              {prompt}
            </Badge>
          ))}
        </div>
      </div>

      <div className="bg-muted p-3 rounded-lg text-sm">
        <p>
          <strong>Trợ lý AI</strong> có thể giúp bạn tạo giao dịch nhanh chóng chỉ bằng cách mô tả:
        </p>
        <ul className="list-disc pl-5 mt-2 space-y-1 text-xs">
          <li>Chi tiết về người trả tiền</li>
          <li>Số tiền của giao dịch</li>
          <li>Cách chia tiền giữa các thành viên</li>
        </ul>
      </div>
    </div>
  );
}
