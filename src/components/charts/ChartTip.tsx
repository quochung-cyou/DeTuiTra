/** Dark pill tooltip for SVG charts: sized to its text and clamped inside the chart so it can never leave the box. */
export function ChartTip({ x, y, text, chartWidth }: { x: number; y: number; text: string; chartWidth: number }) {
  const width = Math.min(chartWidth - 8, text.length * 6.3 + 26);
  const cx = Math.min(chartWidth - width / 2 - 4, Math.max(width / 2 + 4, x));
  return (
    <g transform={`translate(${cx} ${y})`} pointerEvents="none">
      <rect x={-width / 2} y={-13} width={width} height={26} rx={13} fill="#15110A" />
      <text textAnchor="middle" y={4} fontSize="10.5" fontWeight="600" fill="#fff">{text}</text>
    </g>
  );
}
