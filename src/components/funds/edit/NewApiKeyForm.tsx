import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { PlusIcon } from "lucide-react";
import { AIApiKey } from "@/types";

const providers = [
  { value: "google", label: "Google" },
  { value: "groq", label: "Groq" },
  { value: "openai", label: "OpenAI" },
] as const;

interface NewApiKeyFormProps {
  value: Partial<AIApiKey>;
  onChange: (v: Partial<AIApiKey>) => void;
  onAdd: () => void;
}

export function NewApiKeyForm({ value, onChange, onAdd }: NewApiKeyFormProps) {
  return (
    <div className="space-y-4 mb-6 p-4 border rounded-lg">
      <div className="flex items-center justify-between">
        <h4 className="text-sm font-medium">Thêm API Key mới</h4>
      </div>

      <div className="grid grid-cols-1 gap-3">
        <div className="space-y-1">
          <Label htmlFor="api-provider">Nhà cung cấp</Label>
          <div className="flex gap-2">
            {providers.map((p) => (
              <Button
                key={p.value}
                type="button"
                variant={value.provider === p.value ? "default" : "outline"}
                size="sm"
                className="flex-1"
                onClick={() => onChange({ ...value, provider: p.value })}
              >
                {p.label}
              </Button>
            ))}
          </div>
        </div>

        <div className="space-y-1">
          <Label htmlFor="api-label">Nhãn</Label>
          <Input
            id="api-label"
            placeholder="Nhãn cho API key (ví dụ: Key chung)"
            value={value.label || ""}
            onChange={(e) => onChange({ ...value, label: e.target.value })}
          />
        </div>

        <div className="space-y-1">
          <Label htmlFor="api-key">API Key</Label>
          <Input
            id="api-key"
            placeholder={`Nhập API key của ${value.provider === "google" ? "Google Gemini" : value.provider === "groq" ? "Groq" : "OpenAI"}`}
            value={value.key || ""}
            onChange={(e) => onChange({ ...value, key: e.target.value })}
            type="password"
          />
        </div>

        <div className="flex items-center space-x-2 pt-2">
          <Switch
            id="api-active"
            checked={value.isActive}
            onCheckedChange={(checked) => onChange({ ...value, isActive: checked })}
          />
          <Label htmlFor="api-active">Đang hoạt động</Label>
        </div>

        <Button
          type="button"
          variant="default"
          onClick={onAdd}
          className="mt-2 w-full"
          disabled={!value.label || !value.key}
        >
          <PlusIcon className="h-4 w-4 mr-2" />
          Thêm API Key
        </Button>
      </div>
    </div>
  );
}
