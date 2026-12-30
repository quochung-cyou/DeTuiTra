import { useMemo, useState, type ReactNode } from "react";
import { UserMinus } from "lucide-react";
import { toast } from "sonner";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription,
  AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Fund } from "@/types";
import { InviteLinkPanel } from "./InviteLinkPanel";
import { EmailInviteForm } from "./EmailInviteForm";
import { useApp } from "@/context/AppContext";
import { removeFundMember } from "@/firebase/fundService";

interface Props {
  fund: Fund;
  children: ReactNode;
}

/**
 * Members of a fund. Adding is by exact e-mail only (no directory search / no browsing other users):
 * you must know the address of the person you are inviting.
 */
export function ManageMembersSheet({ fund, children }: Props) {
  const { funds, currentUser, getUserById, loadUserFunds } = useApp();
  const [open, setOpen] = useState(false);
  const [, setBusy] = useState(false);
  const [toRemove, setToRemove] = useState<string | null>(null);

  // Always read the live fund (realtime list) so adds/removes show up without reopening.
  const live = useMemo(() => funds.find((f) => f.id === fund.id) ?? fund, [funds, fund]);
  const members = useMemo(
    () => live.members.map((id) => getUserById(id) ?? { id, displayName: `Người dùng ${id.slice(0, 4)}`, email: "", photoURL: "" }),
    [live.members, getUserById],
  );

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

          <EmailInviteForm fund={live} />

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
