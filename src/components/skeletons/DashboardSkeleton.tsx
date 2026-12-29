const Block = ({ className }: { className: string }) => <div className={`animate-pulse bg-foreground/[0.07] ${className}`} />;

/** Mirrors the Home layout (greeting, hero, fund rows) so nothing shifts when real content arrives. */
/** `framed` adds the page padding for use outside AppLayout (auth check / route chunk loading). */
export function DashboardSkeleton({ framed = false }: { framed?: boolean }) {
  return (
    <div className={framed ? "mx-auto w-full max-w-5xl px-4 pt-4 md:px-6 md:pt-8" : undefined} aria-busy="true" aria-label="Đang tải">
      <div className="mb-6 flex items-center justify-between md:mb-8">
        <div className="space-y-2">
          <Block className="h-3.5 w-20 rounded-full" />
          <Block className="h-8 w-40 rounded-xl" />
        </div>
        <Block className="h-11 w-11 rounded-full md:hidden" />
      </div>
      <Block className="mb-8 h-[188px] rounded-[28px]" />
      <Block className="mb-4 h-6 w-32 rounded-lg" />
      <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
        {[0, 1, 2].map((i) => (
          <Block key={i} className="h-[104px] rounded-3xl" />
        ))}
      </div>
    </div>
  );
}
