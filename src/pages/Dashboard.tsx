
import { Button } from "@/components/ui/button";
import { FundCard } from "@/components/funds/FundCard";
import { useApp } from "@/context/AppContext";
import { PlusIcon, WalletCardsIcon, SearchIcon } from "lucide-react";
import { Link } from "react-router-dom";
import { Input } from "@/components/ui/input";
import { useState, useEffect, useMemo } from "react";
import { DashboardSkeleton } from "@/components/skeletons/DashboardSkeleton";
import { TestNotification } from "@/components/pwa";
import { BankAccountButton } from "@/components/profile/BankAccountButton";

export default function Dashboard() {
  const { currentUser, funds, isLoading, hasInitiallyLoaded, loadUsers } = useApp();
  const [searchTerm, setSearchTerm] = useState("");
  const [usersLoadingForFunds, setUsersLoadingForFunds] = useState(false);

  // Load users for all fund members when funds are available
  useEffect(() => {
    // Early return if still loading funds or no funds to process
    if (!hasInitiallyLoaded || funds.length === 0) {
      setUsersLoadingForFunds(false);
      return;
    }

    const allUserIds = new Set<string>();
    
    funds.forEach(fund => {
      fund.members.forEach(memberId => {
        if (memberId) allUserIds.add(memberId);
      });
    });

    const userIdsArray = Array.from(allUserIds);

    if (userIdsArray.length > 0) {
      setUsersLoadingForFunds(true);
      loadUsers(userIdsArray).finally(() => {
        setUsersLoadingForFunds(false);
      });
    }
  }, [funds, hasInitiallyLoaded, loadUsers]);

  // Warm the fund page chunk while the user is looking at the dashboard
  useEffect(() => {
    if (!hasInitiallyLoaded || funds.length === 0) return;
    const ric = (window as any).requestIdleCallback as undefined | ((cb: () => void, o?: { timeout: number }) => number);
    const run = () => { import("@/pages/FundDetails"); };
    const id = ric ? ric(run, { timeout: 3000 }) : window.setTimeout(run, 1500);
    return () => { if (ric && (window as any).cancelIdleCallback) (window as any).cancelIdleCallback(id); else clearTimeout(id); };
  }, [hasInitiallyLoaded, funds.length]);

  // Filter funds based on search term
  const filteredFunds = useMemo(() => {
    const q = searchTerm.toLowerCase();
    return funds.filter(fund => fund.name.toLowerCase().includes(q) || fund.description.toLowerCase().includes(q));
  }, [funds, searchTerm]);

  // Skeleton only while there is nothing to show yet. Background refreshes (isLoading) and member-profile
  // loading must never replace content that is already on screen (that caused skeleton flicker).
  if (!hasInitiallyLoaded) {
    return <DashboardSkeleton />
  }

  return (
    <div className="container mx-auto max-w-5xl py-6 px-4 sm:px-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8 animate-in fade-in-0 duration-200">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold bg-gradient-to-r from-blue-600 to-blue-800 bg-clip-text text-transparent">
            Xin chào, {currentUser?.displayName}
          </h1>
          <p className="text-muted-foreground">Quản lý chi tiêu nhóm của bạn một cách dễ dàng</p>
        </div>
        <div className="flex gap-2">
          <BankAccountButton />
          <TestNotification variant="outline" size="sm" />
          <Button asChild className="group shadow-md hover:shadow-lg transition-shadow duration-150">
            <Link to="/funds/new" className="flex items-center gap-1">
              <PlusIcon className="h-4 w-4 group-hover:rotate-90 transition-transform duration-150" />
              <span>Tạo quỹ mới</span>
            </Link>
          </Button>
        </div>
      </div>

      <div className="mb-6">
        <div className="relative">
          <SearchIcon className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input 
            placeholder="Tìm kiếm quỹ..." 
            className="pl-10 transition-shadow focus-within:shadow-md"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
      </div>

      <div className="space-y-6">
        <h2 className="text-xl font-semibold mb-4 flex items-center gap-2">
          <WalletCardsIcon className="h-5 w-5 text-blue-500" />
          <span>Quỹ của bạn</span>
          {searchTerm && (
            <span className="text-sm font-normal text-muted-foreground ml-2">
              ({filteredFunds.length} kết quả)
            </span>
          )}
        </h2>

        {filteredFunds.length === 0 ? (
          <div className="text-center p-12 bg-gradient-to-br from-blue-50 to-white rounded-lg border border-blue-100 shadow-inner">
            {searchTerm ? (
              <>
                <h3 className="text-lg font-medium mb-2">Không tìm thấy quỹ nào</h3>
                <p className="text-muted-foreground mb-6">
                  Không có quỹ nào phù hợp với tìm kiếm "{searchTerm}"
                </p>
                <Button variant="outline" onClick={() => setSearchTerm("")}>
                  Xóa tìm kiếm
                </Button>
              </>
            ) : (
              <>
                <h3 className="text-lg font-medium mb-2">Bạn chưa có quỹ nào</h3>
                <p className="text-muted-foreground mb-6">
                  Tạo một quỹ mới để bắt đầu theo dõi chi tiêu nhóm
                </p>
                <Button asChild className="hover-lift">
                  <Link to="/funds/new">
                    <PlusIcon className="h-4 w-4 mr-1" />
                    Tạo quỹ đầu tiên
                  </Link>
                </Button>
              </>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {filteredFunds.map((fund) => (
              <FundCard key={fund.id} fund={fund} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
