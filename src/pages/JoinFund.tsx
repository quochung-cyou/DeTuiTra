import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { Loader2, UsersRound } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { useApp } from "@/context/AppContext";
import { feedback } from "@/utils/feedback";
import { getFundInvite, inviteProblem, joinWithInvite, type FundInvite } from "@/firebase/fundInviteService";

const WHY = {
  missing: "Link này không tồn tại hoặc đã bị xoá.",
  revoked: "Chủ link đã thu hồi lời mời này.",
  expired: "Link đã hết hạn. Nhờ người mời tạo link mới nhé.",
  full: "Link đã hết lượt dùng. Nhờ người mời tạo link mới nhé.",
} as const;

/** /join/:token — show who invited you and to which fund, then join on one tap. */
export default function JoinFund() {
  const { token = "" } = useParams();
  const navigate = useNavigate();
  const { funds, loadUserFunds, currentUser } = useApp();
  const [invite, setInvite] = useState<FundInvite | null | undefined>(undefined);
  const [busy, setBusy] = useState(false);

  useEffect(() => { getFundInvite(token).then(setInvite).catch(() => setInvite(null)); }, [token]);

  // already inside: go straight to the fund
  const already = invite && funds.some((f) => f.id === invite.fundId);
  useEffect(() => { if (already) navigate(`/funds/${invite!.fundId}`, { replace: true }); }, [already, invite, navigate]);

  const join = async () => {
    if (!invite || !currentUser) return;
    setBusy(true);
    try {
      await joinWithInvite(invite);
      feedback.success();
      await loadUserFunds(currentUser.id);
      toast.success(`Đã vào quỹ ${invite.fundName}`);
      navigate(`/funds/${invite.fundId}`, { replace: true });
    } catch (e) {
      console.error("join failed", e);
      feedback.error();
      toast.error("Không vào được quỹ. Link có thể vừa hết hạn hoặc hết lượt.");
      getFundInvite(token).then(setInvite).catch(() => undefined);
    } finally {
      setBusy(false);
    }
  };

  const problem = invite === undefined ? null : invite === null ? "missing" : inviteProblem(invite);

  return (
    <div className="mx-auto flex min-h-[70vh] max-w-md flex-col items-center justify-center px-6 text-center">
      {invite === undefined && <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />}
      {invite !== undefined && (
        <div className="w-full rounded-[28px] bg-card p-7 shadow-soft">
          <div className="mx-auto mb-4 grid h-16 w-16 place-items-center rounded-full bg-tint-blue"><UsersRound className="h-8 w-8" /></div>
          {problem || !invite ? (
            <>
              <h1 className="text-xl font-extrabold">Không dùng được link</h1>
              <p className="mt-2 text-muted-foreground">{WHY[problem ?? "missing"]}</p>
              <Button className="mt-6 w-full" size="lg" onClick={() => navigate("/dashboard")}>Về trang chủ</Button>
            </>
          ) : (
            <>
              <p className="text-sm text-muted-foreground">{invite.createdByName || "Một người bạn"} mời bạn vào quỹ</p>
              <h1 className="mt-1 break-words text-2xl font-extrabold tracking-tight">{invite.fundName}</h1>
              <p className="mt-3 text-[13px] text-muted-foreground">Bạn sẽ xem được số dư và giao dịch của quỹ này. Chỉ tham gia nếu bạn biết người mời.</p>
              <Button className="mt-6 w-full" size="lg" onClick={join} disabled={busy}>{busy ? <Loader2 className="animate-spin" /> : "Tham gia quỹ"}</Button>
              <Button className="mt-2 w-full" variant="ghost" onClick={() => navigate("/dashboard")}>Để sau</Button>
            </>
          )}
        </div>
      )}
    </div>
  );
}
