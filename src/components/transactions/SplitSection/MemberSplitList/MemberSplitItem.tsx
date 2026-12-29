import { useState } from "react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { formatCurrency } from "@/utils/transactionUtils";
import { PlusIcon, MinusIcon } from "lucide-react";
import { SplitAmountPopup } from "../SplitAmountPopup";
import { toast } from "sonner";

interface User {
  id: string;
  displayName: string;
  photoURL?: string;
}

interface MemberSplitItemProps {
  member: User;
  amount: number;
  isAmountValid: boolean;
  handleUpdateSplit: (userId: string, amount: number) => void;
  isPayer?: boolean;
  /** present only when making this person the one who is paid back would change something */
  onMakeCreditor?: () => void;
  owesMe?: boolean;
  onOwesMeChange?: (on: boolean) => void;
}

export function MemberSplitItem({
  member,
  amount,
  isAmountValid,
  handleUpdateSplit,
  isPayer = false,
  onMakeCreditor,
  owesMe,
  onOwesMeChange
}: MemberSplitItemProps) {
  const [isPopupOpen, setIsPopupOpen] = useState(false);

  const handleSaveAmount = (newValue: string) => {
    handleUpdateSplit(member.id, parseInt(newValue) || 0);
  };

  return (
    <div className="flex items-center gap-3 p-3 rounded-lg hover:bg-accent/20 border border-border/20">
      <Avatar className="h-10 w-10">
        <AvatarImage src={member.photoURL} alt={member.displayName} />
        <AvatarFallback>{member.displayName.charAt(0)}</AvatarFallback>
      </Avatar>
      
      <div className="min-w-0 flex-1 text-sm">
        <div className="break-words text-[15px] font-medium leading-snug">{member.displayName}{isPayer && <span className="font-normal text-muted-foreground"> (bạn)</span>}</div>
        <div className={cn("text-xs", amount > 0 ? "text-success" : amount < 0 ? "text-destructive" : "text-muted-foreground")}>
          {amount < 0 ? "Nợ tiền" : amount > 0 ? "Được trả tiền" : "Không nợ, không được trả"}
        </div>
        {onMakeCreditor && (
          <button type="button" onClick={onMakeCreditor} className="press mt-1 rounded-full bg-success/10 px-2.5 py-1 text-xs font-medium text-success">
            Là người được trả
          </button>
        )}
      </div>
      
      <div className="flex items-center rounded-md border">
        <Button
          type="button"
          size="icon"
          variant="ghost"
          className="h-8 w-8 rounded-none"
          disabled={!isAmountValid}
          onClick={() => {
            if (!isAmountValid) {
              toast.error("Vui lòng nhập số tiền tổng trước khi chỉnh sửa", {
                position: "top-center",
                duration: 3000,
              });
              return;
            }
            handleUpdateSplit(member.id, amount - 10000);
          }}
        >
          <MinusIcon className="h-3 w-3" />
        </Button>
        <div className="w-24 relative">
          <div 
            className={cn(
              "w-24 text-center text-sm font-medium h-8 flex items-center justify-center cursor-pointer hover:bg-accent/50 rounded-md",
              amount > 0 ? "text-success" : 
              amount < 0 ? "text-destructive" : ""
            )}
            onClick={() => {
              if (!isAmountValid) {
                toast.error("Vui lòng nhập số tiền tổng trước khi chỉnh sửa", {
                  position: "top-center",
                  duration: 3000,
                });
                return;
              }
              setIsPopupOpen(true);
            }}
          >
            {formatCurrency(amount)}
          </div>
        </div>
        <Button
          type="button"
          size="icon"
          variant="ghost"
          className="h-8 w-8 rounded-none"
          disabled={!isAmountValid}
          onClick={() => {
            if (!isAmountValid) {
              toast.error("Vui lòng nhập số tiền tổng trước khi chỉnh sửa", {
                position: "top-center",
                duration: 3000,
              });
              return;
            }
            handleUpdateSplit(member.id, amount + 10000);
          }}
        >
          <PlusIcon className="h-3 w-3" />
        </Button>
      </div>
      
      <SplitAmountPopup
        isOpen={isPopupOpen}
        onClose={() => setIsPopupOpen(false)}
        initialValue={amount.toString()}
        onSave={handleSaveAmount}
        userName={member.displayName}
        isPayer={isPayer}
        onMakeCreditor={onMakeCreditor}
        owesMe={owesMe}
        onOwesMeChange={onOwesMeChange}
      />
    </div>
  );
}
