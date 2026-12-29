import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { BackButton, FundIcon } from "@/components/app";
import { useApp } from "@/context/AppContext";
import { cn } from "@/lib/utils";

const icons = ["💰", "🍽️", "🏠", "🏖️", "🎮", "🎬", "🚗", "🎁", "🏋️", "📚", "🛒", "👕", "☕", "🍻", "✈️", "🎂"];

export function CreateFundForm() {
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [selectedIcon, setSelectedIcon] = useState("💰");
  const [busy, setBusy] = useState(false);
  const { createFund, currentUser } = useApp();
  const navigate = useNavigate();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser || !name.trim()) return;
    setBusy(true);
    const fund = await createFund({ name: name.trim(), description: description.trim(), icon: selectedIcon, members: [currentUser.id] });
    setBusy(false);
    // Land inside the new fund so the next step (invite people / add a first expense) is right there
    navigate(fund ? `/funds/${fund.id}` : "/dashboard");
  };

  return (
    <form onSubmit={handleSubmit} className="mx-auto max-w-lg animate-in fade-in-0 duration-200">
      <div className="mb-6 flex items-center gap-3">
        <BackButton to="/dashboard" />
        <h1 className="flex-1 pr-11 text-center text-lg font-semibold">Quỹ mới</h1>
      </div>

      <div className="mb-6 flex flex-col items-center">
        <FundIcon id={selectedIcon} icon={selectedIcon} className="h-24 w-24 rounded-[32px] text-5xl" />
        <p className="mt-3 max-w-full truncate text-xl font-semibold">{name.trim() || "Tên quỹ"}</p>
      </div>

      <div className="space-y-3">
        <Input id="name" aria-label="Tên quỹ" placeholder="Tên quỹ (vd: Chuyến Đà Lạt)" value={name} onChange={(e) => setName(e.target.value)} required autoFocus />
        <Textarea id="description" aria-label="Mô tả" placeholder="Mô tả ngắn (không bắt buộc)" rows={2} value={description} onChange={(e) => setDescription(e.target.value)} />
      </div>

      <p className="mb-2 mt-6 text-sm font-medium">Biểu tượng</p>
      <div className="grid grid-cols-8 gap-1.5 sm:gap-2">
        {icons.map((icon) => (
          <button
            key={icon}
            type="button"
            aria-label={icon}
            aria-pressed={selectedIcon === icon}
            onClick={() => setSelectedIcon(icon)}
            className={cn("press grid aspect-square place-items-center rounded-2xl text-xl sm:text-2xl", selectedIcon === icon ? "bg-foreground/10 ring-2 ring-foreground" : "bg-card shadow-soft")}
          >
            {icon}
          </button>
        ))}
      </div>

      <Button type="submit" size="lg" className="mt-8 w-full" disabled={!name.trim() || busy}>
        {busy ? <Loader2 className="animate-spin" /> : "Tạo quỹ"}
      </Button>
    </form>
  );
}
