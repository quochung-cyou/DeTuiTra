/** Four-point twinkle. Colour via `currentColor`; pair with the `fx-sparkle` class for a gentle pulse. */
export function Sparkle({ className, size = 20 }: { className?: string; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" className={className} aria-hidden fill="currentColor">
      <path d="M12 0c.9 6.6 4.6 10.3 12 12-7.4 1.7-11.100 5.400-12 12-.9-6.600-4.600-10.300-12-12C7.400 10.300 11.100 6.600 12 0z" />
    </svg>
  );
}
