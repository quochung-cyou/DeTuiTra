import { QrCode } from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { formatNumberWithSeparators } from "@/lib/utils";
import type { User } from "@/types";

const Line = ({ user, suffix, value, tone }: { user?: User | null; suffix?: string; value: string; tone: string }) => (
  <div className="flex items-center gap-3">
    <Avatar className="h-9 w-9 shrink-0">
      <AvatarImage src={user?.photoURL} alt={user?.displayName} />
      <AvatarFallback className="bg-tint-blue text-sm font-semibold">{user?.displayName?.charAt(0)}</AvatarFallback>
    </Avatar>
    <span className="min-w-0 flex-1 break-words text-[15px] font-medium leading-snug">{user?.displayName}{suffix}</span>
    <span className={`shrink-0 whitespace-nowrap text-[15px] font-semibold num ${tone}`}>{value}</span>
  </div>
);

interface Props {
  to: User;
  me?: User | null;
  amount: string;
  onShowQR: () => void;
}

/** What will be recorded (they are credited, I am debited) and, when they have a bank account, one tap to the QR. */
export function ReturnSummary({ to, me, amount, onShowQR }: Props) {
  const text = formatNumberWithSeparators(amount);
  const bank = to.bankAccount;
  return (
    <div className="space-y-3 rounded-[24px] bg-card p-4 shadow-soft">
      <h3 className="text-sm font-semibold text-muted-foreground">Sẽ ghi lại</h3>
      <Line user={to} value={`−${text}`} tone="text-destructive" />
      <Line user={me} suffix=" (bạn)" value={`+${text}`} tone="text-success" />

      {!bank && (
        <p className="border-t pt-3 text-[13px] leading-snug text-muted-foreground">
          {to.displayName} chưa thêm số tài khoản nên chưa có mã QR. Chuyển tiền bằng cách khác, rồi bấm nút Trả tiền ở dưới khi đã chuyển xong để ghi lại.
        </p>
      )}
      {bank && (
        <div className="space-y-3 border-t pt-3">
          <p className="text-[13px] leading-snug text-muted-foreground">
            {to.displayName} nhận tại <span className="font-medium text-foreground">{bank.bankName}</span> · <span className="font-mono">{bank.accountNumber}</span>
          </p>
          <Button type="button" variant="ink" className="w-full" onClick={onShowQR}><QrCode /> Xem mã QR chuyển tiền</Button>
        </div>
      )}
    </div>
  );
}
