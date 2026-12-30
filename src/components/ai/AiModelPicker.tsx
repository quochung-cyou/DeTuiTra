import { Loader2Icon } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { AIModel } from "@/services/aiService";

interface AiModelPickerProps {
  models: AIModel[];
  providers: ('google' | 'openai' | 'groq')[];
  selectedModelId: string;
  isLoading: boolean;
  processing: boolean;
  onSelect: (id: string) => void;
}

export function AiModelPicker({
  models,
  providers,
  selectedModelId,
  isLoading,
  processing,
  onSelect,
}: AiModelPickerProps) {
  return (
    <div className="mb-4">
      <div className="flex justify-between items-center mb-2">
        <div className="text-xs text-muted-foreground">Mô hình AI:</div>
        {providers.length === 0 && (
          <Badge variant="destructive" className="text-xs">Cần thêm API key</Badge>
        )}
      </div>
      {isLoading ? (
        <div className="flex items-center justify-center p-4 border rounded-md bg-muted/30">
          <Loader2Icon className="h-4 w-4 mr-2 animate-spin" />
          <span className="text-xs">Đang tải mô hình...</span>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          {models.map((model) => {
            const isAvailable = providers.includes(model.provider as 'google' | 'openai' | 'groq');
            return (
              <button
                key={model.id}
                onClick={() => onSelect(model.id)}
                className={`text-xs px-3 py-3 rounded-md transition-colors border
                  ${selectedModelId === model.id ? 'bg-primary/10 border-primary/30 text-primary' : ''}
                  ${!isAvailable ? 'opacity-50 cursor-not-allowed bg-muted/10' : 'bg-muted/30 border-border hover:bg-muted'}`}
                disabled={!isAvailable || processing}
              >
                <div className="font-medium">{model.name}</div>
                <div className="text-muted-foreground text-xs truncate">{model.description}</div>
                {!isAvailable && (
                  <div className="text-destructive text-xs mt-1">
                    Cần API key {model.provider}
                  </div>
                )}
              </button>
            );
          })}
        </div>
      )}

      {providers.length === 0 && (
        <div className="mt-2 text-xs text-destructive">
          Vui lòng thêm API key trong cài đặt quỹ để sử dụng trợ lý AI
        </div>
      )}
    </div>
  );
}
