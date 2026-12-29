import { useState, type ReactNode } from "react";
import { Bell, CreditCard, LogOut } from "lucide-react";
import { toast } from "sonner";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { BankAccountButton } from "@/components/profile/BankAccountButton";
import { ListRow } from "@/components/app";
import { AppVersion } from "./AppVersion";
import { useApp } from "@/context/AppContext";
import { isPushNotificationPermitted, sendTestPushNotification } from "@/utils/pwaUtils";

/** Account sheet: profile, bank account (for QR payments), notifications check, sign out, build version. */
export function ProfileSheet({ children }: { children: ReactNode }) {
  const { currentUser, logout } = useApp();
  const [open, setOpen] = useState(false);

  const testNotification = async () => {
    if (!(await isPushNotificationPermitted())) {
      toast.error("Hãy bật thông báo cho ứng dụng trong cài đặt trình duyệt trước");
      return;
    }
    if (await sendTestPushNotification()) toast.success("Đã gửi thông báo thử");
  };

  if (!currentUser) return null;
  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>{children}</SheetTrigger>
      <SheetContent>
        <SheetHeader className="mb-5 flex-row items-center gap-4 space-y-0">
          <Avatar className="h-14 w-14">
            <AvatarImage src={currentUser.photoURL} alt={currentUser.displayName} />
            <AvatarFallback className="bg-tint-blue text-lg font-semibold">{currentUser.displayName.charAt(0).toUpperCase()}</AvatarFallback>
          </Avatar>
          <div className="min-w-0">
            <SheetTitle className="truncate">{currentUser.displayName}</SheetTitle>
            <p className="truncate text-sm text-muted-foreground">{currentUser.email}</p>
          </div>
        </SheetHeader>

        <div className="space-y-2">
          <BankAccountButton trigger={<ListRow icon={<CreditCard />} label="Tài khoản ngân hàng" hint="Dùng để tạo mã QR nhận tiền" />} />
          <ListRow icon={<Bell />} label="Thử thông báo" hint="Kiểm tra thông báo đẩy trên thiết bị này" onClick={testNotification} />
          <ListRow
            icon={<LogOut />}
            label="Đăng xuất"
            danger
            onClick={async () => {
              setOpen(false);
              try { await logout(); } catch (e) { console.error("Logout error:", e); }
            }}
          />
        </div>

        <AppVersion className="mt-8" />
      </SheetContent>
    </Sheet>
  );
}
