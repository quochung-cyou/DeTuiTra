import { AvatarStack, tintFor } from "@/components/app";
import { Starburst } from "@/components/art";
import { HatchedProgress } from "@/components/charts";
import { cn } from "@/lib/utils";

const FACE: Record<string, string> = {
  "bg-tint-yellow": "from-[#FFE27A] to-[#FFB84D]",
  "bg-tint-green": "from-[#C8F27A] to-[#6FD08C]",
  "bg-tint-pink": "from-[#FFC1D6] to-[#FF8FB0]",
  "bg-tint-blue": "from-[#BFD0FF] to-[#8AA4FF]",
  "bg-tint-violet": "from-[#D9C8FF] to-[#A98BFF]",
  "bg-tint-peach": "from-[#FFD2B8] to-[#FF9F7A]",
};

interface FundPreviewCardProps {
  name: string;
  description: string;
  icon: string;
  memberId: string;
}

/** Live "card" preview of the fund being created (same face as the home deck). */
export function FundPreviewCard({ name, description, icon, memberId }: FundPreviewCardProps) {
  return (
    <div className={cn("relative isolate flex h-[200px] w-full max-w-[340px] flex-col justify-between overflow-hidden rounded-[28px] bg-gradient-to-br p-5 text-[#1B1405] shadow-float transition-colors duration-300", FACE[tintFor(icon)])}>
      <Starburst className="pointer-events-none absolute -right-14 -top-14 -z-10 h-52 w-52 text-white/30" spikes={16} />
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className={cn("truncate text-[19px] font-bold leading-tight", !name.trim() && "opacity-40")}>{name.trim() || "Tên quỹ"}</p>
          <p className="truncate text-xs font-medium text-black/55">{description.trim() || "1 người"}</p>
        </div>
        <span key={icon} className="sheet-up grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-white/55 text-[28px] shadow-[inset_0_1px_0_rgba(255,255,255,.8)]">{icon}</span>
      </div>
      <div>
        <p className="text-xs font-medium text-black/55">Đã huề</p>
        <p className="text-[28px] font-extrabold leading-tight tracking-tight num">0 ₫</p>
        <div className="mt-2.5 flex items-center gap-3">
          <AvatarStack ids={[memberId]} max={4} size={22} />
          <HatchedProgress className="h-2 flex-1 bg-white/40" value={0} tone="primary" />
        </div>
      </div>
    </div>
  );
}
