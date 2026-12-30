import { useState } from "react";
import { QrCode } from "lucide-react";
import { Button } from "@/components/ui/button";
import { BankAccountButton } from "@/components/profile/BankAccountButton";
import { QRCodeDisplay } from "@/components/profile/QRCodeDisplay";
import { ReturnMoneyButton } from "@/components/transactions/ReturnMoneyButton";
import { useApp } from "@/context/AppContext";
import type { Fund } from "@/types";

interface Props {
  fund: Fund;
  from: string;
  to: string;
  amount: number;
  balances: { userId: string; amount: number }[];
  toName: string;
}

/** Quick actions under a suggested transfer: pay the person (or show their QR) when I owe, show my own QR when I am owed. */
export function SettleActions({ fund, from, to, amount, balances, toName }: Readonly<Props>) {
  const { currentUser, getUserById } = useApp();
  const [qrFor, setQrFor] = useState<"them" | "me" | null>(null);
  const me = currentUser;
  if (!me || (from !== me.id && to !== me.id)) return null;

  const iPay = from === me.id;
  const target = getUserById(iPay ? to : me.id);
  const hasQr = !!target?.bankAccount;
  const desc = iPay ? `Trả tiền cho ${toName}` : `Tiền ${fund.name}`;

  return (
    <div className="mt-2 flex flex-wrap items-center gap-2">
      {iPay && (
        <ReturnMoneyButton
          fund={fund} fundBalanceData={balances} defaultUserId={to} defaultAmount={amount}
          trigger={<Button size="sm" className="h-9 rounded-full px-4">Trả tiền cho {toName}</Button>}
        />
      )}
      {hasQr && (
        <Button size="sm" variant="outline" className="h-9 gap-1.5 rounded-full bg-background px-3" onClick={() => setQrFor(iPay ? "them" : "me")}>
          <QrCode className="h-4 w-4" /> {iPay ? "Xem QR" : "QR của tôi"}
        </Button>
      )}
      {!hasQr && iPay && <p className="basis-full text-xs text-muted-foreground">{toName} chưa thêm số tài khoản nên chưa có QR. Nút trên mở màn Trả tiền để bạn chỉnh số tiền; chỉ ghi nhận khi bạn bấm xác nhận.</p>}
      {!hasQr && !iPay && (
        <BankAccountButton trigger={<Button size="sm" variant="outline" className="h-9 gap-1.5 rounded-full bg-background px-3"><QrCode className="h-4 w-4" /> Thêm STK để nhận tiền</Button>} />
      )}
      {target && hasQr && qrFor && (
        <QRCodeDisplay user={target} amount={Math.round(amount)} description={desc} isOpen payer={iPay} onClose={() => setQrFor(null)} />
      )}
    </div>
  );
}
