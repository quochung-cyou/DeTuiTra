import { SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";

interface TransactionSheetHeaderProps {
  fundName: string;
}

export function TransactionSheetHeader({ fundName }: TransactionSheetHeaderProps) {
  return (
    <div className="px-6 pb-1 pt-6 short:pt-4">
      <SheetHeader>
        <SheetTitle className="text-2xl font-extrabold tracking-tight">Thêm giao dịch mới</SheetTitle>
        <SheetDescription>
          Vào quỹ <span className="rounded-full bg-secondary px-2 py-0.5 font-medium text-foreground">{fundName}</span>
        </SheetDescription>
      </SheetHeader>
    </div>
  );
}
