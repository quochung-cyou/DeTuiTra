import { memo } from "react";
import { Link } from "react-router-dom";
import { ChevronRight } from "lucide-react";
import { formatDistanceToNow } from "date-fns";
import { vi } from "date-fns/locale";
import type { Fund } from "@/types";
import { useApp } from "@/context/AppContext";
import { Amount, AvatarStack, FundIcon } from "@/components/app";
import { cn } from "@/lib/utils";
import type { FundSummary } from "@/utils/overview";

export const FundCard = memo(function FundCard({ fund, summary }: { fund: Fund; summary?: FundSummary }) {
  const { setSelectedFund } = useApp();
  return (
    <Link
      to={`/funds/${fund.id}`}
      data-fund-card
      onClick={() => setSelectedFund(fund)}
      className="press group flex items-center gap-4 rounded-3xl bg-card p-4 shadow-soft outline-none focus-visible:ring-2 focus-visible:ring-ring/40 animate-in fade-in-0 duration-200"
    >
      <FundIcon id={fund.id} icon={fund.icon} className="h-14 w-14 text-[28px]" />
      <div className="min-w-0 flex-1">
        <h3 className="truncate text-[17px] font-semibold leading-snug">{fund.name}</h3>
        <p className="truncate text-sm text-muted-foreground">
          {fund.description || `Tạo ${formatDistanceToNow(fund.createdAt, { addSuffix: true, locale: vi })}`}
        </p>
        <div className="mt-2.5 flex items-center gap-2">
          <AvatarStack ids={fund.members || []} max={4} size={24} />
          <span className="text-xs text-muted-foreground">{fund.members.length} người</span>
          {summary && Math.abs(summary.net) > 0.5 && (
            <span className={cn("ml-auto rounded-full px-2 py-0.5 text-xs font-semibold num", summary.net > 0 ? "bg-tint-green text-[#2f6b12]" : "bg-tint-pink text-[#b23a14]")}>
              <Amount value={summary.net} sign />
            </span>
          )}
        </div>
      </div>
      <ChevronRight className="h-5 w-5 shrink-0 text-muted-foreground/60 transition-transform group-hover:translate-x-0.5" />
    </Link>
  );
});
