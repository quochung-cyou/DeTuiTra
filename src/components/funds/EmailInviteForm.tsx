import { useState, type FormEvent } from "react";
import { Loader2, Mail, Share2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useApp } from "@/context/AppContext";
import { inviteEmailToFund } from "@/firebase/userInviteService";
import type { Fund } from "@/types";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** Invite by exact e-mail only (no directory search): add an existing user, or leave a pending invite for a new one. */
export function EmailInviteForm({ fund }: Readonly<{ fund: Fund }>) {
  const { currentUser, findUserByEmail, addMemberByEmail } = useApp();
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notFound, setNotFound] = useState<string | null>(null);

  const invite = async (e: FormEvent) => {
    e.preventDefault();
    const value = email.trim().toLowerCase();
    setError(null);
    setNotFound(null);
    if (!EMAIL_RE.test(value)) return setError("Email không hợp lệ");
    if (value === currentUser?.email.toLowerCase()) return setError("Đó là email của bạn");

    setBusy(true);
    try {
      const existing = await findUserByEmail(value);
      if (!existing) {
        // best effort: if invites are not available yet the share prompt below still works
        await inviteEmailToFund(fund.id, value).catch((err) => console.warn("invite not saved", err));
        setNotFound(value);
        return;
      }
      if (fund.members.includes(existing.id)) return setError(`${existing.displayName} đã ở trong quỹ này`);
      if (await addMemberByEmail(fund.id, value)) setEmail("");
    } catch (err) {
      console.error("Error inviting member:", err);
      toast.error("Không thể thêm thành viên");
    } finally {
      setBusy(false);
    }
  };

  const shareApp = async () => {
    const data = { title: "Để Tui Trả", text: `Mình đang dùng Để Tui Trả để chia tiền quỹ "${fund.name}". Đăng ký bằng email ${notFound} rồi báo mình thêm bạn vào quỹ nhé!`, url: window.location.origin };
    try {
      if (navigator.share) await navigator.share(data);
      else {
        await navigator.clipboard.writeText(`${data.text} ${data.url}`);
        toast.success("Đã sao chép lời mời");
      }
    } catch { /* user cancelled */ }
  };

  return (
    <form onSubmit={invite} className="mb-6 rounded-[24px] bg-card p-4 shadow-soft">
      <label htmlFor="invite-email" className="mb-2 block text-sm font-semibold">Mời bằng email</label>
      <div className="flex gap-2">
        <div className="relative flex-1">
          <Mail className="pointer-events-none absolute left-4 top-1/2 h-[18px] w-[18px] -translate-y-1/2 text-muted-foreground" />
          <Input
            id="invite-email" type="email" inputMode="email" autoComplete="off" autoCapitalize="none" placeholder="ten@email.com"
            className={`pl-11 ${error ? "border-destructive/50 bg-destructive/5" : ""}`}
            value={email} onChange={(e) => { setEmail(e.target.value); setError(null); setNotFound(null); }}
          />
        </div>
        <Button type="submit" size="lg" className="h-12 px-6" disabled={!email.trim() || busy}>{busy ? <Loader2 className="animate-spin" /> : "Mời"}</Button>
      </div>
      {error && <p className="mt-2 text-sm text-destructive">{error}</p>}
      {notFound && (
        <div className="mt-3 rounded-2xl bg-tint-yellow/40 p-4">
          <p className="text-sm font-medium">Chưa có tài khoản với {notFound}</p>
          <p className="mt-1 text-sm text-muted-foreground">Mình đã lưu lời mời: khi họ đăng ký hoặc đăng nhập bằng đúng email này, họ sẽ tự vào quỹ. Bạn có thể nhắn họ để biết.</p>
          <Button type="button" size="sm" variant="ink" className="mt-3" onClick={shareApp}><Share2 /> Gửi lời mời</Button>
        </div>
      )}
    </form>
  );
}
