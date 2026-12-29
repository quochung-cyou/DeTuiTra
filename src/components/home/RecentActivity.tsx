import { formatDistanceToNow } from "date-fns";
import { vi } from "date-fns/locale";
import { Link } from "react-router-dom";
import { FundIcon, formatVND } from "@/components/app";
import { useApp } from "@/context/AppContext";
import type { Fund, Transaction } from "@/types";
import { calculateTransactionAmount } from "@/utils/transactionUtils";

/** Latest transactions across funds; each row opens its fund. */
export function RecentActivity({ transactions, funds }: { transactions: Transaction[]; funds: Fund[] }) {
  const { getUserById, currentUser } = useApp();
  if (transactions.length === 0) return <p className="py-6 text-center text-sm text-muted-foreground">Chưa có giao dịch nào.</p>;
  return (
    <ul className="divide-y divide-border/60">
      {transactions.map((t) => {
        const fund = funds.find((f) => f.id === t.fundId);
        const payer = t.paidBy === currentUser?.id ? "Bạn" : getUserById(t.paidBy)?.displayName ?? "Ai đó";
        return (
          <li key={t.id}>
            <Link to={`/funds/${t.fundId}`} className="press flex items-center gap-3 py-3 outline-none focus-visible:ring-2 focus-visible:ring-ring/40">
              {fund && <FundIcon id={fund.id} icon={fund.icon} className="h-10 w-10 text-[20px]" />}
              <div className="min-w-0 flex-1">
                <p className="truncate text-[15px] font-medium">{t.description}</p>
                <p className="truncate text-xs text-muted-foreground">{payer} · {fund?.name} · {formatDistanceToNow(t.date ?? t.createdAt, { addSuffix: true, locale: vi })}</p>
              </div>
              <p className="text-[15px] font-semibold num">{formatVND(calculateTransactionAmount(t))}</p>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
