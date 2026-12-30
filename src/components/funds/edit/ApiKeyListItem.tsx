import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Trash2Icon, EyeIcon, EyeOffIcon } from "lucide-react";
import { AIApiKey } from "@/types";

const formatDate = (timestamp: number) =>
  new Date(timestamp).toLocaleDateString("vi-VN", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  });

interface ApiKeyListItemProps {
  apiKey: AIApiKey;
  visible: boolean;
  onToggleVisible: () => void;
  onToggleActive: () => void;
  onRemove: () => void;
}

export function ApiKeyListItem({ apiKey: key, visible, onToggleVisible, onToggleActive, onRemove }: ApiKeyListItemProps) {
  return (
    <div className="p-3 border rounded-lg">
      <div className="flex items-center justify-between mb-2">
        <div className="flex items-center">
          <span className={`inline-block w-2 h-2 rounded-full mr-2 ${key.isActive ? 'bg-green-500' : 'bg-red-500'}`}></span>
          <span className="font-medium">{key.label}</span>
        </div>
        <Badge variant="outline">{key.provider}</Badge>
      </div>

      <div className="flex justify-between items-center mb-2">
        <div className="flex-1 mr-2">
          <Input
            value={key.key}
            readOnly
            type={visible ? "text" : "password"}
            className="text-xs bg-muted/30"
          />
        </div>
        <Button variant="ghost" size="icon" onClick={onToggleVisible}>
          {visible ? <EyeOffIcon className="h-4 w-4" /> : <EyeIcon className="h-4 w-4" />}
        </Button>
      </div>

      <div className="flex justify-between items-center text-xs text-muted-foreground">
        <span>Thêm ngày: {formatDate(key.createdAt)}</span>
        <div className="flex gap-2">
          <div className="flex items-center">
            <Switch
              id={`api-active-${key.id}`}
              checked={key.isActive}
              onCheckedChange={onToggleActive}
              className="scale-75 data-[state=checked]:bg-primary"
            />
            <Label htmlFor={`api-active-${key.id}`} className="ml-2">
              {key.isActive ? "Bật" : "Tắt"}
            </Label>
          </div>
          <Button
            variant="ghost"
            size="icon"
            onClick={onRemove}
            className="h-8 w-8 text-destructive hover:text-destructive/90"
          >
            <Trash2Icon className="h-4 w-4" />
          </Button>
        </div>
      </div>
    </div>
  );
}
