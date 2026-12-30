import { useState } from "react";
import { Bell, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { requestPushPermission, sendTestPushNotification } from "@/utils/pwaUtils";

interface Props {
  /** called after the person answered or dismissed */
  onClose: () => void;
}

/** A slim, dismissible pill (not a modal card): one line of text and two buttons, so it never covers the content. */
export function NotificationPermission({ onClose }: Readonly<Props>) {
  const [busy, setBusy] = useState(false);

  const enable = async () => {
    setBusy(true);
    try {
      if (await requestPushPermission()) setTimeout(() => sendTestPushNotification(), 800);
    } catch (e) {
      console.error("Error requesting permission:", e);
    } finally {
      setBusy(false);
      onClose();
    }
  };

  return (
    <div role="status" className="pointer-events-auto flex items-center gap-3 rounded-full bg-card py-2 pl-4 pr-2 shadow-float animate-in fade-in-50 slide-in-from-top-3 duration-300">
      <Bell className="h-4 w-4 shrink-0 text-primary" aria-hidden />
      <p className="min-w-0 flex-1 text-[13px] font-medium leading-snug">Nhận thông báo khi có giao dịch mới?</p>
      <Button size="sm" className="h-8 shrink-0 rounded-full px-4" onClick={enable} disabled={busy}>Bật</Button>
      <button type="button" aria-label="Để sau" onClick={onClose} className="press grid h-8 w-8 shrink-0 place-items-center rounded-full text-muted-foreground hover:bg-secondary">
        <X className="h-4 w-4" />
      </button>
    </div>
  );
}
