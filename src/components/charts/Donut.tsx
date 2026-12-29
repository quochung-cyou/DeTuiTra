import { arcPath } from "./geometry";

export interface Slice { key: string; value: number; color: [string, string] }

const R = 62;
const SW = 16;

/** Segmented donut with rounded caps + gradient strokes (the portfolio ring in the references). Centre content is passed as children. */
export function Donut({ slices, children }: { slices: Slice[]; children?: React.ReactNode }) {
  const total = slices.reduce((s, x) => s + x.value, 0);
  const gap = slices.length > 1 ? 0.09 : 0;
  let acc = 0;
  return (
    <div className="relative mx-auto aspect-square w-full max-w-[220px]">
      <svg viewBox="0 0 160 160" className="h-full w-full" role="img" aria-label="Biểu đồ tròn">
        <defs>
          {slices.map((s) => (
            <linearGradient key={s.key} id={`dn-${s.key}`} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor={s.color[0]} /><stop offset="1" stopColor={s.color[1]} /></linearGradient>
          ))}
        </defs>
        <circle cx="80" cy="80" r={R} fill="none" stroke="currentColor" strokeOpacity="0.07" strokeWidth={SW} />
        {total > 0 && slices.map((s) => {
          const frac = s.value / total;
          const a0 = acc * Math.PI * 2 + gap / 2;
          const a1 = (acc + frac) * Math.PI * 2 - gap / 2;
          acc += frac;
          if (a1 <= a0) return null;
          return <path key={s.key} d={arcPath(80, 80, R, a0, a1)} fill="none" stroke={`url(#dn-${s.key})`} strokeWidth={SW} strokeLinecap="round" />;
        })}
      </svg>
      <div className="absolute inset-[22%] grid min-w-0 place-items-center overflow-hidden text-center">{children}</div>
    </div>
  );
}
