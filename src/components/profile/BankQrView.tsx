import { useEffect, useState } from "react";
import { Copy, Loader2, QrCode } from "lucide-react";
import { toast } from "sonner";
import { generateQRCodeUrl } from "@/services/bankService";
import { cn, formatNumberWithSeparators } from "@/lib/utils";
import type { User } from "@/types";

export const copyText = async (text: string, label: string) => {
  try {
    await navigator.clipboard.writeText(text);
    toast.success(`Đã sao chép ${label}`);
  } catch {
    toast.error("Không sao chép được");
  }
};

export const qrUrlFor = (user: User, amount?: number, description?: string) => {
  const b = user.bankAccount!;
  return generateQRCodeUrl(b.bankCode, b.accountNumber, amount, description, b.accountName || user.displayName, "qr_only");
};

/** One label/value line; the value wraps (never overflows) and the whole row copies on tap. */
function Row({ label, value, mono, strong }: Readonly<{ label: string; value: string; mono?: boolean; strong?: boolean }>) {
  return (
    <button type="button" onClick={() => copyText(value, label.toLowerCase())} className="press flex w-full items-center gap-3 rounded-2xl px-3 py-2.5 text-left hover:bg-secondary/60">
      <span className="min-w-0 flex-1">
        <span className="block text-xs text-muted-foreground">{label}</span>
        <span className={cn("block break-words text-[15px] leading-snug", mono && "font-mono tracking-wide", strong ? "font-bold" : "font-medium")}>{value}</span>
      </span>
      <Copy className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden />
    </button>
  );
}

interface Props {
  user: User;
  amount?: number;
  description?: string;
  /** smaller QR for places that already have a lot on screen */
  compact?: boolean;
}

/**
 * The transfer QR and the account details, as one calm card: the QR sits in a fixed square (never stretches or overlaps
 * what follows), details are tap-to-copy rows.
 */
export function BankQrView({ user, amount, description, compact }: Readonly<Props>) {
  const bank = user.bankAccount;
  const [state, setState] = useState<"loading" | "ok" | "error">("loading");
  const url = bank ? qrUrlFor(user, amount, description) : "";
  useEffect(() => setState("loading"), [url]);
  if (!bank) return null;

  return (
    <div className="space-y-3">
      <div className={cn("mx-auto aspect-square w-full overflow-hidden rounded-[24px] bg-white p-3 shadow-soft", compact ? "max-w-[200px]" : "max-w-[260px]")}>
        <div className="relative h-full w-full">
          {state !== "ok" && (
            <div className="absolute inset-0 grid place-items-center text-muted-foreground">
              {state === "loading" ? <Loader2 className="h-6 w-6 animate-spin" /> : <span className="flex flex-col items-center gap-1 text-center text-xs"><QrCode className="h-8 w-8" />Không tải được QR.<br />Dùng số tài khoản bên dưới.</span>}
            </div>
          )}
          <img
            src={url} alt="Mã QR chuyển tiền" draggable={false}
            className={cn("h-full w-full object-contain transition-opacity duration-300", state === "ok" ? "opacity-100" : "opacity-0")}
            onLoad={() => setState("ok")} onError={() => setState("error")}
          />
        </div>
      </div>

      <div className="rounded-[24px] bg-card p-1.5 shadow-soft">
        {Boolean(amount) && <Row label="Số tiền" value={`${formatNumberWithSeparators(String(amount))} đ`} strong />}
        <Row label="Ngân hàng" value={bank.bankName} />
        <Row label="Số tài khoản" value={bank.accountNumber} mono strong />
        <Row label="Chủ tài khoản" value={bank.accountName || user.displayName} />
        {description && <Row label="Nội dung" value={description} />}
      </div>
    </div>
  );
}
