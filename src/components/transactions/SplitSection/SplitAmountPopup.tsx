import { useState, useEffect } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { formatCurrency } from "@/utils/transactionUtils";
import { formatNumberWithSeparators } from "@/lib/utils";
import { Switch } from "@/components/ui/switch";
import { PlusIcon, MinusIcon, CheckIcon, XIcon } from "lucide-react";

interface SplitAmountPopupProps {
  isOpen: boolean;
  onClose: () => void;
  initialValue: string;
  onSave: (value: string) => void;
  userName: string;
  isPayer?: boolean;
  /** set when making this person the one who gets paid back is possible: fills in everything others owe */
  onMakeCreditor?: () => void;
  /** "Mọi người nợ tôi": while on, the payer's own amount follows automatically */
  owesMe?: boolean;
  onOwesMeChange?: (on: boolean) => void;
}

export function SplitAmountPopup({
  isOpen,
  onClose,
  initialValue,
  onSave,
  userName,
  isPayer = false,
  onMakeCreditor,
  owesMe,
  onOwesMeChange,
}: SplitAmountPopupProps) {
  const [value, setValue] = useState(initialValue);
  const [isNegative, setIsNegative] = useState(initialValue.startsWith("-"));
  
  // Reset state when popup opens
  useEffect(() => {
    if (isOpen) {
      const n = parseInt(initialValue) || 0;
      setValue(n === 0 ? "" : String(Math.abs(n)));
      // nothing entered yet: someone who isn't the payer most likely owes money, so start on "Nợ tiền"
      setIsNegative(n < 0 || (n === 0 && !isPayer));
    }
  }, [isOpen, initialValue, isPayer]);

  const handleValueChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    // Only allow numbers
    const newValue = e.target.value.replace(/[^0-9]/g, "");
    setValue(newValue);
  };

  const toggleSign = () => {
    setIsNegative(!isNegative);
  };

  const handleSave = () => {
    onSave(isNegative ? `-${value}` : value);
    onClose();
  };

  const addAmount = (amount: number) => {
    const currentValue = parseInt(value) || 0;
    setValue((currentValue + amount).toString());
  };

  const addZeros = (count: number) => {
    setValue(value + "0".repeat(count));
  };

  const quickAmounts = [10000, 50000, 100000, 200000, 500000, 1000000];

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-h-[92dvh] overflow-y-auto sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="break-words leading-snug">Số tiền của {userName}</DialogTitle>
        </DialogHeader>
        
        <div className="space-y-4 py-4">
          <p className="text-[13px] leading-snug text-muted-foreground">
            Chọn vai của <b className="break-words font-semibold text-foreground">{isPayer ? "bạn" : userName}</b> trong khoản này, rồi nhập số tiền.
          </p>
          <div className="grid grid-cols-2 gap-2" role="radiogroup" aria-label="Nợ tiền hay được trả tiền">
            <button
              type="button" role="radio" aria-checked={isNegative}
              onClick={() => setIsNegative(true)}
              className={`press rounded-2xl border p-3 text-left ${isNegative ? "border-destructive bg-destructive/10" : "border-border bg-card"}`}
            >
              <span className="flex items-center gap-1.5 text-sm font-semibold text-destructive"><MinusIcon className="h-4 w-4" />Nợ tiền</span>
              <span className="mt-0.5 block text-xs leading-snug text-muted-foreground">{isPayer ? "Bạn còn thiếu tiền, phải trả cho người khác" : "Người này còn thiếu tiền, phải trả cho người đã bỏ tiền ra"}</span>
            </button>
            <button
              type="button" role="radio" aria-checked={!isNegative}
              onClick={() => setIsNegative(false)}
              className={`press rounded-2xl border p-3 text-left ${!isNegative ? "border-success bg-success/10" : "border-border bg-card"}`}
            >
              <span className="flex items-center gap-1.5 text-sm font-semibold text-success"><PlusIcon className="h-4 w-4" />Được trả tiền</span>
              <span className="mt-0.5 block text-xs leading-snug text-muted-foreground">{isPayer ? "Bạn đã bỏ tiền ra trước, người khác sẽ trả lại bạn" : "Người này đã bỏ tiền ra trước, người khác sẽ trả lại họ"}</span>
            </button>
          </div>
          
          <div className="relative">
            <Input
              value={value}
              onChange={handleValueChange}
              className={`h-14 text-right font-medium text-xl ${
                isNegative ? "text-rose-600 dark:text-rose-400" : ""
              }`}
              autoFocus
              inputMode="numeric"
            />
            <div className="absolute inset-y-0 left-0 flex items-center pl-3 pointer-events-none text-muted-foreground">
              <span className="font-medium">VND</span>
            </div>
          </div>
          
          {!!(parseInt(value) || 0) && (
            <div className="rounded-2xl bg-accent/40 p-3 text-sm leading-snug">
              <b className="break-words">{isPayer ? "Bạn" : userName}</b>{" "}
              {isNegative ? "nợ" : "được trả"}{" "}
              <b className={isNegative ? "text-destructive" : "text-success"}>{formatNumberWithSeparators(parseInt(value) || 0)} ₫</b>.
              <span className="mt-1 block text-xs text-muted-foreground">Người này không liên quan đến khoản này? Để 0.</span>
            </div>
          )}
          {!isPayer && onOwesMeChange && (
            <label className="flex cursor-pointer items-center justify-between gap-3 rounded-2xl border border-border bg-card p-3">
              <span className="min-w-0 text-sm leading-snug">
                <span className="block font-medium">Mọi người nợ tôi</span>
                <span className="block text-xs text-muted-foreground">Bật: phần của bạn tự cộng thành tổng số tiền người khác nợ. Tắt: bạn tự nhập số của mình.</span>
              </span>
              <Switch checked={!!owesMe} onCheckedChange={onOwesMeChange} aria-label="Mọi người nợ tôi" />
            </label>
          )}
          {onMakeCreditor && (
            <Button type="button" variant="outline" className="h-auto w-full whitespace-normal rounded-2xl border-success/40 py-2.5 text-success"
              onClick={() => { onMakeCreditor(); onClose(); }}>
              Là người được trả: nhận hết số tiền những người khác đang nợ
            </Button>
          )}
          
          <div className="space-y-2">
            <div className="text-sm font-medium">Số tiền nhanh:</div>
            <div className="grid grid-cols-3 gap-2">
              {quickAmounts.map((amount) => (
                <Button
                  key={amount}
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setValue(amount.toString())}
                  className="text-xs"
                >
                  {formatCurrency(amount)}
                </Button>
              ))}
            </div>
          </div>
          
          <div className="space-y-2">
            <div className="text-sm font-medium">Thêm số 0:</div>
            <div className="flex gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => addZeros(3)}
                className="flex-1"
              >
                + 000
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => addZeros(4)}
                className="flex-1"
              >
                + 0000
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => addZeros(5)}
                className="flex-1"
              >
                + 00000
              </Button>
            </div>
          </div>
          
          <div className="space-y-2">
            <div className="text-sm font-medium">Tăng / giảm 10K:</div>
            <div className="flex gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => addAmount(-10000)}
                className="flex-1"
              >
                <MinusIcon className="h-3 w-3 mr-1" />
                10K
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => addAmount(10000)}
                className="flex-1"
              >
                <PlusIcon className="h-3 w-3 mr-1" />
                10K
              </Button>
            </div>
          </div>
        </div>
        
        <DialogFooter className="flex justify-between">
          <Button type="button" variant="outline" onClick={onClose}>
            <XIcon className="h-4 w-4 mr-1" />
            Hủy
          </Button>
          <Button type="button" onClick={handleSave}>
            <CheckIcon className="h-4 w-4 mr-1" />
            Lưu
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
