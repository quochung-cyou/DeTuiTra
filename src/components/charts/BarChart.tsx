import { useState } from "react";
import type { Point } from "@/utils/spendingStats";
import { compactVND, niceMax } from "./geometry";

const W = 340;
const H = 190;
const PAD = { l: 34, r: 6, t: 26, b: 24 };

/** Rounded pastel bars; tap/hover a bar to highlight it and see its value (the highlighted-bar pattern from the references). */
export function BarChart({ data, format = (n) => `${Math.round(n).toLocaleString("vi-VN")} ₫` }: { data: Point[]; format?: (n: number) => string }) {
  const maxIdx = data.reduce((m, d, i) => (d.value > data[m].value ? i : m), 0);
  const [sel, setSel] = useState<number | null>(null);
  const active = sel ?? (data.length ? maxIdx : -1);

  const max = niceMax(Math.max(...data.map((d) => d.value), 0));
  const iw = W - PAD.l - PAD.r;
  const ih = H - PAD.t - PAD.b;
  const slot = iw / Math.max(1, data.length);
  const bw = Math.min(26, slot * 0.62);

  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="w-full select-none" role="img" aria-label="Biểu đồ cột chi tiêu" onPointerLeave={() => setSel(null)}>
      <defs>
        <linearGradient id="bar-on" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#6D5BFF" /><stop offset="1" stopColor="hsl(240 86% 50%)" /></linearGradient>
        <linearGradient id="bar-off" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#D9D4FF" /><stop offset="1" stopColor="#E9E6FF" /></linearGradient>
      </defs>
      {[0, 0.5, 1].map((f) => (
        <g key={f}>
          <line x1={PAD.l} x2={W - PAD.r} y1={PAD.t + ih - ih * f} y2={PAD.t + ih - ih * f} stroke="currentColor" strokeOpacity="0.08" strokeDasharray="3 4" />
          <text x={PAD.l - 6} y={PAD.t + ih - ih * f + 3} textAnchor="end" fontSize="9" fill="currentColor" fillOpacity="0.45">{compactVND(max * f)}</text>
        </g>
      ))}
      {data.map((d, i) => {
        const h = Math.max(d.value > 0 ? 4 : 0, (d.value / max) * ih);
        const cx = PAD.l + slot * i + slot / 2;
        const on = i === active;
        return (
          <g key={i} onPointerEnter={() => setSel(i)} onPointerDown={() => setSel(i)} style={{ cursor: "pointer" }}>
            <rect x={cx - slot / 2} y={PAD.t} width={slot} height={ih + 4} fill="transparent" />
            <rect x={cx - bw / 2} y={PAD.t + ih - h} width={bw} height={h} rx={Math.min(8, bw / 2)} fill={on ? "url(#bar-on)" : "url(#bar-off)"} style={{ transition: "fill .15s" }} />
            <text x={cx} y={H - 7} textAnchor="middle" fontSize="9" fontWeight={on ? 700 : 400} fill="currentColor" fillOpacity={on ? 0.9 : 0.45}>{d.label}</text>
            {on && (
              <g transform={`translate(${Math.min(W - 54, Math.max(54, cx))} ${Math.max(12, PAD.t + ih - h - 16)})`}>
                <rect x="-50" y="-12" width="100" height="24" rx="12" fill="#15110A" />
                <text textAnchor="middle" y="4" fontSize="10.5" fontWeight="600" fill="#fff">{format(d.value)}</text>
              </g>
            )}
          </g>
        );
      })}
    </svg>
  );
}
