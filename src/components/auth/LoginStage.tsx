import { CoinCluster, CurrencyChips, Sparkle, Starburst, Wordmark } from "@/components/art";

/** Blue brand stage of the login screen: top block on phones, left pane on wide / landscape screens. */
export function LoginStage() {
  return (
    <div className="relative flex flex-1 flex-col items-center justify-center overflow-hidden bg-gradient-to-b from-[#3B3BFF] via-primary to-[#0A0AA8] px-6 pb-16 pt-14 text-center text-white md:bg-gradient-to-br md:pb-14 md:pt-14 short:bg-gradient-to-br short:py-4">
      <Starburst className="pointer-events-none absolute -right-24 -top-24 h-[22rem] w-[22rem] text-white/[0.08] md:-right-40 md:-top-40 md:h-[44rem] md:w-[44rem] short:-right-24 short:-top-24 short:h-[24rem] short:w-[24rem]" spikes={22} />
      <div aria-hidden className="pointer-events-none absolute -left-16 top-40 h-60 w-60 rounded-full bg-[#7B7BFF]/30 blur-3xl md:h-96 md:w-96" />
      <Sparkle size={26} className="fx-sparkle pointer-events-none absolute left-[12%] top-[18%] hidden text-white/70 [--d:3.4s] md:block short:hidden" />
      <Sparkle size={16} className="fx-sparkle pointer-events-none absolute bottom-[22%] right-[14%] hidden text-white/60 [--d:4.2s] md:block short:hidden" />
      <CurrencyChips size={40} className="fx-bob pointer-events-none absolute bottom-8 left-8 hidden md:flex short:hidden" />

      <div className="relative flex flex-col items-center">
        <CoinCluster scale={1.05} className="mb-6 md:my-6 md:mb-10 md:scale-125 short:-my-5 short:mb-0 short:scale-[.7]" />
        <h1 className="text-[44px] font-extrabold leading-none tracking-tight md:text-6xl short:text-4xl"><Wordmark text="Để Tui Trả" /></h1>
        <p className="sheet-up mt-3 max-w-[26ch] text-[15px] text-white/75 md:mt-5 md:text-lg short:mt-1.5 short:text-sm">Chia tiền nhóm gọn như một cái chạm.</p>
      </div>
    </div>
  );
}
