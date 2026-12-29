import { useId, useRef, useState } from "react";
import type { Point } from "@/utils/spendingStats";
import { ChartTip } from "./ChartTip";
import { compactVND, niceMax, smoothPath } from "./geometry";

const W = 340;
const H = 190;
const PAD0 = { l: 34, r: 18, t: 16, b: 24 };

/** Smooth gradient area chart with a scrubbable tooltip (touch or mouse), like the net-worth chart in the references. */
export function AreaChart({ data, compare, format = (n) => `${Math.round(n).toLocaleString("vi-VN")} ₫` }: { data: Point[]; compare?: Point[]; format?: (n: number) => string }) {
  const id = useId().replace(/:/g, "");
  const ref = useRef<SVGSVGElement>(null);
  const [hover, setHover] = useState<number | null>(null);

  const max = niceMax(Math.max(...data.map((d) => d.value), ...(compare ?? []).map((d) => d.value), 0));
  // the left gutter grows with the longest axis label (e.g. "1000tỷ") so it is never clipped
  const PAD = { ...PAD0, l: Math.max(PAD0.l, compactVND(max).length * 5.6 + 12) };
  const iw = W - PAD.l - PAD.r;
  const ih = H - PAD.t - PAD.b;
  const x = (i: number) => PAD.l + (data.length === 1 ? iw / 2 : (i / (data.length - 1)) * iw);
  const y = (v: number) => PAD.t + ih - (v / max) * ih;
  const pts = data.map((d, i) => ({ x: x(i), y: y(d.value) }));
  const line = smoothPath(pts);
  const cmpLine = compare && compare.length === data.length ? smoothPath(compare.map((d, i) => ({ x: x(i), y: y(d.value) }))) : "";
  const area = pts.length ? `${line} L${pts[pts.length - 1].x},${PAD.t + ih} L${pts[0].x},${PAD.t + ih} Z` : "";
  const active = hover ?? data.length - 1;

  const onMove = (e: React.PointerEvent) => {
    const r = ref.current?.getBoundingClientRect();
    if (!r || data.length === 0) return;
    const px = ((e.clientX - r.left) / r.width) * W;
    setHover(Math.max(0, Math.min(data.length - 1, Math.round(((px - PAD.l) / iw) * (data.length - 1)))));
  };

  const tickEvery = Math.max(1, Math.ceil(data.length / 5));
  const tip = data[active];
  const tipX = pts[active]?.x ?? 0;

  return (
    <svg
      ref={ref}
      viewBox={`0 0 ${W} ${H}`}
      className="mx-auto w-full max-w-[620px] touch-pan-y select-none"
      role="img"
      aria-label="Biểu đồ chi tiêu theo thời gian"
      onPointerMove={onMove}
      onPointerDown={onMove}
      onPointerLeave={() => setHover(null)}
    >
      <defs>
        <linearGradient id={`${id}a`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="hsl(240 86% 50%)" stopOpacity="0.28" />
          <stop offset="1" stopColor="hsl(240 86% 50%)" stopOpacity="0" />
        </linearGradient>
        <linearGradient id={`${id}l`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#8B5CF6" />
          <stop offset="1" stopColor="hsl(240 86% 50%)" />
        </linearGradient>
      </defs>
      {[0, 0.5, 1].map((f) => (
        <g key={f}>
          <line x1={PAD.l} x2={W - PAD.r} y1={y(max * f)} y2={y(max * f)} stroke="currentColor" strokeOpacity="0.08" strokeDasharray="3 4" />
          <text x={PAD.l - 6} y={y(max * f) + 3} textAnchor="end" fontSize="9" fill="currentColor" fillOpacity="0.45">{compactVND(max * f)}</text>
        </g>
      ))}
      {data.map((d, i) => (i % tickEvery === 0 || i === data.length - 1) && (
        <text key={i} x={x(i)} y={H - 6} textAnchor="middle" fontSize="9" fill="currentColor" fillOpacity="0.45">{d.label}</text>
      ))}
      {cmpLine && <path d={cmpLine} fill="none" stroke="currentColor" strokeOpacity="0.28" strokeWidth="1.8" strokeDasharray="4 4" strokeLinecap="round" />}
      <path d={area} fill={`url(#${id}a)`} />
      <path d={line} fill="none" stroke={`url(#${id}l)`} strokeWidth="2.5" strokeLinecap="round" />
      {tip && pts[active] && (
        <g>
          <line x1={tipX} x2={tipX} y1={PAD.t} y2={PAD.t + ih} stroke="hsl(240 86% 50%)" strokeOpacity="0.35" strokeDasharray="3 3" />
          <circle cx={tipX} cy={pts[active].y} r="5.5" fill="#fff" stroke="hsl(240 86% 50%)" strokeWidth="2.5" />
          <ChartTip x={tipX} y={Math.max(14, pts[active].y - 30)} text={`${tip.label} · ${format(tip.value)}`} chartWidth={W} />
        </g>
      )}
    </svg>
  );
}
