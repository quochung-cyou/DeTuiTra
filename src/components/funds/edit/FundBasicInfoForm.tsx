import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { CheckIcon } from "lucide-react";

// Same icons as in CreateFundForm
const icons = ["💰", "🍽️", "🏠", "🏖️", "🎮", "🎬", "🚗", "🎁", "🏋️", "📚", "🛒", "👕"];

interface FundBasicInfoFormProps {
  name: string;
  onNameChange: (v: string) => void;
  description: string;
  onDescriptionChange: (v: string) => void;
  budget: string;
  onBudgetChange: (v: string) => void;
  selectedIcon: string;
  onIconChange: (v: string) => void;
}

export function FundBasicInfoForm({
  name, onNameChange, description, onDescriptionChange,
  budget, onBudgetChange, selectedIcon, onIconChange,
}: FundBasicInfoFormProps) {
  return (
    <div className="grid gap-4">
      <div className="space-y-1">
        <Label htmlFor="name">Tên quỹ</Label>
        <Input
          id="name"
          placeholder="Nhập tên quỹ"
          value={name}
          onChange={(e) => onNameChange(e.target.value)}
          required
        />
      </div>

      <div className="space-y-1">
        <Label htmlFor="description">Mô tả</Label>
        <Textarea
          id="description"
          placeholder="Nhập mô tả về quỹ này"
          value={description}
          onChange={(e) => onDescriptionChange(e.target.value)}
        />
      </div>

      <div className="space-y-1">
        <Label htmlFor="budget">Ngân sách mỗi tháng (tuỳ chọn)</Label>
        <Input
          id="budget"
          inputMode="numeric"
          placeholder="VD: 5.000.000"
          value={budget ? Number(budget.replace(/\D/g, "")).toLocaleString("vi-VN") : ""}
          onChange={(e) => onBudgetChange(e.target.value.replace(/\D/g, ""))}
        />
        <p className="px-1 text-xs text-muted-foreground">Quỹ sẽ cảnh báo khi chi tiêu trong tháng gần chạm mức này.</p>
      </div>

      <div className="space-y-1">
        <Label>Biểu tượng</Label>
        <div className="grid grid-cols-4 sm:grid-cols-6 gap-2">
          {icons.map((icon) => (
            <Button
              key={icon}
              type="button"
              variant={selectedIcon === icon ? "default" : "outline"}
              className="h-10 w-10 sm:h-12 sm:w-12 text-xl sm:text-2xl relative p-0"
              onClick={() => onIconChange(icon)}
            >
              <span className="flex items-center justify-center">{icon}</span>
              {selectedIcon === icon && (
                <div className="absolute -top-1 -right-1 bg-blue-500 rounded-full p-0.5">
                  <CheckIcon className="h-2 w-2 sm:h-3 sm:w-3 text-white" />
                </div>
              )}
            </Button>
          ))}
        </div>
      </div>
    </div>
  );
}
