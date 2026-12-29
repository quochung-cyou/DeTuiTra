import { Suspense, lazy, useState } from "react";
import { useParams } from "react-router-dom";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { FundDetailsSkeleton } from "@/components/skeletons/FundDetailsSkeleton";
import { TransactionList } from "@/components/transactions/TransactionList";
import { AddTransactionBar } from "@/components/funds/details/AddTransactionBar";
import { BalanceHero } from "@/components/funds/details/BalanceHero";
import { BalancesTab } from "@/components/funds/details/BalancesTab";
import { FundHeader } from "@/components/funds/details/FundHeader";
import { MembersRow } from "@/components/funds/details/MembersRow";
import { QuickActions } from "@/components/funds/details/QuickActions";
import { CategoryFilter } from "@/components/funds/details/CategoryFilter";
import { BudgetCard } from "@/components/funds/details/BudgetCard";
import { StatsTab } from "@/components/funds/details/StatsTab";
import { RecentTransactions } from "@/components/funds/details/RecentTransactions";
import { TransactionFilters, type DateRange } from "@/components/funds/details/TransactionFilters";
import { useFundPage } from "@/hooks/useFundPage";

// markdown stack is only needed when the notes tab opens
const FundNotesTab = lazy(() => import("@/components/notes/FundNotesTab").then((m) => ({ default: m.FundNotesTab })));

export default function FundDetails() {
  const { id } = useParams();
  const { fund, fundTx, balances, stats, myBalance, loaded } = useFundPage(id);
  const [tab, setTab] = useState("balances");
  const [query, setQuery] = useState("");
  const [range, setRange] = useState<DateRange>(undefined);
  const [category, setCategory] = useState<string | undefined>();

  if (!fund) return <FundDetailsSkeleton />;
  const filterable = tab === "transactions" || tab === "balances";

  return (
    <div className="animate-in fade-in-0 duration-200">
      <FundHeader fund={fund} />

      <div className="grid gap-6 md:grid-cols-[minmax(280px,360px)_1fr] md:items-start md:gap-8 short:grid-cols-[280px_1fr] short:gap-5">
        <div className="space-y-3 md:sticky md:top-4 md:max-h-[calc(100dvh-7rem)] md:overflow-y-auto md:no-scrollbar short:max-h-[calc(100dvh-5.5rem)]">
          <BalanceHero balance={myBalance} spent={stats.spent} count={stats.total} loaded={loaded} />
          <BudgetCard fund={fund} transactions={fundTx} />
          <MembersRow fund={fund} />
          <QuickActions fund={fund} />
        </div>

        <div className="min-w-0">
          <Tabs value={tab} onValueChange={setTab}>
            <TabsList>
              <TabsTrigger value="balances">Số dư</TabsTrigger>
              <TabsTrigger value="transactions">Giao dịch</TabsTrigger>
              <TabsTrigger value="stats">Thống kê</TabsTrigger>
              <TabsTrigger value="notes">Ghi chú</TabsTrigger>
            </TabsList>

            {filterable && <TransactionFilters query={query} onQuery={setQuery} range={range} onRange={setRange} />}
            {tab === "transactions" && <CategoryFilter transactions={fundTx} value={category} onChange={setCategory} />}

            <TabsContent value="transactions"><TransactionList fund={fund} searchQuery={query} dateRange={range} category={category} /></TabsContent>
            <TabsContent value="balances" className="space-y-6">
              <BalancesTab fund={fund} balances={balances} query={query} range={range} />
              <RecentTransactions transactions={fundTx} onOpenAll={() => setTab("transactions")} />
            </TabsContent>
            <TabsContent value="stats"><StatsTab members={fund.members.length} transactions={fundTx} balances={balances} stats={stats} loaded={loaded} /></TabsContent>
            <TabsContent value="notes"><Suspense fallback={<div className="h-40" />}><FundNotesTab fund={fund} /></Suspense></TabsContent>
          </Tabs>
        </div>
      </div>

      <AddTransactionBar fund={fund} />
    </div>
  );
}
