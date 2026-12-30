import { useState } from "react";
import { Download, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { BankDeepLinkButton } from "@/components/profile/BankDeepLinkButton";
import { BankQrView, qrUrlFor } from "@/components/profile/BankQrView";
import type { User } from "@/types";

interface Props {
  user: User;
  amount?: number;
  description?: string;
  isOpen: boolean;
  onClose: () => void;
  /** show "open my bank app" (only makes sense when I am the one paying) */
  payer?: boolean;
}

/** Bottom sheet with the transfer QR for `user`. Used both to pay someone and to show my own QR. */
export function QRCodeDisplay({ user, amount, description, isOpen, onClose, payer = true }: Readonly<Props>) {
  const [busy, setBusy] = useState(false);
  if (!user.bankAccount) return null;

  const download = async () => {
    setBusy(true);
    try {
      const res = await fetch(qrUrlFor(user, amount, description));
      if (!res.ok) throw new Error("bad response");
      const href = URL.createObjectURL(await res.blob());
      const a = Object.assign(document.createElement("a"), { href, download: `QR_${user.bankAccount!.accountNumber}.png` });
      document.body.appendChild(a); a.click(); a.remove();
      URL.revokeObjectURL(href);
      toast.success("Đã lưu mã QR");
    } catch {
      toast.error("Không tải được mã QR");
    } finally {
      setBusy(false);
    }
  };

  return (
    <Sheet open={isOpen} onOpenChange={(o) => !o && onClose()}>
      <SheetContent side="bottom" className="mx-auto sm:max-w-md sm:rounded-[28px] sm:bottom-6">
        <SheetHeader className="mb-4">
          <SheetTitle className="text-2xl font-extrabold tracking-tight">{payer ? `Chuyển cho ${user.displayName}` : "QR nhận tiền của tôi"}</SheetTitle>
          <SheetDescription>{payer ? "Quét mã bằng app ngân hàng, hoặc chạm vào dòng để sao chép." : "Cho người khác quét để chuyển tiền cho bạn."}</SheetDescription>
        </SheetHeader>
        <BankQrView user={user} amount={amount} description={description} />
        <div className="mt-4 flex flex-col gap-2">
          <Button type="button" variant="outline" className="w-full" onClick={download} disabled={busy}>
            {busy ? <Loader2 className="animate-spin" /> : <Download />} Lưu ảnh QR
          </Button>
          {payer && <BankDeepLinkButton />}
        </div>
      </SheetContent>
    </Sheet>
  );
}
