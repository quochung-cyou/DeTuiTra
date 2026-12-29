import { useState, type ReactNode } from "react";
import { Bell, CreditCard, LogOut, Vibrate, Volume2 } from "lucide-react";
import { Switch } from "@/components/ui/switch";
import { useFeedbackSettings } from "@/hooks/useFeedbackSettings";
import { feedback } from "@/utils/feedback";
import { toast } from "sonner";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { BankAccountButton } from "@/components/profile/BankAccountButton";
import { ListRow } from "@/components/app";
import { Sparkle, Starburst } from "@/components/art";
import { AppVersion } from "./AppVersion";
import { useApp } from "@/context/AppContext";
import { isPushNotificationPermitted, sendTestPushNotification } from "@/utils/pwaUtils";

/** Account sheet: profile, bank account (for QR payments), notifications check, sign out, build version. */
export function ProfileSheet({ children }: { children: ReactNode }) {
  const { currentUser, logout } = useApp();
  const [open, setOpen] = useState(false);
  const fx = useFeedbackSettings();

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
        <SheetHeader className="relative isolate mb-5 flex-col items-center gap-3 space-y-0 overflow-hidden rounded-[28px] bg-gradient-to-br from-[#BFD0FF] to-[#8AA4FF] px-5 py-6 text-center text-[#10163A]">
          <Starburst className="pointer-events-none absolute -right-12 -top-12 -z-10 h-44 w-44 text-white/35" spikes={16} />
          <Sparkle size={16} className="fx-sparkle absolute left-6 top-5 text-white [--d:3.2s]" />
          <Avatar className="h-20 w-20 ring-4 ring-white/70">
            <AvatarImage src={currentUser.photoURL} alt={currentUser.displayName} />
            <AvatarFallback className="bg-card text-2xl font-bold">{currentUser.displayName.charAt(0).toUpperCase()}</AvatarFallback>
          </Avatar>
          <div className="min-w-0 max-w-full">
            <SheetTitle className="truncate text-xl font-extrabold">{currentUser.displayName}</SheetTitle>
            <p className="truncate text-sm font-medium text-black/55">{currentUser.email}</p>
          </div>
        </SheetHeader>

        <div className="space-y-2">
          <BankAccountButton trigger={<ListRow icon={<CreditCard />} label="Tài khoản ngân hàng" hint="Dùng để tạo mã QR nhận tiền" />} />
          <ListRow icon={<Bell />} label="Thử thông báo" hint="Kiểm tra thông báo đẩy trên thiết bị này" onClick={testNotification} />
          <ListRow
            icon={<Volume2 />}
            label="Âm thanh"
            hint="Tiếng nhỏ khi thêm giao dịch, bấm nút"
            aria-pressed={fx.sound}
            onClick={() => { fx.setSound(!fx.sound); if (!fx.sound) feedback.select(true); }}
            trailing={<Switch checked={fx.sound} tabIndex={-1} aria-hidden className="pointer-events-none" />}
          />
          {fx.canVibrate && (
            <ListRow
              icon={<Vibrate />}
              label="Rung"
              hint="Rung nhẹ khi thao tác trên điện thoại"
              aria-pressed={fx.haptics}
              onClick={() => fx.setHaptics(!fx.haptics)}
              trailing={<Switch checked={fx.haptics} tabIndex={-1} aria-hidden className="pointer-events-none" />}
            />
          )}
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
