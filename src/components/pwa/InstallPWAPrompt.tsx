import { useState, useEffect } from 'react';
import { Download, Share, X } from "lucide-react";
import { Button } from "@/components/ui/button";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

const DISMISS_KEY = 'detuitra.installAsk';
const SNOOZE_MS = 14 * 86_400_000;
const isSnoozed = () => Date.now() - Number(localStorage.getItem(DISMISS_KEY) || 0) < SNOOZE_MS;
const isBusy = () => !!document.querySelector('[role=dialog][data-state=open]');

/**
 * "Install the app" as a slim pill near the bottom (never a full-screen overlay): Android gets one Cài button,
 * iOS gets the two-step hint. Hidden while a sheet is open, and snoozed for 14 days after "x".
 */
export function InstallPWAPrompt() {
  const [installPrompt, setInstallPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [wanted, setWanted] = useState(false);
  const [quiet, setQuiet] = useState(false);
  const [isIOSDevice, setIsIOSDevice] = useState(false);

  useEffect(() => {
    const isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent) && !(window as unknown as { MSStream?: unknown }).MSStream;
    setIsIOSDevice(isIOS);
    const installed = window.matchMedia('(display-mode: standalone)').matches || (window.navigator as unknown as { standalone?: boolean }).standalone === true;
    if (installed || isSnoozed()) return;

    const onPrompt = (e: Event) => {
      e.preventDefault();
      setInstallPrompt(e as BeforeInstallPromptEvent);
      setWanted(true);
    };
    window.addEventListener('beforeinstallprompt', onPrompt);
    if (isIOS) setWanted(true);
    return () => window.removeEventListener('beforeinstallprompt', onPrompt);
  }, []);

  // appear after a calm moment, and step aside whenever a sheet opens
  useEffect(() => {
    if (!wanted) return;
    const start = Date.now();
    const id = setInterval(() => setQuiet(Date.now() - start > 8000 && !isBusy()), 1000);
    return () => clearInterval(id);
  }, [wanted]);

  const dismiss = () => {
    localStorage.setItem(DISMISS_KEY, String(Date.now()));
    setWanted(false);
  };

  const install = async () => {
    if (!installPrompt) return;
    try {
      await installPrompt.prompt();
      await installPrompt.userChoice;
    } catch (error) {
      console.error('Lỗi trong quá trình cài đặt:', error);
    }
    setInstallPrompt(null);
    setWanted(false);
  };

  if (!wanted || !quiet) return null;
  if (!isIOSDevice && !installPrompt) return null;

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-[calc(5.5rem+env(safe-area-inset-bottom))] z-[40] mx-auto w-full max-w-md px-4">
      <div role="status" className="pointer-events-auto flex items-center gap-3 rounded-[24px] bg-foreground py-2.5 pl-4 pr-2 text-background shadow-float animate-in fade-in-50 slide-in-from-bottom-3 duration-300">
        {isIOSDevice ? <Share className="h-4 w-4 shrink-0" aria-hidden /> : <Download className="h-4 w-4 shrink-0" aria-hidden />}
        <p className="min-w-0 flex-1 text-[13px] leading-snug">
          {isIOSDevice ? <>Cài app: chạm <b>Chia sẻ</b> rồi <b>Thêm vào Màn hình chính</b>.</> : "Cài Để Tui Trả để mở nhanh, dùng cả khi mất mạng."}
        </p>
        {!isIOSDevice && <Button size="sm" variant="secondary" className="h-8 shrink-0 rounded-full px-4" onClick={install}>Cài</Button>}
        <button type="button" aria-label="Để sau" onClick={dismiss} className="press grid h-8 w-8 shrink-0 place-items-center rounded-full text-background/70 hover:bg-background/10">
          <X className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}
