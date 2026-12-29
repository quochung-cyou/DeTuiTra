import { Link } from "react-router-dom";
import { Amount, AvatarStack, FitText, formatVND, tintFor } from "@/components/app";
import { Starburst } from "@/components/art";
import { HatchedProgress } from "@/components/charts";
import { useApp } from "@/context/AppContext";
import { cn } from "@/lib/utils";
import type { Fund } from "@/types";
import type { FundSummary } from "@/utils/overview";

/** Rich tints (deeper than the list tiles) so a fund reads as a "card" in the deck. */
const FACE: Record<string, string> = {
  "bg-tint-yellow": "from-[#FFE27A] to-[#FFB84D]",
  "bg-tint-green": "from-[#C8F27A] to-[#6FD08C]",
  "bg-tint-pink": "from-[#FFC1D6] to-[#FF8FB0]",
  "bg-tint-blue": "from-[#BFD0FF] to-[#8AA4FF]",
  "bg-tint-violet": "from-[#D9C8FF] to-[#A98BFF]",
  "bg-tint-peach": "from-[#FFD2B8] to-[#FF9F7A]",
};

function DeckCard({ fund, summary }: { fund: Fund; summary?: FundSummary }) {
  const { setSelectedFund } = useApp();
  const net = summary?.net ?? 0;
  const state = !summary ? "" : net > 0.5 ? "Bạn nhận lại" : net < -0.5 ? "Bạn cần trả" : "Đã huề";
  return (
    <Link
      to={`/funds/${fund.id}`}
      data-fund-card
      onClick={() => setSelectedFund(fund)}
      className={cn("press relative isolate flex h-[188px] w-[78%] shrink-0 snap-center flex-col justify-between overflow-hidden rounded-[28px] bg-gradient-to-br p-5 text-[#1B1405] shadow-float outline-none focus-visible:ring-2 focus-visible:ring-ring/40 sm:w-[290px] md:snap-start", FACE[tintFor(fund.id)])}
    >
      <Starburst className="pointer-events-none absolute -right-14 -top-14 -z-10 h-52 w-52 text-white/30" spikes={16} />
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="truncate text-[17px] font-bold leading-tight">{fund.name}</p>
          <p className="text-xs font-medium text-black/55">{fund.members.length} người</p>
        </div>
        <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-white/55 text-2xl shadow-[inset_0_1px_0_rgba(255,255,255,.8)]">{fund.icon || "💰"}</span>
      </div>
      <div>
        {summary && <p className="text-xs font-medium text-black/55">{state}</p>}
        <FitText chars={summary ? formatVND(Math.abs(net)).length : 6} max={26} min={16} className="font-extrabold leading-tight tracking-tight num">{summary ? <Amount value={Math.abs(net)} /> : <span className="opacity-30">•••••</span>}</FitText>
        <div className="mt-2.5 flex items-center gap-3">
          <AvatarStack ids={fund.members} max={4} size={22} />
          {summary && <HatchedProgress className="h-2 flex-1 bg-white/40" value={summary.settled * 100} tone="primary" />}
        </div>
      </div>
    </Link>
  );
}

/** Horizontal, snap-scrolling deck of fund cards (the wallet/card-stack pattern from the references). */
export function FundDeck({ funds, summaries }: { funds: Fund[]; summaries: FundSummary[] | undefined }) {
  return (
    <div className="no-scrollbar -mx-4 flex snap-x snap-mandatory gap-3 overflow-x-auto px-4 pb-2 md:mx-0 md:px-0">
      {funds.map((f) => <DeckCard key={f.id} fund={f} summary={summaries?.find((s) => s.fund.id === f.id)} />)}
    </div>
  );
}
