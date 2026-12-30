import { useState } from "react";
import { CreditCard, Loader2, Save } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { useBankProfile } from "@/hooks/useBankProfile";
import { BankQrView } from "./BankQrView";

/** My receiving account: pick the bank, type the number, and see (and share) the QR that friends scan to pay me. */
export function BankAccountButton({ trigger }: Readonly<{ trigger?: React.ReactNode }>) {
  const [isOpen, setIsOpen] = useState(false);
  const f = useBankProfile(isOpen, () => setIsOpen(false));

  return (
    <Sheet open={isOpen} onOpenChange={setIsOpen}>
      <SheetTrigger asChild>
        {trigger || <Button variant="ink" className="flex items-center gap-1"><CreditCard className="h-4 w-4" /><span>STK ngân hàng</span></Button>}
      </SheetTrigger>
      <SheetContent className="flex h-full w-full flex-col overflow-hidden p-0 sm:max-w-md">
        <SheetHeader className="relative z-20 shrink-0 border-b bg-background px-5 pb-3 pt-8">
          <SheetTitle className="text-2xl font-extrabold tracking-tight">Tài khoản nhận tiền</SheetTitle>
          <SheetDescription>Thêm số tài khoản để bạn bè quét QR trả tiền cho bạn</SheetDescription>
        </SheetHeader>

        <div className="flex-1 space-y-5 overflow-y-auto overscroll-contain px-5 py-5">
          {f.profile && (
            <div className="flex items-center gap-3 rounded-[24px] bg-card p-4 shadow-soft">
              <Avatar className="h-12 w-12 shrink-0">
                <AvatarImage src={f.profile.photoURL} alt={f.profile.displayName} />
                <AvatarFallback>{f.profile.displayName.charAt(0)}</AvatarFallback>
              </Avatar>
              <div className="min-w-0">
                <div className="break-words font-medium leading-snug">{f.profile.displayName}</div>
                <div className="truncate text-sm text-muted-foreground">{f.profile.email}</div>
              </div>
            </div>
          )}

          <div className="space-y-2">
            <Label htmlFor="bank">Ngân hàng</Label>
            {f.loading ? (
              <div className="flex items-center justify-center py-3 text-sm"><Loader2 className="mr-2 h-4 w-4 animate-spin" />Đang tải danh sách ngân hàng...</div>
            ) : (
              <Select value={f.bankCode} onValueChange={f.setBankCode}>
                <SelectTrigger id="bank"><SelectValue placeholder="Chọn ngân hàng (không bắt buộc)" /></SelectTrigger>
                <SelectContent>
                  {f.banks.map((b) => (
                    <SelectItem key={b.code} value={b.code}>
                      <div className="flex items-center gap-2">
                        <img src={b.logo} alt={b.shortName} className="h-6 w-6 object-contain" onError={(e) => { (e.target as HTMLImageElement).style.display = "none"; }} />
                        <span>{b.shortName}</span>
                      </div>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
          </div>

          <div className="space-y-2">
            <Label htmlFor="accountNumber">Số tài khoản{f.bankCode && <span className="text-destructive"> *</span>}</Label>
            <Input id="accountNumber" value={f.accountNumber} onChange={(e) => f.setAccountNumber(e.target.value)} placeholder="Nhập số tài khoản" inputMode="numeric" disabled={!f.bankCode} />
            {!f.bankCode && <p className="text-xs text-muted-foreground">Chọn ngân hàng trước để nhập số tài khoản</p>}
          </div>

          {f.bankCode && f.accountNumber && (
            <div className="space-y-2">
              <Label htmlFor="accountName">Tên chủ tài khoản</Label>
              <Input id="accountName" value={f.accountName} onChange={(e) => f.setAccountName(e.target.value)} placeholder="Tên chủ tài khoản (hiện trên QR)" />
            </div>
          )}

          {f.profile?.bankAccount && (
            <section>
              <h4 className="mb-3 text-sm font-semibold">QR nhận tiền của bạn</h4>
              <BankQrView user={f.profile} compact />
            </section>
          )}
        </div>

        <div className="flex shrink-0 justify-between gap-2 border-t bg-background px-5 py-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
          <Button size="lg" variant="outline" onClick={() => setIsOpen(false)} disabled={f.saving}>Hủy</Button>
          <Button size="lg" onClick={f.save} disabled={f.saving}>
            {f.saving ? <><Loader2 className="mr-2 h-4 w-4 animate-spin" />Đang lưu...</> : <><Save className="mr-2 h-4 w-4" />Lưu thay đổi</>}
          </Button>
        </div>
      </SheetContent>
    </Sheet>
  );
}
