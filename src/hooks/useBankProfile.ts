import { useEffect, useState } from "react";
import { toast } from "sonner";
import { useApp } from "@/context/AppContext";
import { fetchProfile, saveBankAccount } from "@/firebase/bankAccountService";
import { fetchVietnameseBanks, type Bank } from "@/services/bankService";
import type { User } from "@/types";

/** Loads the bank list and my fresh profile while the sheet is open, holds the form, validates and saves. */
export function useBankProfile(isOpen: boolean, onSaved: () => void) {
  const { currentUser } = useApp();
  const [banks, setBanks] = useState<Bank[]>([]);
  const [profile, setProfile] = useState<User | null>(null);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [bankCode, setBankCode] = useState("");
  const [accountNumber, setAccountNumber] = useState("");
  const [accountName, setAccountName] = useState("");

  const apply = (u: User) => {
    setProfile(u);
    setBankCode(u.bankAccount?.bankCode || "");
    setAccountNumber(u.bankAccount?.accountNumber || "");
    setAccountName(u.bankAccount?.accountName || u.displayName);
  };

  useEffect(() => {
    if (!isOpen || !currentUser) { setProfile(null); return; }
    let live = true;
    setLoading(true);
    Promise.all([fetchVietnameseBanks(), fetchProfile(currentUser)])
      .then(([b, u]) => { if (live) { setBanks(b); apply(u); } })
      .catch((e) => { console.error("Error loading data:", e); toast.error("Không thể tải dữ liệu"); if (live) apply(currentUser); })
      .finally(() => live && setLoading(false));
    return () => { live = false; };
  }, [isOpen, currentUser]);

  const save = async () => {
    if (!currentUser) return toast.error("Không tìm thấy thông tin người dùng");
    if (bankCode && !accountNumber.trim()) return toast.error("Vui lòng nhập số tài khoản khi đã chọn ngân hàng");
    if (accountNumber.trim() && !bankCode) return toast.error("Vui lòng chọn ngân hàng khi đã nhập số tài khoản");
    setSaving(true);
    try {
      const bank = banks.find((b) => b.code === bankCode);
      await saveBankAccount(currentUser.id, bankCode && accountNumber.trim()
        ? { accountNumber: accountNumber.trim(), bankCode, bankName: bank?.name || "", accountName: accountName.trim() || currentUser.displayName }
        : null);
      toast.success("Cập nhật thông tin thành công");
      onSaved();
    } catch (e) {
      console.error("Error updating user profile:", e);
      toast.error("Không thể cập nhật thông tin");
    } finally {
      setSaving(false);
    }
  };

  return {
    banks, profile, loading, saving, bankCode, accountNumber, accountName,
    setBankCode, setAccountName, setAccountNumber: (v: string) => setAccountNumber(v.replace(/\D/g, "")), save,
  };
}
