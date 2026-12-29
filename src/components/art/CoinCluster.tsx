import { cn } from "@/lib/utils";
import { Coin } from "./Coin";
import { Sparkle } from "./Sparkle";

/** Floating trio of coins + twinkles: the app's hero illustration. Motion is transform-only (cheap). */
export function CoinCluster({ className, scale = 1 }: { className?: string; scale?: number }) {
  return (
    <div className={cn("relative", className)} style={{ width: 200 * scale, height: 190 * scale }} aria-hidden>
      <Coin size={104 * scale} className="fx-bob absolute left-[34%] top-0 -rotate-6" />
      <Coin size={84 * scale} symbol="$" className="fx-bob absolute left-0 top-[36%] rotate-12 [animation-delay:-.6s]" />
      <Coin size={70 * scale} symbol="€" className="fx-bob absolute bottom-0 right-0 -rotate-12 [animation-delay:-1.2s]" />
      <Sparkle size={22 * scale} className="fx-sparkle absolute right-[6%] top-[6%] text-white [--d:3s]" />
      <Sparkle size={14 * scale} className="fx-sparkle absolute left-[4%] top-[8%] text-white [--d:4.4s]" />
      <Sparkle size={16 * scale} className="fx-sparkle absolute bottom-[10%] left-[30%] text-white [--d:3.6s]" />
    </div>
  );
}
