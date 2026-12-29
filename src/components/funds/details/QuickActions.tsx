import { CreditCard, Sparkles, Wallet } from "lucide-react";
import { AiTransactionButton } from "@/components/ai/AiTransactionButton";
import { BankAccountButton } from "@/components/profile/BankAccountButton";
import { ReturnMoneyButton } from "@/components/transactions/ReturnMoneyButton";
import type { Fund } from "@/types";

const tile =
  "press flex h-[76px] w-full flex-col items-center justify-center gap-1.5 rounded-2xl bg-card text-[13px] font-medium shadow-soft outline-none focus-visible:ring-2 focus-visible:ring-ring/40 [&_svg]:h-5 [&_svg]:w-5";

/** Secondary actions as equal tiles. Each feature component owns its sheet; we only supply the trigger. */
export function QuickActions({ fund }: { fund: Fund }) {
  return (
    <div className="grid grid-cols-3 gap-2">
      <ReturnMoneyButton fund={fund} trigger={<button className={tile}><Wallet />Trả tiền</button>} />
      <AiTransactionButton fund={fund} trigger={<button className={tile}><Sparkles />Trợ lý AI</button>} />
      <BankAccountButton trigger={<button className={tile}><CreditCard />STK của tôi</button>} />
    </div>
  );
}
