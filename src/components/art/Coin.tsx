import { useId } from "react";

interface CoinProps {
  size?: number;
  /** glyph on the coin face */
  symbol?: string;
  className?: string;
}

/**
 * A glossy 3D-style coin drawn as layered SVG (edge, face, inner ring, specular highlight, drop shadow).
 * Pure vector: crisp at any size, no image requests.
 */
export function Coin({ size = 96, symbol = "₫", className }: CoinProps) {
  const id = useId().replace(/:/g, "");
  return (
    <svg width={size} height={size * 1.08} viewBox="0 0 120 130" className={className} aria-hidden>
      <defs>
        <linearGradient id={`${id}f`} x1="0.1" y1="0" x2="0.9" y2="1">
          <stop offset="0" stopColor="#FFF3B0" />
          <stop offset="0.5" stopColor="#FFC93C" />
          <stop offset="1" stopColor="#F29E0C" />
        </linearGradient>
        <linearGradient id={`${id}e`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#C27800" />
          <stop offset="0.45" stopColor="#F2AB1E" />
          <stop offset="1" stopColor="#B06A00" />
        </linearGradient>
        <radialGradient id={`${id}s`} cx="0.3" cy="0.2" r="0.7">
          <stop offset="0" stopColor="#fff" stopOpacity="0.9" />
          <stop offset="1" stopColor="#fff" stopOpacity="0" />
        </radialGradient>
        <clipPath id={`${id}c`}><ellipse cx="60" cy="54" rx="46" ry="42" /></clipPath>
        <filter id={`${id}b`} x="-20%" y="-50%" width="140%" height="200%"><feGaussianBlur stdDeviation="3.5" /></filter>
      </defs>
      <ellipse cx="62" cy="120" rx="40" ry="6.5" fill="#1a1200" opacity="0.22" filter={`url(#${id}b)`} />
      {/* edge (thickness) */}
      <ellipse cx="60" cy="70" rx="46" ry="42" fill={`url(#${id}e)`} />
      <rect x="14" y="54" width="92" height="16" fill={`url(#${id}e)`} />
      {/* face */}
      <ellipse cx="60" cy="54" rx="46" ry="42" fill={`url(#${id}f)`} />
      <ellipse cx="60" cy="54" rx="37" ry="33" fill="none" stroke="#D98A06" strokeOpacity="0.45" strokeWidth="2" />
      <ellipse cx="60" cy="54" rx="37" ry="33" fill="none" stroke="#fff" strokeOpacity="0.5" strokeWidth="1" transform="translate(0 1.5)" />
      <text x="60" y="54" textAnchor="middle" dominantBaseline="central" fontSize="46" fontWeight="800" fill="#B86E00" fillOpacity="0.9" transform="translate(0 1.5) scale(1 0.9)" style={{ transformOrigin: "60px 54px" }}>{symbol}</text>
      <text x="60" y="52.5" textAnchor="middle" dominantBaseline="central" fontSize="46" fontWeight="800" fill="#FFE9A3" transform="scale(1 0.9)" style={{ transformOrigin: "60px 54px" }}>{symbol}</text>
      <g clipPath={`url(#${id}c)`}>
        <ellipse cx="42" cy="32" rx="40" ry="20" fill={`url(#${id}s)`} />
      </g>
    </svg>
  );
}
