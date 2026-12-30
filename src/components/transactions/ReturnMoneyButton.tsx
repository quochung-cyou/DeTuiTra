import { useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { useApp } from "@/context/AppContext";
import { Fund, User } from "@/types";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Label } from "@/components/ui/label";
import { formatNumberWithSeparators } from "@/lib/utils";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { QRCodeDisplay } from "@/components/profile/QRCodeDisplay";
import { ReturnAmountSection, suggestReturnAmounts } from "./ReturnAmountSection";
import { ReturnSummary } from "./ReturnSummary";

interface ReturnMoneyButtonProps {
  fund: Fund;
  trigger?: React.ReactNode;
  fundBalanceData?: { userId: string; amount: number }[];
  /** open with this person (and amount) already chosen, e.g. from the settlement list */
  defaultUserId?: string;
  defaultAmount?: number;
}

/** "I paid someone back": pick who, the amount (with suggestions from the balances), and it is recorded as a two-line transaction. */
export function ReturnMoneyButton({ fund, trigger, fundBalanceData, defaultUserId, defaultAmount }: Readonly<ReturnMoneyButtonProps>) {
  const { createTransaction, currentUser, getUserById, calculateBalances } = useApp();
  const [isOpen, setIsOpen] = useState(false);
  const [selectedUser, setSelectedUser] = useState<User | null>(null);
  const [amount, setAmount] = useState("");
  const [showQRCode, setShowQRCode] = useState(false);

  const memberUsers = fund.members
    .map((memberId) => getUserById(memberId))
    .filter((user): user is User => user && user.id !== currentUser?.id && user.displayName !== `User ${user.id.substring(0, 4)}`);

  // computed while the sheet is open (it needs the live transactions), not on every render of the page
  const balances = useMemo(() => (isOpen ? fundBalanceData || calculateBalances(fund.id) : []), [isOpen, fundBalanceData, calculateBalances, fund.id]);
  const balanceOf = (id?: string) => balances.find((b) => b.userId === id)?.amount ?? 0;
  const myBalance = balanceOf(currentUser?.id);
  const suggestions = selectedUser ? suggestReturnAmounts(myBalance, balanceOf(selectedUser.id), selectedUser.displayName) : [];

  /** choosing someone pre-fills the amount that settles the two of you, when there is one */
  const choose = (user: User) => {
    setSelectedUser(user);
    const best = suggestReturnAmounts(myBalance, balanceOf(user.id), user.displayName)[0];
    if (best?.best && !amount) setAmount(String(best.amount));
  };

  const onOpenChange = (open: boolean) => {
    setIsOpen(open);
    const preset = open && defaultUserId ? getUserById(defaultUserId) : undefined;
    if (preset) {
      setSelectedUser(preset);
      if (defaultAmount && defaultAmount > 0) setAmount(String(Math.round(defaultAmount)));
    }
  };

  const handleSubmit = async () => {
    const total = parseInt(amount);
    if (!currentUser || !selectedUser || !total || total <= 0) {
      toast.error("Vui lòng chọn người nhận và nhập số tiền hợp lệ");
      return;
    }
    try {
      await createTransaction({
        fundId: fund.id,
        description: `Trả tiền cho ${selectedUser.displayName}`,
        amount: total,
        paidBy: currentUser.id,
        splits: [{ userId: selectedUser.id, amount: -total }, { userId: currentUser.id, amount: total }],
      });
      toast.success(`Đã trả ${formatNumberWithSeparators(amount)} VND cho ${selectedUser.displayName}`);
      setIsOpen(false);
      setSelectedUser(null);
      setAmount("");
    } catch (error) {
      console.error("Error creating transaction:", error);
      toast.error("Không thể tạo giao dịch");
    }
  };

  const valid = !!selectedUser && parseInt(amount) > 0;

  return (
    <Sheet open={isOpen} onOpenChange={onOpenChange}>
      <SheetTrigger asChild>
        {trigger || <Button variant="ink">Trả tiền</Button>}
      </SheetTrigger>
      <SheetContent className="flex h-full w-full flex-col overflow-hidden p-0 sm:max-w-md">
        <div className="shrink-0 border-b bg-background px-5 pb-3 pt-8">
          <SheetHeader>
            <SheetTitle>Trả tiền</SheetTitle>
            <SheetDescription>Trả tiền cho thành viên trong quỹ {fund.name}</SheetDescription>
          </SheetHeader>
        </div>

        <div className="flex-1 space-y-5 overflow-y-auto overscroll-contain px-5 py-4">
          {currentUser && (
            <div className="rounded-[24px] bg-card p-4 shadow-soft">
              <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2">
                <div className="flex min-w-0 flex-1 basis-40 items-center gap-2">
                  <Avatar className="h-10 w-10 shrink-0">
                    <AvatarImage src={currentUser.photoURL} alt={currentUser.displayName} />
                    <AvatarFallback>{currentUser.displayName.charAt(0)}</AvatarFallback>
                  </Avatar>
                  <div className="min-w-0">
                    <div className="break-words font-medium leading-snug">{currentUser.displayName}</div>
                    <div className="text-sm text-muted-foreground">Tình trạng của bạn trong quỹ</div>
                  </div>
                </div>
                <Badge variant={myBalance >= 0 ? "outline" : "destructive"} className="ml-auto max-w-full whitespace-normal break-words text-sm font-medium">
                  {myBalance >= 0 ? "Được nhận lại " : "Bạn đang nợ "}{formatNumberWithSeparators(Math.abs(Math.round(myBalance)))} VND
                </Badge>
              </div>
            </div>
          )}

          <div className="space-y-2">
            <Label>Bạn trả tiền cho ai?</Label>
            <p className="text-[13px] leading-snug text-muted-foreground">
              Dùng khi bạn đã chuyển tiền thật cho một người để trả khoản nợ. Chọn người đó, nhập số tiền, app sẽ ghi lại để số dư của hai người được cân bằng.
            </p>
            <div className="mt-2 grid grid-cols-1 gap-2 min-[420px]:grid-cols-2">
              {memberUsers.map((user) => {
                const b = balanceOf(user.id);
                const on = selectedUser?.id === user.id;
                return (
                  <Button
                    key={user.id} type="button" variant={on ? "default" : "outline"}
                    className="relative flex h-auto min-w-0 items-center justify-start gap-2 whitespace-normal rounded-2xl py-2.5 text-left"
                    onClick={() => choose(user)}
                  >
                    <Avatar className="h-8 w-8 shrink-0">
                      <AvatarImage src={user.photoURL} alt={user.displayName} />
                      <AvatarFallback>{user.displayName.charAt(0)}</AvatarFallback>
                    </Avatar>
                    <div className="flex min-w-0 flex-1 flex-col items-start">
                      <span className="line-clamp-2 break-words font-medium leading-snug" title={user.displayName}>{user.displayName}</span>
                      <span className={`text-xs ${on ? "text-primary-foreground/80" : b >= 0 ? "text-green-600" : "text-red-600"}`}>
                        {b >= 0 ? "Được nhận " : "Đang nợ "}<span className="whitespace-nowrap">{formatNumberWithSeparators(Math.abs(Math.round(b)))}</span>
                      </span>
                    </div>
                    {user.bankAccount && <span className="absolute -right-1 -top-1 flex h-4 w-4 items-center justify-center rounded-full bg-blue-500 text-[8px] text-white">₫</span>}
                  </Button>
                );
              })}
            </div>
          </div>

          {selectedUser && <ReturnAmountSection amount={amount} suggestions={suggestions} onChange={setAmount} />}
          {valid && <ReturnSummary to={selectedUser} me={currentUser} amount={amount} onShowQR={() => setShowQRCode(true)} />}
        </div>

        <div className="mt-auto shrink-0 border-t bg-background px-5 py-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
          <div className="flex justify-between">
            <Button type="button" size="lg" variant="outline" onClick={() => setIsOpen(false)}>Hủy</Button>
            <Button type="button" size="lg" className="px-8" onClick={handleSubmit} disabled={!valid}>Trả tiền</Button>
          </div>
        </div>
      </SheetContent>

      {selectedUser?.bankAccount && (
        <QRCodeDisplay
          user={selectedUser} amount={parseInt(amount) || undefined} description={`Trả tiền cho ${selectedUser.displayName}`}
          isOpen={showQRCode} onClose={() => setShowQRCode(false)}
        />
      )}
    </Sheet>
  );
}
