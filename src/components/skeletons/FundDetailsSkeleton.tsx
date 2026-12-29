const Block = ({ className }: { className: string }) => <div className={`animate-pulse bg-foreground/[0.07] ${className}`} />;

/** Mirrors the fund page: top bar, balance hero, action row, tabs, list rows. */
export function FundDetailsSkeleton() {
  return (
    <div aria-busy="true" aria-label="Đang tải">
      <div className="mb-5 flex items-center justify-between">
        <Block className="h-11 w-11 rounded-full" />
        <Block className="h-5 w-32 rounded-lg" />
        <Block className="h-11 w-11 rounded-full" />
      </div>
      <Block className="mb-4 h-[172px] rounded-[28px]" />
      <div className="mb-6 grid grid-cols-4 gap-2">
        {[0, 1, 2, 3].map((i) => <Block key={i} className="h-[78px] rounded-2xl" />)}
      </div>
      <div className="mb-4 flex gap-2">
        {[0, 1, 2, 3].map((i) => <Block key={i} className="h-10 w-24 rounded-full" />)}
      </div>
      <div className="space-y-2">
        {[0, 1, 2, 3, 4].map((i) => <Block key={i} className="h-[72px] rounded-2xl" />)}
      </div>
    </div>
  );
}
