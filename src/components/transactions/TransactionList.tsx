
import { useApp } from "@/context/AppContext";
import { Fund, Transaction } from "@/types";
import { format } from "date-fns";
import { vi } from "date-fns/locale";
import { EmptyState } from "@/components/app";
import { TransactionRow } from "./TransactionRow";
import { AlertTriangle } from "lucide-react";
import { useState, useRef, useEffect, useMemo, useCallback } from "react";
import { isWithinInterval, startOfDay, endOfDay } from "date-fns";

interface DateRange {
  from: Date | undefined;
  to: Date | undefined;
}

interface TransactionListProps {
  fund: Fund;
  searchQuery?: string;
  dateRange?: DateRange;
  category?: string;
}

// Utility function to check if a transaction is valid (split sum equals zero)
const isTransactionValid = (transaction: Transaction): boolean => {
  const sum = transaction.splits.reduce((acc, split) => acc + split.amount, 0);
  // Use a small epsilon value to handle floating point precision issues
  return Math.abs(sum) < 0.01;
};

const PAGE_SIZE = 40;

export function TransactionList({ fund, searchQuery = "", dateRange, category }: TransactionListProps) {
  const { transactions, getUserById, transactionsLoaded } = useApp();
  const [localSearchTerm, setLocalSearchTerm] = useState("");
  const [showInvalidOnly, setShowInvalidOnly] = useState(false);
  const scrollAreaRef = useRef<HTMLDivElement>(null);
  
  const fundTransactions = useMemo(() => transactions.filter(t => t.fundId === fund.id), [transactions, fund.id]);

  // Count invalid transactions
  const invalidTransactionsCount = useMemo(
    () => fundTransactions.filter(t => !isTransactionValid(t)).length,
    [fundTransactions]
  );

  useEffect(() => {
    // Use the external search query if provided
    if (searchQuery !== undefined) {
      setLocalSearchTerm(searchQuery);
    }
  }, [searchQuery]);

  // Filter and sort transactions (memoized: previously recomputed on every render)
  const filteredTransactions = useMemo(() => {
    const searchLowerCase = localSearchTerm.toLowerCase();
    const from = dateRange?.from ? startOfDay(dateRange.from) : null;
    const to = dateRange?.from && dateRange?.to ? endOfDay(dateRange.to) : null;
    return fundTransactions
      .filter(transaction => {
        if (showInvalidOnly && isTransactionValid(transaction)) return false;
        if (category && transaction.category !== category) return false;
        if (searchLowerCase) {
          const matches =
            transaction.description.toLowerCase().includes(searchLowerCase) ||
            transaction.amount.toString().includes(searchLowerCase) ||
            transaction.splits.some(split => {
              const user = getUserById(split.userId);
              return user && user.displayName.toLowerCase().includes(searchLowerCase);
            });
          if (!matches) return false;
        }
        if (from && to) {
          return isWithinInterval(new Date(transaction.createdAt), { start: from, end: to });
        } else if (from) {
          return new Date(transaction.createdAt) >= from;
        }
        return true;
      })
      .sort((a, b) => b.createdAt - a.createdAt);
  }, [fundTransactions, showInvalidOnly, category, localSearchTerm, dateRange?.from, dateRange?.to, getUserById]);

  // Progressive rendering: mount a page of rows at a time instead of every transaction at once.
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);
  const sentinelRef = useRef<HTMLDivElement>(null);
  useEffect(() => { setVisibleCount(PAGE_SIZE); }, [fund.id, showInvalidOnly, category, localSearchTerm, dateRange?.from, dateRange?.to]);

  // Group (only the visible slice) by date
  const groupedTransactions = useMemo(() => {
    const groups = new Map<string, Transaction[]>();
    for (const transaction of filteredTransactions.slice(0, visibleCount)) {
      const date = format(transaction.createdAt, 'dd/MM/yyyy');
      const g = groups.get(date);
      if (g) g.push(transaction); else groups.set(date, [transaction]);
    }
    return Array.from(groups, ([date, transactions]) => ({ date, transactions }));
  }, [filteredTransactions, visibleCount]);

  const hasMore = visibleCount < filteredTransactions.length;
  const loadMore = useCallback(() => setVisibleCount(c => c + PAGE_SIZE), []);
  useEffect(() => {
    const el = sentinelRef.current;
    if (!el || !hasMore) return;
    const io = new IntersectionObserver((entries) => { if (entries.some(e => e.isIntersecting)) loadMore(); }, { rootMargin: '800px 0px' });
    io.observe(el);
    return () => io.disconnect();
  }, [hasMore, loadMore, visibleCount]);

  return (
    <div ref={scrollAreaRef}>
      {invalidTransactionsCount > 0 && (
        <button
          onClick={() => setShowInvalidOnly(v => !v)}
          className={`press mb-3 inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-[13px] font-medium ${showInvalidOnly ? "bg-foreground text-background" : "bg-tint-yellow/60 text-foreground"}`}
        >
          <AlertTriangle className="h-3.5 w-3.5" />
          {invalidTransactionsCount} giao dịch lỗi {showInvalidOnly ? "· đang lọc" : ""}
        </button>
      )}

      {groupedTransactions.length === 0 ? (
        !transactionsLoaded ? (
          <div className="rounded-3xl bg-card px-6 py-14 text-center text-muted-foreground shadow-soft">Đang tải giao dịch…</div>
        ) : localSearchTerm || dateRange?.from ? (
          <EmptyState title="Không có giao dịch phù hợp" hint="Thử đổi từ khoá hoặc khoảng thời gian." />
        ) : (
          <EmptyState title="Chưa có giao dịch nào" hint="Bấm “Thêm giao dịch” để ghi khoản chi đầu tiên." />
        )
      ) : (
        <>
          {groupedTransactions.map((group) => (
            <section key={group.date} className="mb-4">
              <h3 className="sticky top-0 z-10 -mx-4 bg-background/95 px-4 py-2 text-[13px] font-medium capitalize text-muted-foreground md:-mx-0 md:px-0">
                {format(new Date(group.transactions[0].createdAt), "EEEE, dd/MM/yyyy", { locale: vi })}
              </h3>
              {group.transactions.map((transaction) => (
                <TransactionRow key={transaction.id} transaction={transaction} />
              ))}
            </section>
          ))}
          {hasMore && (
            <div ref={sentinelRef} className="py-4 text-center text-xs text-muted-foreground">
              Đang tải thêm… ({filteredTransactions.length - visibleCount})
            </div>
          )}
        </>
      )}
    </div>
  );
}
