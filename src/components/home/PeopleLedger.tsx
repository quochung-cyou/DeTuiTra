import { formatVND } from "@/components/app";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { useApp } from "@/context/AppContext";
import { useShortNames } from "@/hooks/useShortNames";
import { cn } from "@/lib/utils";
import type { PersonTotal } from "@/utils/overview";

/** People I have open balances with (all funds combined): the quick-pay row from the references. */
export function PeopleLedger({ people }: { people: PersonTotal[] }) {
  const { getUserById } = useApp();
  const nameOf = useShortNames(people.map((p) => p.userId));
  if (people.length === 0) return <p className="py-6 text-center text-sm text-muted-foreground">Không có khoản nào đang chờ 🎉</p>;
  return (
    <ul className="no-scrollbar -mx-1 flex gap-3 overflow-x-auto px-1 pb-1 md:grid md:grid-cols-2 md:overflow-visible">
      {people.slice(0, 8).map((p) => {
        const u = getUserById(p.userId);
        const owesMe = p.amount > 0;
        return (
          <li key={p.userId} className={cn("flex min-w-[8.5rem] shrink-0 flex-col items-center gap-1.5 rounded-2xl p-3 text-center md:min-w-0 md:flex-row md:gap-3 md:text-left", owesMe ? "bg-tint-green/60" : "bg-tint-pink/60")}>
            <Avatar className="h-12 w-12 ring-2 ring-white">
              <AvatarImage src={u?.photoURL} alt="" />
              <AvatarFallback className="bg-white font-semibold">{(u?.displayName ?? "?").charAt(0).toUpperCase()}</AvatarFallback>
            </Avatar>
            <div className="min-w-0">
              <p className="line-clamp-2 break-words text-sm font-medium leading-snug" title={u?.displayName}>{nameOf(p.userId, { plain: true })}</p>
              <p className="text-[11px] text-foreground/60">{owesMe ? "nợ bạn" : "bạn nợ"}</p>
              <p className="text-sm font-bold num">{formatVND(Math.abs(p.amount))}</p>
            </div>
          </li>
        );
      })}
    </ul>
  );
}
