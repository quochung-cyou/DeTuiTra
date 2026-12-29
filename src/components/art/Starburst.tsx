interface StarburstProps {
  /** number of spikes */
  spikes?: number;
  className?: string;
}

/** Radiating geometric burst (the pattern on the gold card in the reference). Colour via `currentColor`. */
export function Starburst({ spikes = 18, className }: StarburstProps) {
  const cx = 100;
  const cy = 100;
  const spike = (i: number) => {
    const a = (i / spikes) * Math.PI * 2;
    const half = (Math.PI * 2) / spikes / 2.6;
    const long = i % 2 === 0 ? 96 : 70;
    const p = (r: number, ang: number) => `${(cx + r * Math.cos(ang)).toFixed(1)},${(cy + r * Math.sin(ang)).toFixed(1)}`;
    return `${p(14, a - half)} ${p(long, a)} ${p(14, a + half)}`;
  };
  return (
    <svg viewBox="0 0 200 200" className={className} aria-hidden fill="currentColor">
      {Array.from({ length: spikes }, (_, i) => <polygon key={i} points={spike(i)} />)}
      <circle cx={cx} cy={cy} r="12" />
    </svg>
  );
}
