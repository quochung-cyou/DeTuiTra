import { Coin, Starburst } from "@/components/art";
import { FitText, formatVND } from "@/components/app";
import { cn } from "@/lib/utils";

interface Props {
  /** my net balance in this fund (+ owed to me, - I owe) */
  balance: number;
  spent: number;
  count: number;
  loaded: boolean;
}

const LOADING = <span className="opacity-30">···</span>;

const SKINS = {
  owed: { card: "from-[#EAF9B0] to-[#B9DE55]", burst: "text-[#7FA81F]/25", chip: "bg-white/60" },
  owe: { card: "from-[#FFE1D6] to-[#FFA284]", burst: "text-[#D0532D]/25", chip: "bg-white/60" },
  settled: { card: "from-[#E3E9FF] to-[#AEBEFF]", burst: "text-[#3B4FD6]/20", chip: "bg-white/60" },
} as const;

/** Balance "card": the one number people open the fund for, on a patterned gradient (colour = state). */
export function BalanceHero({ balance, spent, count, loaded }: Props) {
  const settled = Math.abs(balance) < 1;
  const skin = SKINS[settled ? "settled" : balance > 0 ? "owed" : "owe"];
  return (
    <div className={cn("relative overflow-hidden rounded-[32px] bg-gradient-to-br p-6 shadow-soft short:p-4", skin.card)}>
      <Starburst className={cn("pointer-events-none absolute -right-12 -top-10 h-64 w-64", skin.burst)} spikes={16} />
      <Coin size={74} className="fx-bob absolute -bottom-3 right-3 rotate-[14deg]" />

      <span className={cn("relative inline-block rounded-full px-3 py-1 text-xs font-semibold backdrop-blur-0", skin.chip)}>
        {settled ? "Đã cân bằng" : balance > 0 ? "Bạn sẽ nhận lại" : "Bạn cần trả"}
      </span>
      <FitText chars={formatVND(Math.abs(balance)).length} max={44} min={20} className="relative mt-3 font-extrabold leading-none tracking-tight num short:!text-[32px]">
        {loaded ? formatVND(Math.abs(balance)) : LOADING}
      </FitText>
      <div className="relative mt-5 short:mt-3 flex items-center gap-3 text-[13px] text-foreground/70">
        <span><b className="font-semibold text-foreground num">{loaded ? formatVND(spent) : "···"}</b> đã chi</span>
        <span className="h-1 w-1 rounded-full bg-foreground/30" />
        <span><b className="font-semibold text-foreground num">{loaded ? count : "···"}</b> giao dịch</span>
      </div>
    </div>
  );
}
