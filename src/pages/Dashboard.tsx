import { useEffect, useMemo, useState } from "react";
import { feedback } from "@/utils/feedback";
import { SearchIcon, XIcon } from "lucide-react";
import { IconButton, SectionTitle } from "@/components/app";
import { SpendingTrend } from "@/components/charts";
import { FundCard } from "@/components/funds/FundCard";
import { FundDeck } from "@/components/home/FundDeck";
import { FundShare } from "@/components/home/FundShare";
import { HomeHero } from "@/components/home/HomeHero";
import { NetPosition } from "@/components/home/NetPosition";
import { PeopleLedger } from "@/components/home/PeopleLedger";
import { RecentActivity } from "@/components/home/RecentActivity";
import { AppVersion } from "@/components/layout/AppVersion";
import { ProfileSheet } from "@/components/layout/ProfileSheet";
import { DashboardSkeleton } from "@/components/skeletons/DashboardSkeleton";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import { useApp } from "@/context/AppContext";
import { useMediaQuery } from "@/hooks/use-media-query";
import { useHomeData } from "@/hooks/useHomeData";
import { useOverview } from "@/hooks/useOverview";

function Panel({ title, children, className }: { title: string; children: React.ReactNode; className?: string }) {
  return (
    <section className={cn("min-w-0", className)}>
      <SectionTitle>{title}</SectionTitle>
      {/* overflow-x-auto: if something inside is ever wider than the card it scrolls instead of pushing the page */}
      <div className="overflow-x-auto overscroll-x-contain rounded-3xl bg-card p-4 shadow-soft">{children}</div>
    </section>
  );
}

export default function Dashboard() {
  const { currentUser, funds, hasInitiallyLoaded } = useApp();
  const [searchTerm, setSearchTerm] = useState("");
  const [searchOpen, setSearchOpen] = useState(false);
  const { overview } = useOverview();
  useHomeData();
  useEffect(() => {
    // one coin rattle per session when the signed-in home first shows (sounds after the first tap, per autoplay rules)
    if (!currentUser || sessionStorage.getItem("detuitra.coin") === "1") return;
    sessionStorage.setItem("detuitra.coin", "1");
    feedback.coin();
  }, [currentUser]);
  const wide = useMediaQuery("(min-width: 768px)");

  const peopleCount = useMemo(() => new Set(funds.flatMap((f) => f.members || [])).size, [funds]);
  const filteredFunds = useMemo(() => {
    const q = searchTerm.toLowerCase();
    // most recently active first: latest transaction, else the fund's own last update / creation
    const lastAt = new Map((overview?.funds ?? []).map((x) => [x.fund.id, x.lastAt ?? 0]));
    const activity = (f: (typeof funds)[number]) => Math.max(lastAt.get(f.id) ?? 0, f.updatedAt ?? f.createdAt ?? 0);
    return funds
      .filter((f) => f.name.toLowerCase().includes(q) || f.description.toLowerCase().includes(q))
      .sort((x, y) => activity(y) - activity(x));
  }, [funds, searchTerm, overview]);

  // Skeleton only while there is nothing to show yet; background refreshes never replace visible content.
  if (!hasInitiallyLoaded) return <DashboardSkeleton />;

  const firstName = (currentUser?.displayName || "").trim().split(/\s+/).slice(-1)[0];
  const hasFunds = funds.length > 0;
  const search = funds.length > 4 && (
    <IconButton tone="soft" className="h-9 w-9" aria-label="Tìm quỹ" onClick={() => { setSearchOpen((o) => !o); setSearchTerm(""); }}>
      {searchOpen ? <XIcon /> : <SearchIcon />}
    </IconButton>
  );
  const searchBox = searchOpen && <Input autoFocus placeholder="Tìm quỹ..." className="mb-4" value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} />;

  return (
    <div className="animate-in fade-in-0 duration-200">
      <div className="mb-5 flex items-center justify-between md:mb-6 short:hidden">
        <div>
          <p className="text-sm text-muted-foreground">Xin chào 👋</p>
          <h1 className="text-[28px] font-semibold leading-tight md:text-4xl">{firstName || "bạn"}</h1>
        </div>
        <ProfileSheet>
          <button type="button" aria-label="Tài khoản" className="press rounded-full outline-none focus-visible:ring-2 focus-visible:ring-ring/40 md:hidden">
            <Avatar className="h-11 w-11">
              <AvatarImage src={currentUser?.photoURL} alt={currentUser?.displayName} />
              <AvatarFallback className="bg-tint-blue font-semibold">{(currentUser?.displayName || "?").charAt(0).toUpperCase()}</AvatarFallback>
            </Avatar>
          </button>
        </ProfileSheet>
      </div>

      <div className="md:grid md:grid-cols-[minmax(320px,400px)_minmax(0,1fr)] md:items-start md:gap-6 lg:gap-8">
        {/* Left pane: hero + funds (list on wide screens, deck on phones) */}
        <div className="md:sticky md:top-4 md:max-h-[calc(100dvh-2rem)] md:overflow-y-auto md:pb-2 md:no-scrollbar">
          <div className={hasFunds ? "short:hidden" : undefined}><HomeHero fundCount={funds.length} peopleCount={peopleCount} /></div>

          {hasFunds && (
            <>
              {!wide && <div className="mb-8"><NetPosition overview={overview} /></div>}
              <SectionTitle action={search}>Quỹ của bạn</SectionTitle>
              {searchBox}
              {wide ? (
                <div className="grid gap-3">
                  {filteredFunds.map((f) => <FundCard key={f.id} fund={f} summary={overview?.funds.find((s) => s.fund.id === f.id)} />)}
                </div>
              ) : (
                <FundDeck funds={filteredFunds} summaries={overview?.funds} />
              )}
              {filteredFunds.length === 0 && <p className="rounded-3xl bg-card p-8 text-center text-sm text-muted-foreground shadow-soft">Không có quỹ nào khớp "{searchTerm}"</p>}
            </>
          )}
        </div>

        {/* Right pane: insights */}
        {hasFunds && (
          <div className="mt-8 space-y-6 md:mt-0">
            {wide && <NetPosition overview={overview} />}
            <Panel title="Ai nợ ai">{overview ? <PeopleLedger people={overview.people} /> : <Skeleton className="h-28 rounded-2xl" />}</Panel>
            <Panel title="Chi tiêu theo thời gian">{overview ? <SpendingTrend buckets={overview.buckets} /> : <Skeleton className="h-56 rounded-2xl" />}</Panel>
            <div className="grid gap-6 lg:grid-cols-2 [&>*]:min-w-0">
              <Panel title="Tiền đi đâu">{overview ? <FundShare funds={overview.funds} spent={overview.spent} /> : <Skeleton className="h-48 rounded-2xl" />}</Panel>
              <Panel title="Gần đây">{overview ? <RecentActivity transactions={overview.recent} funds={funds} /> : <Skeleton className="h-48 rounded-2xl" />}</Panel>
            </div>
          </div>
        )}
      </div>

      <AppVersion className="mt-12" />
    </div>
  );
}
