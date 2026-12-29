import { arcPath } from "./geometry";

/** Half-circle gauge 0-100 with a gradient arc (the "cash-flow health" dial in the references). */
export function Gauge({ value, label, caption }: { value: number; label: string; caption?: string }) {
  const v = Math.max(0, Math.min(100, value));
  const start = -Math.PI / 2;
  const end = start + (v / 100) * Math.PI;
  return (
    <div className="relative mx-auto w-full max-w-[260px]">
      <svg viewBox="0 0 200 112" className="w-full" role="img" aria-label={`${label}: ${Math.round(v)} trên 100`}>
        <defs>
          <linearGradient id="gauge-g" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#8B5CF6" /><stop offset="1" stopColor="hsl(240 86% 50%)" /></linearGradient>
        </defs>
        <path d={arcPath(100, 100, 78, start, Math.PI / 2)} fill="none" stroke="currentColor" strokeOpacity="0.08" strokeWidth="16" strokeLinecap="round" />
        {v > 0 && <path d={arcPath(100, 100, 78, start, Math.max(start + 0.01, end))} fill="none" stroke="url(#gauge-g)" strokeWidth="16" strokeLinecap="round" />}
      </svg>
      <div className="absolute inset-x-0 bottom-0 text-center">
        <p className="text-[34px] font-extrabold leading-none num">{Math.round(v)}<span className="text-base font-semibold text-muted-foreground">%</span></p>
        <p className="mt-1 text-xs font-medium text-muted-foreground">{caption ?? label}</p>
      </div>
    </div>
  );
}
