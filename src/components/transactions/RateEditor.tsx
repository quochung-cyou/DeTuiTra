import { useState } from "react";
import { Loader2, Pencil } from "lucide-react";
import { Input } from "@/components/ui/input";
import { formatNumberWithSeparators } from "@/lib/utils";
import type { ExchangeRate } from "@/hooks/useExchangeRate";
import type { Currency } from "./AmountInput/CurrencySelector";

/** "1 USD = 25.431 ₫": live by default, editable by hand, and it asks for a rate when none could be fetched. */
export function RateEditor({ currency, rate }: { currency: Currency; rate: ExchangeRate }) {
  const [editing, setEditing] = useState(false);
  const [text, setText] = useState("");
  if (currency.code === "VND") return null;

  if (rate.isLoading && !editing) return <p className="flex items-center justify-center gap-2 text-xs text-muted-foreground"><Loader2 className="h-3 w-3 animate-spin" />Đang lấy tỷ giá...</p>;

  if (editing || rate.failed) {
    const save = () => { const v = parseFloat(text.replace(/\./g, "").replace(",", ".")); rate.setManual(v > 0 ? v : null); setEditing(false); };
    return (
      <div className="space-y-1.5 rounded-2xl bg-secondary/70 p-3 text-sm">
        {rate.failed && <p className="text-xs text-destructive">Không lấy được tỷ giá trực tuyến. Nhập tỷ giá để tiếp tục.</p>}
        <div className="flex items-center gap-2">
          <span className="shrink-0">1 {currency.code} =</span>
          <Input autoFocus={editing} inputMode="decimal" aria-label={`Tỷ giá 1 ${currency.code} sang VND`} placeholder="25000" value={text} onChange={(e) => setText(e.target.value.replace(/[^\d.,]/g, ""))}
            onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); save(); } }} className="h-9 min-w-0 flex-1 text-right num" />
          <span className="shrink-0">₫</span>
          <button type="button" onClick={save} className="press shrink-0 rounded-full bg-primary px-3 py-1.5 text-xs font-semibold text-primary-foreground">Dùng</button>
        </div>
        {!rate.failed && <button type="button" className="text-xs text-muted-foreground underline" onClick={() => { rate.setManual(null); setEditing(false); }}>Dùng tỷ giá trực tuyến</button>}
      </div>
    );
  }

  return (
    <div className="flex flex-wrap items-center justify-center gap-x-2 gap-y-1 text-xs text-muted-foreground">
      <span className="rounded-md bg-primary/10 px-2 py-0.5 text-foreground">1 {currency.code} = {formatNumberWithSeparators(Math.round((rate.value ?? 0) * 100) / 100)} ₫</span>
      <span>{rate.manual ? "tỷ giá nhập tay" : "tỷ giá trực tuyến"}</span>
      <button type="button" className="press inline-flex items-center gap-1 underline" onClick={() => { setText(String(rate.value ?? "")); setEditing(true); }}><Pencil className="h-3 w-3" />Sửa</button>
    </div>
  );
}
