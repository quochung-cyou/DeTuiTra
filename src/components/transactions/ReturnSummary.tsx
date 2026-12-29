import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { formatNumberWithSeparators } from "@/lib/utils";
import { BankDeepLinkButton } from "@/components/profile/BankDeepLinkButton";
import type { User } from "@/types";

const Person = ({ user, suffix }: { user?: User | null; suffix?: string }) => (
  <div className="flex min-w-0 items-center gap-2">
    <Avatar className="h-6 w-6 shrink-0">
      <AvatarImage src={user?.photoURL} alt={user?.displayName} />
      <AvatarFallback>{user?.displayName?.charAt(0)}</AvatarFallback>
    </Avatar>
    <span className="min-w-0 break-words leading-snug">{user?.displayName}{suffix}</span>
  </div>
);

interface Props {
  to: User;
  me?: User | null;
  amount: string;
  onShowQR: () => void;
}

/** What will be recorded (they are credited, I am debited) and, when they have a bank account, how to pay. */
export function ReturnSummary({ to, me, amount, onShowQR }: Props) {
  const text = formatNumberWithSeparators(amount);
  const bank = to.bankAccount;
  return (
    <div className="space-y-3 rounded-lg border bg-muted/50 p-4">
      <h3 className="font-medium">Tóm tắt giao dịch:</h3>
      <div className="flex items-center justify-between gap-3">
        <Person user={to} />
        <span className="shrink-0 whitespace-nowrap font-medium text-rose-500">-{text}</span>
      </div>
      <div className="flex items-center justify-between gap-3">
        <Person user={me} suffix=" (bạn)" />
        <span className="shrink-0 whitespace-nowrap font-medium text-emerald-500">+{text}</span>
      </div>

      {bank && (
        <div className="space-y-3 border-t pt-3">
          <h4 className="text-sm font-medium">Thông tin chuyển khoản:</h4>
          <div className="space-y-2 rounded-lg border bg-white p-3 text-sm">
            <div className="flex justify-between gap-3"><span className="font-medium">Ngân hàng:</span><span>{bank.bankName}</span></div>
            <div className="flex justify-between gap-3"><span className="font-medium">Số TK:</span><span className="font-mono">{bank.accountNumber}</span></div>
            {bank.accountName && <div className="flex justify-between gap-3"><span className="font-medium">Tên TK:</span><span>{bank.accountName}</span></div>}
          </div>
          <Button variant="outline" className="w-full text-blue-600 hover:bg-blue-50 hover:text-blue-700" onClick={onShowQR}>Xem mã QR chuyển tiền</Button>
          <BankDeepLinkButton />
        </div>
      )}
    </div>
  );
}
