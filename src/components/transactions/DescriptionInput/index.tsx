import { useRef } from "react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { CalendarIcon, UtensilsIcon, WalletIcon, MapPinIcon } from "lucide-react";

interface DescriptionInputProps {
  description: string;
  setDescription: (value: string) => void;
  validateForm: (options: { showErrors: boolean }) => boolean;
  /** why the description was rejected (shown under the field once the user tried to save) */
  error?: string;
}

export function DescriptionInput({
  description,
  setDescription,
  validateForm,
  error
}: DescriptionInputProps) {
  const descriptionInputRef = useRef<HTMLInputElement>(null);

  const handleDescriptionChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setDescription(e.target.value);
    // Validate after a short delay to avoid excessive validation during typing
    setTimeout(() => {
      validateForm({ showErrors: false });
    }, 500);
  };

  const handleQuickFilterSelect = (preset: string) => {
    setDescription(preset);
    descriptionInputRef.current?.focus();
  };
  
  // Get current date in DD/MM format
  const getCurrentDate = () => {
    const now = new Date();
    const day = String(now.getDate()).padStart(2, '0');
    const month = String(now.getMonth() + 1).padStart(2, '0');
    return `${day}/${month}`;
  };
  
  // Create date-based descriptions
  const currentDate = getCurrentDate();

  const presets = [
    { icon: WalletIcon, text: `Chia tiền ngày ${currentDate}` },
    { icon: UtensilsIcon, text: `Tiền ăn ngày ${currentDate}` },
    { icon: MapPinIcon, text: `Đi chơi ngày ${currentDate}` },
    { icon: CalendarIcon, text: `Tiền cà phê ngày ${currentDate}` },
  ];

  return (
    <div data-field="description" className="rounded-[28px] bg-card p-4 shadow-soft">
      <Label htmlFor="description" className="mb-2 flex items-center justify-between text-sm font-medium text-foreground">
        <span>Mô tả <span className="text-destructive">*</span></span>
        <span className="text-xs font-normal text-muted-foreground">Bắt buộc, ít nhất 3 ký tự</span>
      </Label>
      <Input
        id="description"
        placeholder="VD: Ăn tối nhà hàng, tiền xăng..."
        value={description}
        onChange={handleDescriptionChange}
        ref={descriptionInputRef}
        aria-invalid={!!error}
        className={error ? "h-12 border-destructive focus-visible:ring-destructive/40" : "h-12"}
      />
      {error && <p role="alert" className="mt-1.5 text-sm font-medium text-destructive">{error}</p>}
      <div className="no-scrollbar -mx-1 mt-2 flex gap-2 overflow-x-auto px-1 pb-1">
        {presets.map(({ icon: Icon, text }) => (
          <button
            key={text}
            type="button"
            onClick={() => handleQuickFilterSelect(text)}
            className="press inline-flex shrink-0 items-center gap-1.5 rounded-full bg-card px-3 py-1.5 text-xs font-medium text-foreground/80 shadow-soft outline-none focus-visible:ring-2 focus-visible:ring-ring/40"
          >
            <Icon className="h-3 w-3" />
            {text}
          </button>
        ))}
      </div>
    </div>
  );
}
