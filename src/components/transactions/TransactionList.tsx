
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ScrollArea } from "@/components/ui/scroll-area";
import { useApp } from "@/context/AppContext";
import { Fund, Transaction } from "@/types";
import { format } from "date-fns";
import { vi } from "date-fns/locale";
import { TransactionRow } from "./TransactionRow";
import { ChevronDown, Clock, Search, AlertCircle, AlertTriangle } from "lucide-react";
import { useState, useRef, useEffect, useMemo, useCallback } from "react";
import { Input } from "@/components/ui/input";
import { isWithinInterval, startOfDay, endOfDay } from "date-fns";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";

interface DateRange {
  from: Date | undefined;
  to: Date | undefined;
}

interface TransactionListProps {
  fund: Fund;
  searchQuery?: string;
  dateRange?: DateRange;
}

// Utility function to check if a transaction is valid (split sum equals zero)
const isTransactionValid = (transaction: Transaction): boolean => {
  const sum = transaction.splits.reduce((acc, split) => acc + split.amount, 0);
  // Use a small epsilon value to handle floating point precision issues
  return Math.abs(sum) < 0.01;
};

const PAGE_SIZE = 40;

export function TransactionList({ fund, searchQuery = "", dateRange }: TransactionListProps) {
  const { transactions, getUserById, transactionsLoaded } = useApp();
  const [isExpanded, setIsExpanded] = useState(true);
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
  }, [fundTransactions, showInvalidOnly, localSearchTerm, dateRange?.from, dateRange?.to, getUserById]);

  // Progressive rendering: mount a page of rows at a time instead of every transaction at once.
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);
  const sentinelRef = useRef<HTMLDivElement>(null);
  useEffect(() => { setVisibleCount(PAGE_SIZE); }, [fund.id, showInvalidOnly, localSearchTerm, dateRange?.from, dateRange?.to]);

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
    const viewport = scrollAreaRef.current?.querySelector('[data-radix-scroll-area-viewport]');
    const io = new IntersectionObserver((entries) => { if (entries.some(e => e.isIntersecting)) loadMore(); }, { root: viewport ?? null, rootMargin: '600px 0px' });
    io.observe(el);
    return () => io.disconnect();
  }, [hasMore, loadMore, visibleCount]);

  // Scroll to top when new transactions are added
  useEffect(() => {
    const viewport = scrollAreaRef.current?.querySelector('[data-radix-scroll-area-viewport]');
    if (viewport && fundTransactions.length > 0) viewport.scrollTop = 0;
  }, [fundTransactions.length]);

  return (
    <Card className="h-[500px] flex flex-col overflow-hidden ">
      <CardHeader className="pb-2 border-b">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2">
          <CardTitle className="text-lg flex items-center gap-2">
            <Clock className="h-4 w-4 text-blue-500" />
            <span>Lịch sử giao dịch</span>
            {invalidTransactionsCount > 0 && (
              <TooltipProvider>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <Badge variant="outline" className="bg-amber-50 text-amber-700 border-amber-200 ml-1">
                      <AlertTriangle className="h-3 w-3 mr-1 text-amber-500" />
                      {invalidTransactionsCount}
                    </Badge>
                  </TooltipTrigger>
                  <TooltipContent>
                    <p className="text-xs">{invalidTransactionsCount} giao dịch không hợp lệ</p>
                  </TooltipContent>
                </Tooltip>
              </TooltipProvider>
            )}
            <div
              className={`cursor-pointer transition-transform duration-150 ${isExpanded ? 'rotate-180' : ''}`}
              onClick={() => setIsExpanded(!isExpanded)}
            >
              <ChevronDown className="h-4 w-4" />
            </div>
          </CardTitle>
          
          <div className="flex items-center gap-3 w-full sm:w-auto justify-between sm:justify-end">
            {/* Invalid transactions filter toggle */}
            <div className="flex items-center space-x-2">
              <Switch
                id="invalid-filter"
                checked={showInvalidOnly}
                onCheckedChange={setShowInvalidOnly}
                className="data-[state=checked]:bg-amber-500"
              />
              <Label htmlFor="invalid-filter" className="text-xs cursor-pointer flex items-center">
                <AlertTriangle className="h-3 w-3 mr-1 text-amber-500" />
                Chỉ hiện giao dịch lỗi
              </Label>
            </div>
            
            {/* Only show the local search if not using the external search */}
            {!searchQuery && (
              <div className="relative w-full sm:w-auto">
                <Search className="absolute left-2 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input 
                  placeholder="Tìm giao dịch..." 
                  className="pl-8 h-8 text-sm w-full"
                  value={localSearchTerm}
                  onChange={(e) => setLocalSearchTerm(e.target.value)}
                />
              </div>
            )}
          </div>
        </div>
      </CardHeader>
      
      {isExpanded && (
        <div className="flex-1 overflow-hidden animate-in fade-in-0 duration-150">
          <CardContent className="p-0 h-full">
            <ScrollArea className="h-full" ref={scrollAreaRef}>
              <div className="px-4 pb-4 space-y-6">
                {groupedTransactions.length === 0 ? (
                  <div className="text-center py-16 text-muted-foreground flex flex-col items-center">
                    <div className="mb-3 text-xl opacity-50">
                      <AlertCircle className="h-12 w-12 text-muted-foreground opacity-30" />
                    </div>
                    {!transactionsLoaded ? (
                      <p>Đang tải giao dịch…</p>
                    ) : localSearchTerm || dateRange?.from ? (
                      <p>Không tìm thấy giao dịch nào phù hợp</p>
                    ) : (
                      <p>Chưa có giao dịch nào</p>
                    )}
                  </div>
                ) : (
                  <>
                    {groupedTransactions.map((group) => (
                      <div key={group.date} className="space-y-2">
                        <div className="sticky top-0 bg-card/95 z-10 py-2 font-medium text-sm text-muted-foreground border-b border-border/50">
                          {format(new Date(group.transactions[0].createdAt), "EEEE, dd/MM/yyyy", { locale: vi })}
                        </div>
                        <div className="space-y-2">
                          {group.transactions.map((transaction) => (
                            <TransactionRow key={transaction.id} transaction={transaction} />
                          ))}
                        </div>
                      </div>
                    ))}
                    {hasMore && (
                      <div ref={sentinelRef} className="py-3 text-center text-xs text-muted-foreground">
                        Đang tải thêm… ({filteredTransactions.length - visibleCount})
                      </div>
                    )}
                  </>
                )}
              </div>
            </ScrollArea>
          </CardContent>
        </div>
      )}
    </Card>
  );
}
