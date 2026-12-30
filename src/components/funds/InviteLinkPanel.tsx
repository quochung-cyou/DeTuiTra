import { useCallback, useEffect, useState } from "react";
import QRCode from "qrcode";
import { Copy, Link2, Loader2, Share2, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { useApp } from "@/context/AppContext";
import { cn } from "@/lib/utils";
import {
  createFundInvite, inviteUrl, listActiveInvites, revokeFundInvite, INVITE_DEFAULTS, type FundInvite,
} from "@/firebase/fundInviteService";
import type { Fund } from "@/types";

const fmtDate = (d: Date) => d.toLocaleDateString("vi-VN", { day: "2-digit", month: "2-digit" });

/** QR drawn on this device: the link (and its secret token) is never sent to a QR web service. */
function Qr({ text }: Readonly<{ text: string }>) {
  const [src, setSrc] = useState("");
  useEffect(() => { QRCode.toDataURL(text, { margin: 1, width: 360 }).then(setSrc).catch(() => setSrc("")); }, [text]);
  return src ? <img src={src} alt="Mã QR mời vào quỹ" className="mx-auto h-44 w-44 rounded-2xl bg-white p-2" /> : <div className="mx-auto h-44 w-44 rounded-2xl bg-muted" />;
}

/** Create / share / revoke invite links for a fund. Anyone with a link can join until it expires or runs out. */
export function InviteLinkPanel({ fund }: Readonly<{ fund: Fund }>) {
  const { currentUser } = useApp();
  const [links, setLinks] = useState<FundInvite[]>([]);
  const [busy, setBusy] = useState(false);

  const refresh = useCallback(() => listActiveInvites(fund.id).then(setLinks).catch(() => setLinks([])), [fund.id]);
  useEffect(() => { refresh(); }, [refresh]);

  const create = async () => {
    if (!currentUser) return;
    setBusy(true);
    try {
      const made = await createFundInvite(fund, currentUser);
      setLinks((l) => [made, ...l]);
    } catch (e) {
      console.error(e);
      toast.error("Không tạo được link");
    } finally {
      setBusy(false);
    }
  };

  const share = async (i: FundInvite) => {
    const url = inviteUrl(i.token);
    const data = { title: "Để Tui Trả", text: `Vào quỹ "${fund.name}" cùng mình trên Để Tui Trả:`, url };
    try {
      if (navigator.share) await navigator.share(data);
      else { await navigator.clipboard.writeText(url); toast.success("Đã sao chép link"); }
    } catch { /* cancelled */ }
  };

  const copy = (i: FundInvite) => navigator.clipboard.writeText(inviteUrl(i.token)).then(() => toast.success("Đã sao chép link"));
  const revoke = async (i: FundInvite) => {
    await revokeFundInvite(i.token).catch(() => toast.error("Không thu hồi được"));
    setLinks((l) => l.filter((x) => x.token !== i.token));
    toast.success("Đã thu hồi link");
  };

  return (
    <section className="mb-6 rounded-[24px] bg-card p-4 shadow-soft">
      <p className="text-sm font-semibold">Mời bằng link / mã QR</p>
      <p className="mt-1 text-[13px] text-muted-foreground">Ai mở link và đăng nhập đều vào được quỹ. Link hết hạn sau {INVITE_DEFAULTS.days} ngày hoặc {INVITE_DEFAULTS.maxUses} lượt, bạn có thể thu hồi bất cứ lúc nào.</p>
      <Button type="button" variant="ink" className="mt-3 w-full" onClick={create} disabled={busy}>
        {busy ? <Loader2 className="animate-spin" /> : <Link2 />} Tạo link mời mới
      </Button>
      <ul className="mt-3 space-y-3">
        {links.map((i, idx) => (
          <li key={i.token} className={cn("rounded-2xl bg-background p-3", idx === 0 && "ring-1 ring-border")}>
            {idx === 0 && <Qr text={inviteUrl(i.token)} />}
            <p className="mt-2 text-center text-xs text-muted-foreground">Còn {i.maxUses - i.uses}/{i.maxUses} lượt · hết hạn {fmtDate(i.expiresAt)}</p>
            <div className="mt-2 flex gap-2">
              <Button type="button" size="sm" className="flex-1" onClick={() => share(i)}><Share2 /> Chia sẻ</Button>
              <Button type="button" size="sm" variant="outline" aria-label="Sao chép link" onClick={() => copy(i)}><Copy /></Button>
              <Button type="button" size="sm" variant="outline" aria-label="Thu hồi link" className="text-destructive" onClick={() => revoke(i)}><Trash2 /></Button>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
