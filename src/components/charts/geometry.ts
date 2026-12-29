/** Small pure helpers shared by the SVG charts. */

export interface XY { x: number; y: number }

/** Round a max value up to a "nice" number so axes end on friendly values. */
export function niceMax(max: number): number {
  if (max <= 0) return 1;
  const pow = 10 ** Math.floor(Math.log10(max));
  const n = max / pow;
  const step = n <= 1 ? 1 : n <= 2 ? 2 : n <= 5 ? 5 : 10;
  return step * pow;
}

/** Smooth line through points (monotone-ish cubic via Catmull-Rom -> Bezier). */
export function smoothPath(pts: XY[]): string {
  if (pts.length === 0) return "";
  if (pts.length === 1) return `M${pts[0].x},${pts[0].y}`;
  let d = `M${pts[0].x.toFixed(1)},${pts[0].y.toFixed(1)}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[i - 1] ?? pts[i];
    const p1 = pts[i];
    const p2 = pts[i + 1];
    const p3 = pts[i + 2] ?? p2;
    const t = 0.18;
    const c1 = { x: p1.x + (p2.x - p0.x) * t, y: p1.y + (p2.y - p0.y) * t };
    const c2 = { x: p2.x - (p3.x - p1.x) * t, y: p2.y - (p3.y - p1.y) * t };
    // keep control points inside the vertical range of the segment so the curve never dips below zero
    const lo = Math.min(p1.y, p2.y);
    const hi = Math.max(p1.y, p2.y);
    const cl = (y: number) => Math.min(hi, Math.max(lo, y));
    d += ` C${c1.x.toFixed(1)},${cl(c1.y).toFixed(1)} ${c2.x.toFixed(1)},${cl(c2.y).toFixed(1)} ${p2.x.toFixed(1)},${p2.y.toFixed(1)}`;
  }
  return d;
}

/** SVG arc path for a donut/gauge segment. Angles in radians, 0 = 12 o'clock, clockwise. */
export function arcPath(cx: number, cy: number, r: number, a0: number, a1: number): string {
  const p = (a: number) => ({ x: cx + r * Math.sin(a), y: cy - r * Math.cos(a) });
  const s = p(a0);
  const e = p(a1);
  const large = a1 - a0 > Math.PI ? 1 : 0;
  return `M${s.x.toFixed(2)},${s.y.toFixed(2)} A${r},${r} 0 ${large} 1 ${e.x.toFixed(2)},${e.y.toFixed(2)}`;
}

/** Compact VND for axis/tooltip text: 1,2tr / 350k / 12.000 */
export function compactVND(n: number): string {
  const a = Math.abs(n);
  if (a >= 1e9) return `${+(n / 1e9).toFixed(1)}tỷ`;
  if (a >= 1e6) return `${+(n / 1e6).toFixed(1)}tr`;
  if (a >= 1e3) return `${Math.round(n / 1e3)}k`;
  return String(Math.round(n));
}
