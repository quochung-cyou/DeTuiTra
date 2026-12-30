import { inviteEmailToFund } from "@/firebase/userService";
import { useMemo, useState, type FormEvent, type ReactNode } from "react";
import { Loader2, Mail, Share2, UserMinus } from "lucide-react";
import { toast } from "sonner";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription,
  AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Fund } from "@/types";
import { InviteLinkPanel } from "./InviteLinkPanel";
import { useApp } from "@/context/AppContext";
import { removeFundMember } from "@/firebase/fundService";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

interface Props {
  fund: Fund;
  children: ReactNode;
}

/**
 * Members of a fund. Adding is by exact e-mail only (no directory search / no browsing other users):
 * you must know the address of the person you are inviting.
 */
export function ManageMembersSheet({ fund, children }: Props) {
  const { funds, currentUser, getUserById, findUserByEmail, addMemberByEmail, loadUserFunds } = useApp();
  const [open, setOpen] = useState(false);
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notFound, setNotFound] = useState<string | null>(null);
  const [toRemove, setToRemove] = useState<string | null>(null);

  // Always read the live fund (realtime list) so adds/removes show up without reopening.
  const live = useMemo(() => funds.find((f) => f.id === fund.id) ?? fund, [funds, fund]);
  const members = useMemo(
    () => live.members.map((id) => getUserById(id) ?? { id, displayName: `Người dùng ${id.slice(0, 4)}`, email: "", photoURL: "" }),
    [live.members, getUserById],
  );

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
        await inviteEmailToFund(live.id, value).catch((e) => console.warn('invite not saved', e));
        setNotFound(value);
        return;
      }
      if (live.members.includes(existing.id)) return setError(`${existing.displayName} đã ở trong quỹ này`);
      if (await addMemberByEmail(live.id, value)) setEmail("");
    } catch (err) {
      console.error("Error inviting member:", err);
      toast.error("Không thể thêm thành viên");
    } finally {
      setBusy(false);
    }
  };

  const shareApp = async () => {
    const data = { title: "Để Tui Trả", text: `Mình đang dùng Để Tui Trả để chia tiền quỹ "${live.name}". Đăng ký bằng email ${notFound} rồi báo mình thêm bạn vào quỹ nhé!`, url: window.location.origin };
    try {
      if (navigator.share) await navigator.share(data);
      else {
        await navigator.clipboard.writeText(`${data.text} ${data.url}`);
        toast.success("Đã sao chép lời mời");
      }
    } catch { /* user cancelled */ }
  };

  const confirmRemove = async () => {
    if (!toRemove) return;
    setBusy(true);
    try {
      await removeFundMember(live.id, toRemove);
      if (currentUser) loadUserFunds(currentUser.id);
      toast.success("Đã xoá thành viên khỏi quỹ");
    } catch (err) {
      console.error("Error removing member:", err);
      toast.error("Không thể xoá thành viên");
    } finally {
      setBusy(false);
      setToRemove(null);
    }
  };

  return (
    <>
      <Sheet open={open} onOpenChange={setOpen}>
        <SheetTrigger asChild>{children}</SheetTrigger>
        <SheetContent>
          <SheetHeader className="mb-5">
            <SheetTitle className="text-2xl font-extrabold tracking-tight">Thành viên</SheetTitle>
            <SheetDescription>{members.length} người trong “{live.name}”</SheetDescription>
          </SheetHeader>

          <form onSubmit={invite} className="mb-6 rounded-[24px] bg-card p-4 shadow-soft">
            <label htmlFor="invite-email" className="mb-2 block text-sm font-semibold">Mời bằng email</label>
            <div className="flex gap-2">
              <div className="relative flex-1">
                <Mail className="pointer-events-none absolute left-4 top-1/2 h-[18px] w-[18px] -translate-y-1/2 text-muted-foreground" />
                <Input
                  id="invite-email"
                  type="email"
                  inputMode="email"
                  autoComplete="off"
                  autoCapitalize="none"
                  placeholder="ten@email.com"
                  className={`pl-11 ${error ? "border-destructive/50 bg-destructive/5" : ""}`}
                  value={email}
                  onChange={(e) => { setEmail(e.target.value); setError(null); setNotFound(null); }}
                />
              </div>
              <Button type="submit" size="lg" className="h-12 px-6" disabled={!email.trim() || busy}>
                {busy ? <Loader2 className="animate-spin" /> : "Mời"}
              </Button>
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

          <InviteLinkPanel fund={live} />

          <ul className="space-y-2">
            {members.map((m) => {
              const isMe = m.id === currentUser?.id;
              const isOwner = m.id === live.createdBy;
              return (
                <li key={m.id} className="flex items-center gap-3 rounded-[20px] bg-card px-3 py-2.5 shadow-soft">
                  <Avatar className="h-10 w-10">
                    <AvatarImage src={m.photoURL} alt={m.displayName} />
                    <AvatarFallback className="bg-tint-blue font-semibold">{m.displayName.charAt(0).toUpperCase()}</AvatarFallback>
                  </Avatar>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[15px] font-medium">
                      {m.displayName}
                      {isMe && <span className="ml-1.5 text-muted-foreground">(bạn)</span>}
                    </p>
                    <p className="truncate text-xs text-muted-foreground">
                      {isOwner && <span className="mr-1.5 rounded-full bg-foreground px-2 py-0.5 text-[10px] font-semibold text-background">Chủ quỹ</span>}
                      {m.email}
                    </p>
                  </div>
                  {!isMe && !isOwner && (
                    <button aria-label={`Xoá ${m.displayName}`} onClick={() => setToRemove(m.id)} className="press grid h-9 w-9 place-items-center rounded-full bg-destructive/10 text-destructive">
                      <UserMinus className="h-4 w-4" />
                    </button>
                  )}
                </li>
              );
            })}
          </ul>
        </SheetContent>
      </Sheet>

      <AlertDialog open={!!toRemove} onOpenChange={(o) => !o && setToRemove(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Xoá khỏi quỹ?</AlertDialogTitle>
            <AlertDialogDescription>Họ sẽ không còn truy cập được quỹ này. Các giao dịch cũ vẫn được giữ lại.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className="gap-2">
            <AlertDialogCancel>Huỷ</AlertDialogCancel>
            <AlertDialogAction className="bg-destructive text-destructive-foreground hover:bg-destructive/90" onClick={confirmRemove}>Xoá</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
