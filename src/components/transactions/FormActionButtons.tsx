import { Button } from "@/components/ui/button";

interface FormActionButtonsProps {
  amount: string;
  handleSheetOpenChange: (open: boolean) => void;
}

export function FormActionButtons({ amount, handleSheetOpenChange }: FormActionButtonsProps) {
  const isAmountValid = !!amount && parseInt(amount) > 0;

  return (
    <div className="z-10 mt-auto flex gap-3 bg-gradient-to-t from-background via-background to-background/0 px-6 pb-[max(1.25rem,env(safe-area-inset-bottom))] pt-5 short:py-3">
      <Button type="button" variant="outline" size="lg" onClick={() => handleSheetOpenChange(false)} className="shrink-0 px-6">
        Hủy
      </Button>
      <Button type="submit" size="lg" disabled={!isAmountValid} className="flex-1">
        Thêm giao dịch
      </Button>
    </div>
  );
}
