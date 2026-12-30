import { Button } from "@/components/ui/button";
import { useApp } from "@/context/AppContext";
import { Smartphone } from "lucide-react";
import { useState, useEffect } from "react";

interface BankApp {
  appId: string;
  appLogo: string;
  appName: string;
  bankName: string;
  monthlyInstall: number;
  deeplink: string;
  autofill: number;
}

interface BankAppsResponse {
  apps: BankApp[];
}

export function BankDeepLinkButton() {
  const { currentUser } = useApp();
  const [isLoading, setIsLoading] = useState(false);
  const [userBankApp, setUserBankApp] = useState<BankApp | null>(null);

  // Check if user has bank account info
  const hasBankAccount = currentUser?.bankAccount?.bankName && currentUser?.bankAccount?.accountNumber;

  // Detect platform
  const isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent);
  const isAndroid = /Android/.test(navigator.userAgent);
  const isMobile = isIOS || isAndroid;

  // Load bank apps from API
  useEffect(() => {
    if (!hasBankAccount || !isMobile) return;

    const loadBankApps = async () => {
      setIsLoading(true);
      try {
        const apiUrl = isIOS 
          ? 'https://api.vietqr.io/v2/ios-app-deeplinks'
          : 'https://api.vietqr.io/v2/android-app-deeplinks';
        
        const response = await fetch(apiUrl);
        const data: BankAppsResponse = await response.json();

        // Try to find matching bank app based on user's bank code first, then bank name
        if (currentUser?.bankAccount) {
          let matchingApp: BankApp | undefined;
          
          
          // Try to match by bank code first (more reliable)
          if (currentUser.bankAccount.bankCode) {
            matchingApp = data.apps.find(app => 
              app.appId.toLowerCase() === currentUser.bankAccount.bankCode.toLowerCase()
            );
          }
          
          // If no match by bank code, try to match by bank name
          if (!matchingApp && currentUser.bankAccount.bankName) {
            matchingApp = data.apps.find(app => 
              app.bankName.toLowerCase().includes(currentUser.bankAccount.bankName.toLowerCase()) ||
              currentUser.bankAccount.bankName.toLowerCase().includes(app.bankName.toLowerCase())
            );
          }
          
          setUserBankApp(matchingApp || null);
        }
      } catch (error) {
        console.error('BankDeepLinkButton: Error loading bank apps:', error);
      } finally {
        setIsLoading(false);
      }
    };

    loadBankApps();
  }, [hasBankAccount, isMobile, isIOS, currentUser?.bankAccount?.bankCode, currentUser?.bankAccount?.bankName]);

  // Don't show if user doesn't have bank account or not on mobile
  if (!hasBankAccount || !isMobile) {
    return null;
  }

  const handleOpenBankApp = () => {
    if (userBankApp) {
      window.open(userBankApp.deeplink, '_blank');
    }
  };

  return (
    <div>
      <Button type="button" variant="ink" className="w-full" disabled={isLoading || !userBankApp} onClick={handleOpenBankApp}>
        <Smartphone /> {isLoading ? "Đang tìm app ngân hàng…" : userBankApp ? `Mở ${userBankApp.appName} để chuyển` : "Không tìm thấy app ngân hàng của bạn"}
      </Button>
    </div>
  );
}
