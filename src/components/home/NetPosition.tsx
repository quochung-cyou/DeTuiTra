import { ArrowDownLeft, ArrowUpRight } from "lucide-react";
import { Eye, EyeOff } from "lucide-react";
import { Amount, FitText, formatVND, IconButton } from "@/components/app";
import { useHideAmounts } from "@/hooks/useHideAmounts";
import { HatchedProgress } from "@/components/charts";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import type { Overview } from "@/utils/overview";

function Tile({ label, amount, tone, icon }: { label: string; amount: number; tone: "green" | "pink"; icon: React.ReactNode }) {
  return (
    <div className={cn("rounded-2xl p-3.5", tone === "green" ? "bg-tint-green" : "bg-tint-pink")}>
      <span className="flex h-8 w-8 items-center justify-center rounded-full bg-white/70 [&_svg]:h-4 [&_svg]:w-4">{icon}</span>
      <p className="mt-3 text-xs font-medium text-foreground/70">{label}</p>
      <div className="mt-0.5" title={formatVND(amount)}><FitText chars={formatVND(amount).length} max={17} min={11} className="font-bold num"><Amount value={amount} /></FitText></div>
    </div>
  );
}

/** Where I stand across all funds: net number, owed vs owing split, hatched ratio bar. */
export function NetPosition({ overview }: { overview: Overview | null }) {
  const { hidden, toggle } = useHideAmounts();
  if (!overview) return <Skeleton className="h-64 rounded-3xl" />;
  const total = overview.owedToMe + overview.iOwe;
  const pos = overview.net >= 0;
  return (
    <section className="rounded-3xl bg-card p-5 shadow-soft">
      <div className="flex items-start justify-between gap-3">
        <p className="text-sm text-muted-foreground">Vị thế của bạn trên mọi quỹ</p>
        <IconButton tone="soft" className="-mt-1 h-9 w-9" aria-label={hidden ? "Hiện số tiền" : "Ẩn số tiền"} onClick={toggle}>{hidden ? <EyeOff /> : <Eye />}</IconButton>
      </div>
      <FitText chars={total === 0 ? 7 : formatVND(Math.abs(overview.net)).length + 1} max={34} min={20} className={cn("-mt-1 font-extrabold leading-tight tracking-tight num", total === 0 ? "text-foreground" : pos ? "text-success" : "text-destructive")}>
        {total === 0 ? "Huề vốn" : <Amount value={overview.net} sign />}
      </FitText>
      <p className="text-[13px] text-muted-foreground">{total === 0 ? "Bạn không nợ ai và cũng không ai nợ bạn" : pos ? "Mọi người đang nợ bạn nhiều hơn bạn nợ" : "Bạn đang nợ nhiều hơn được nhận"}</p>
      <div className="mt-4 grid grid-cols-2 gap-2.5">
        <Tile label="Được nhận lại" amount={overview.owedToMe} tone="green" icon={<ArrowDownLeft />} />
        <Tile label="Cần trả" amount={overview.iOwe} tone="pink" icon={<ArrowUpRight />} />
      </div>
      {total > 0 && <HatchedProgress className="mt-4" value={(overview.owedToMe / total) * 100} tone="green" />}
    </section>
  );
}
