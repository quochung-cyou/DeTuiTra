import { useState } from "react";
import { MemberSplitList } from "./MemberSplitList";
import { ParticipantSelectionPopup } from "./ParticipantSelectionPopup";
import { Info } from "lucide-react";
import { amountToCollectAll, evenSplitAmongParticipants, explainSplit, summarizeSplit } from "@/utils/splitExplain";
import { shortNames } from "@/utils/names";

interface User {
  id: string;
  displayName: string;
  photoURL?: string;
}

interface SplitSectionProps {
  memberUsers: User[];
  splits: { userId: string; amount: number }[];
  amount: string;
  distributeEvenly: () => void;
  handleUpdateSplit: (userId: string, amount: number) => void;
  currentUserId?: string;
  currency?: { code: string; name: string; symbol: string; flag?: string };
  convertedAmount?: number | null;
}

export function SplitSection({
  memberUsers,
  splits,
  amount,
  distributeEvenly,
  handleUpdateSplit,
  currentUserId,
  currency,
  convertedAmount
}: SplitSectionProps) {
  // Check if amount is valid
  const isAmountValid = !!amount && parseInt(amount) > 0;
  const [isParticipantPopupOpen, setIsParticipantPopupOpen] = useState(false);
  // "Mọi người nợ tôi": while on, my own amount is always +(everything the others owe), so the split balances by itself
  const [owesMe, setOwesMe] = useState(true);
  
  const totalForSplit = (() => {
    const raw = parseInt(amount) || 0;
    return currency?.code !== "VND" && convertedAmount ? convertedAmount : raw;
  })();

  // Even split among the chosen people. The payer always receives exactly what the others owe, so the sum is 0.
  const distributeWithCurrentUserPaying = (selectedParticipantIds: string[]) => {
    if (!isAmountValid || !currentUserId || selectedParticipantIds.length === 0) return;
    if (currency?.code !== "VND" && convertedAmount === null) return;
    const next = evenSplitAmongParticipants(totalForSplit, selectedParticipantIds, memberUsers.map((m) => m.id), currentUserId);
    next.forEach((s) => handleUpdateSplit(s.userId, s.amount));
  };

  const short = shortNames(memberUsers);
  const nameOf = (id: string) => (id === currentUserId ? "Bạn" : short[id] ?? "Thành viên");
  const lines = currentUserId ? explainSplit(totalForSplit, splits, currentUserId, nameOf) : [];
  // "this person is the one who gets paid back": they take everything the others owe
  const makeCreditor = (userId: string) => {
    handleUpdateSplit(userId, amountToCollectAll(splits, userId));
    if (userId !== currentUserId) setOwesMe(false); // someone else collects now, so don't keep forcing my side
  };
  const updateSplit = (userId: string, amount: number) => {
    handleUpdateSplit(userId, amount);
    if (owesMe && currentUserId && userId !== currentUserId) {
      const others = splits.filter((s) => s.userId !== currentUserId).reduce((a, s) => a + (s.userId === userId ? amount : s.amount), 0);
      handleUpdateSplit(currentUserId, Math.round(-others));
    }
  };
  const toggleOwesMe = (on: boolean) => {
    setOwesMe(on);
    if (on && currentUserId) handleUpdateSplit(currentUserId, amountToCollectAll(splits, currentUserId));
  };
  const unbalanced = isAmountValid && !!currentUserId && !summarizeSplit(totalForSplit, splits, currentUserId).balanced;

  return (
    <div>
      <div className="flex justify-between items-center top-0 z-10 bg-background pb-1">
        <div className="text-sm font-medium">Chia tiền</div>
        <div className="flex gap-2">
          <button 
            type="button"
            className="text-xs px-3 py-1 rounded-md border hover:bg-accent/50"
            onClick={distributeEvenly}
            disabled={!isAmountValid}
          >
            Chia đều
          </button>
          <button 
            type="button"
            className="text-xs px-3 py-1 rounded-md border hover:bg-accent/50"
            onClick={() => setIsParticipantPopupOpen(true)}
            disabled={!isAmountValid || !currentUserId}
          >
            Chia cho một số người
          </button>
        </div>
      </div>
      
      <p className="mt-1 text-[13px] leading-snug text-muted-foreground">
        Mỗi người có một vai: <span className="font-semibold text-destructive">Nợ tiền</span> (số đỏ, còn thiếu tiền) hoặc <span className="font-semibold text-success">Được trả tiền</span> (số xanh, đã bỏ tiền ra trước nên sẽ được trả lại).
        Tổng số đỏ luôn bằng tổng số xanh. Chạm vào số tiền của một người để nhập; phần của bạn tự cộng theo.
      </p>
      {lines.length > 0 && (
        <div role="status" className={`mt-2 flex gap-2 rounded-2xl p-3 text-[13px] leading-snug ${unbalanced ? "bg-tint-yellow text-foreground" : "bg-tint-blue/60 text-foreground"}`}>
          <Info className="mt-0.5 h-4 w-4 shrink-0 opacity-70" aria-hidden />
          <div className="min-w-0 space-y-1 break-words">{lines.map((l) => <p key={l}>{l}</p>)}</div>
        </div>
      )}

      <MemberSplitList
        currentUserId={currentUserId}
        onMakeCreditor={makeCreditor}
        owesMe={owesMe}
        onOwesMeChange={toggleOwesMe}
        creditorAmount={(id) => amountToCollectAll(splits, id)}
        memberUsers={memberUsers}
        splits={splits}
        isAmountValid={isAmountValid}
        handleUpdateSplit={updateSplit}
      />
      
      {currentUserId && (
        <ParticipantSelectionPopup
          isOpen={isParticipantPopupOpen}
          onClose={() => setIsParticipantPopupOpen(false)}
          memberUsers={memberUsers}
          currentUserId={currentUserId}
          onConfirm={distributeWithCurrentUserPaying}
          currency={currency}
          convertedAmount={convertedAmount}
          total={totalForSplit}
        />
      )}
    </div>
  );
}
