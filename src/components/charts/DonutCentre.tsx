import { FitText } from "@/components/app/FitText";
import { compactVND } from "./geometry";

/** Label + compact amount that always fits inside a Donut's hole (full amount is in the tooltip/legend). */
export function DonutCentre({ label, value }: { label: string; value: number }) {
  const text = `${compactVND(value)} ₫`;
  return (
    <div className="w-full min-w-0 max-w-full" title={`${Math.round(value).toLocaleString("vi-VN")} ₫`}>
      <FitText chars={label.length} max={12} min={9} className="text-muted-foreground">{label}</FitText>
      <FitText chars={text.length} max={22} min={12} className="font-bold num">{text}</FitText>
    </div>
  );
}
