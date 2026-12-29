import { Link } from "react-router-dom";
import { PlusIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { CoinCluster, CurrencyChips, Starburst } from "@/components/art";

interface Props {
  fundCount: number;
  peopleCount: number;
}

/** Electric-blue hero: headline numbers on the left, floating 3D coins + currency chips on the right. */
export function HomeHero({ fundCount, peopleCount }: Props) {
  const empty = fundCount === 0;
  return (
    <div className="relative mb-6 overflow-hidden rounded-[32px] bg-gradient-to-br from-[#3B3BFF] via-primary to-[#0A0AA8] p-6 text-primary-foreground shadow-float">
      <Starburst className="pointer-events-none absolute -right-16 -top-20 h-72 w-72 text-white/[0.09]" spikes={20} />
      <div aria-hidden className="pointer-events-none absolute -bottom-24 -left-10 h-56 w-56 rounded-full bg-[#7B7BFF]/30 blur-3xl" />

      <CoinCluster scale={0.78} className={cn("absolute -right-2 sm:right-6 sm:scale-110", empty ? "bottom-3" : "bottom-0 md:bottom-3")} />

      <div className="relative max-w-[62%] sm:max-w-none">
        <p className="text-sm text-primary-foreground/75">{empty ? "Bắt đầu nào" : "Đang tham gia"}</p>
        <p className="mt-1 text-[40px] font-extrabold leading-none tracking-tight num">{empty ? "Chưa có quỹ" : `${fundCount} quỹ`}</p>
        <p className="mt-2 text-sm text-primary-foreground/75">{empty ? "Tạo quỹ để cùng bạn bè chia tiền gọn gàng." : `cùng ${peopleCount} người`}</p>
        <CurrencyChips size={34} className={empty ? "mt-5" : "mt-5 hidden md:flex"} />
        <Button asChild className={cn("mt-5 bg-white text-primary shadow-float hover:bg-white/90", !empty && "hidden md:inline-flex")}>
          <Link to="/funds/new"><PlusIcon /> {empty ? "Tạo quỹ đầu tiên" : "Tạo quỹ mới"}</Link>
        </Button>
      </div>
    </div>
  );
}
