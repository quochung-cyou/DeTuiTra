import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Loader2, CreditCard, Save } from "lucide-react";
import { useApp } from "@/context/AppContext";
import { toast } from "sonner";
import { fetchVietnameseBanks, Bank } from "@/services/bankService";
import { doc, updateDoc, getDoc } from "firebase/firestore";
import { db } from "@/firebase/config";
import { User } from "@/types";
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar";
import { BankQrView } from "./BankQrView";

interface BankAccountButtonProps {
  trigger?: React.ReactNode;
}

export function BankAccountButton({ trigger }: Readonly<BankAccountButtonProps>) {
  const { currentUser } = useApp();
  const [isOpen, setIsOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [banks, setBanks] = useState<Bank[]>([]);
  const [currentUserData, setCurrentUserData] = useState<User | null>(null);
  
  // Form state
  const [displayName, setDisplayName] = useState(currentUser?.displayName || "");
  const [accountNumber, setAccountNumber] = useState(currentUser?.bankAccount?.accountNumber || "");
  const [selectedBankCode, setSelectedBankCode] = useState(currentUser?.bankAccount?.bankCode || "");
  const [accountName, setAccountName] = useState(currentUser?.bankAccount?.accountName || currentUser?.displayName || "");

  // Load banks and current user data on component mount
  useEffect(() => {
    const loadData = async () => {
      if (!isOpen || !currentUser) return;
      
      setIsLoading(true);
      try {
        // Load banks
        const bankData = await fetchVietnameseBanks();
        setBanks(bankData);

        // Fetch fresh user data from Firestore
        const userRef = doc(db, "users", currentUser.id);
        const userDoc = await getDoc(userRef);
        
        if (userDoc.exists()) {
          const userData = userDoc.data();
          const freshUserData: User = {
            id: userDoc.id,
            displayName: userData.displayName || currentUser.displayName,
            email: userData.email || currentUser.email,
            photoURL: userData.photoURL || currentUser.photoURL,
            bankAccount: userData.bankAccount || undefined,
          };
          setCurrentUserData(freshUserData);
          
          // Update form fields with fresh data
          setDisplayName(freshUserData.displayName);
          setAccountNumber(freshUserData.bankAccount?.accountNumber || "");
          setSelectedBankCode(freshUserData.bankAccount?.bankCode || "");
          setAccountName(freshUserData.bankAccount?.accountName || freshUserData.displayName);
        } else {
          // Use current user data if no Firestore document exists
          setCurrentUserData(currentUser);
          setDisplayName(currentUser.displayName);
          setAccountNumber("");
          setSelectedBankCode("");
          setAccountName(currentUser.displayName);
        }
      } catch (error) {
        console.error("Error loading data:", error);
        toast.error("Không thể tải dữ liệu");
        // Fallback to current user data
        setCurrentUserData(currentUser);
        setDisplayName(currentUser.displayName);
        setAccountNumber("");
        setSelectedBankCode("");
        setAccountName(currentUser.displayName);
      } finally {
        setIsLoading(false);
      }
    };

    loadData();
  }, [isOpen, currentUser]);

  // Reset form when user changes or sheet closes
  useEffect(() => {
    if (!isOpen) {
      // Reset form state when sheet closes
      setDisplayName(currentUser?.displayName || "");
      setAccountNumber("");
      setSelectedBankCode("");
      setAccountName("");
      setCurrentUserData(null);
    }
  }, [isOpen, currentUser]);

  const selectedBank = banks.find(bank => bank.code === selectedBankCode);

  const handleAccountNumberChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    let value = e.target.value;
    // Remove all non-digit characters
    value = value.replace(/[^\d]/g, "");
    setAccountNumber(value);
  };

  const handleSave = async () => {
    if (!currentUser) {
      toast.error("Không tìm thấy thông tin người dùng");
      return;
    }

    // Skip display name validation since it's disabled
    // if (!displayName.trim()) {
    //   toast.error("Vui lòng nhập tên hiển thị");
    //   return;
    // }

    // If bank is selected, account number is required
    if (selectedBankCode && !accountNumber.trim()) {
      toast.error("Vui lòng nhập số tài khoản khi đã chọn ngân hàng");
      return;
    }

    // If account number is provided, bank must be selected
    if (accountNumber.trim() && !selectedBankCode) {
      toast.error("Vui lòng chọn ngân hàng khi đã nhập số tài khoản");
      return;
    }

    setIsSaving(true);
    try {
      const userRef = doc(db, "users", currentUser.id);
      
      const updateData: Record<string, unknown> = {
        // Don't update display name since it's disabled
        // displayName: displayName.trim(),
        updatedAt: Date.now(),
      };

      // Only include bank account if both bank and account number are provided
      if (selectedBankCode && accountNumber.trim()) {
        updateData.bankAccount = {
          accountNumber: accountNumber.trim(),
          bankCode: selectedBankCode,
          bankName: selectedBank?.name || "",
          accountName: accountName.trim() || currentUser.displayName,
        };
      } else {
        // Remove bank account if incomplete
        updateData.bankAccount = null;
      }

      await updateDoc(userRef, updateData);
      
      toast.success("Cập nhật thông tin thành công");
      setIsOpen(false);
      // Note: Page will need to be refreshed to see changes or we need to update the context
    } catch (error) {
      console.error("Error updating user profile:", error);
      toast.error("Không thể cập nhật thông tin");
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <Sheet open={isOpen} onOpenChange={setIsOpen}>
      <SheetTrigger asChild>
        {trigger || (
          <Button variant="ink" className="flex items-center gap-1">
            <CreditCard className="h-4 w-4" />
            <span>STK ngân hàng</span>
          </Button>
        )}
      </SheetTrigger>
      <SheetContent className="flex h-full w-full flex-col overflow-hidden p-0 sm:max-w-md">
        <SheetHeader className="relative z-20 shrink-0 border-b bg-background px-5 pb-3 pt-8">
          <SheetTitle className="text-2xl font-extrabold tracking-tight">Tài khoản nhận tiền</SheetTitle>
          <SheetDescription>
            Thêm số tài khoản để bạn bè quét QR trả tiền cho bạn
          </SheetDescription>
        </SheetHeader>

        <div className="flex-1 space-y-5 overflow-y-auto overscroll-contain px-5 py-5">
          {/* Current user info */}
          {currentUserData && (
            <div className="flex items-center gap-3 rounded-[24px] bg-card p-4 shadow-soft">
              <Avatar className="h-12 w-12 shrink-0">
                <AvatarImage src={currentUserData.photoURL} alt={currentUserData.displayName} />
                <AvatarFallback>{currentUserData.displayName.charAt(0)}</AvatarFallback>
              </Avatar>
              <div className="min-w-0">
                <div className="break-words font-medium leading-snug">{currentUserData.displayName}</div>
                <div className="truncate text-sm text-muted-foreground">{currentUserData.email}</div>
              </div>
            </div>
          )}

          {/* Display name */}
          <div className="space-y-2">
            <Label htmlFor="displayName">Tên hiển thị *</Label>
            <Input
              id="displayName"
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              placeholder="Nhập tên hiển thị"
              required
              disabled={true}
              className="opacity-60 cursor-not-allowed"
            />
          </div>

          {/* Bank selection */}
          <div className="space-y-2">
            <Label htmlFor="bank">Ngân hàng</Label>
            {isLoading ? (
              <div className="flex items-center justify-center py-3">
                <Loader2 className="h-4 w-4 animate-spin" />
                <span className="ml-2 text-sm">Đang tải danh sách ngân hàng...</span>
              </div>
            ) : (
              <Select value={selectedBankCode} onValueChange={setSelectedBankCode}>
                <SelectTrigger>
                  <SelectValue placeholder="Chọn ngân hàng (không bắt buộc)" />
                </SelectTrigger>
                <SelectContent>
                  {banks.map((bank) => (
                    <SelectItem key={bank.code} value={bank.code}>
                      <div className="flex items-center gap-2">
                        <img 
                          src={bank.logo} 
                          alt={bank.shortName}
                          className="w-6 h-6 object-contain"
                          onError={(e) => {
                            (e.target as HTMLImageElement).style.display = 'none';
                          }}
                        />
                        <span>{bank.shortName}</span>
                      </div>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
          </div>

          {/* Account number */}
          <div className="space-y-2">
            <Label htmlFor="accountNumber">
              Số tài khoản
              {selectedBankCode && <span className="text-destructive"> *</span>}
            </Label>
            <Input
              id="accountNumber"
              value={accountNumber}
              onChange={handleAccountNumberChange}
              placeholder="Nhập số tài khoản"
              inputMode="numeric"
              disabled={!selectedBankCode}
            />
            {!selectedBankCode && (
              <p className="text-xs text-muted-foreground">
                Chọn ngân hàng trước để nhập số tài khoản
              </p>
            )}
          </div>

          {/* Account name */}
          {selectedBankCode && accountNumber && (
            <div className="space-y-2">
              <Label htmlFor="accountName">Tên chủ tài khoản</Label>
              <Input
                id="accountName"
                value={accountName}
                onChange={(e) => setAccountName(e.target.value)}
                placeholder="Tên chủ tài khoản (sẽ hiển thị trên QR code)"
              />
            </div>
          )}

          {currentUserData?.bankAccount && (
            <section>
              <h4 className="mb-3 text-sm font-semibold">QR nhận tiền của bạn</h4>
              <BankQrView user={currentUserData} compact />
            </section>
          )}
        </div>

        <div className="flex shrink-0 justify-between gap-2 border-t bg-background px-5 py-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
          <Button size="lg" variant="outline" onClick={() => setIsOpen(false)} disabled={isSaving}>
            Hủy
          </Button>
          <Button size="lg" onClick={handleSave} disabled={isSaving}>
            {isSaving ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin mr-2" />
                Đang lưu...
              </>
            ) : (
              <>
                <Save className="h-4 w-4 mr-2" />
                Lưu thay đổi
              </>
            )}
          </Button>
        </div>
      </SheetContent>

    </Sheet>
  );
}
