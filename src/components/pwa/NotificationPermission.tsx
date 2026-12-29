import React, { useState, useEffect } from 'react';
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Bell, BellOff, AlertTriangle } from "lucide-react";
import { 
  getNotificationPermissionStatus, 
  isPushNotificationSupported, 
  requestPushPermission,
  sendTestPushNotification
} from '@/utils/pwaUtils';

interface NotificationPermissionProps {
  onClose?: () => void;
  showOnlyIfNotGranted?: boolean;
}

export function NotificationPermission({ 
  onClose, 
  showOnlyIfNotGranted = true 
}: NotificationPermissionProps) {
  const [permissionStatus, setPermissionStatus] = useState<'default' | 'granted' | 'denied' | 'unsupported'>('default');
  const [isLoading, setIsLoading] = useState(false);
  const [showCard, setShowCard] = useState(false);

  useEffect(() => {
    const checkPermission = async () => {
      const status = await getNotificationPermissionStatus();
      setPermissionStatus(status as any);
      
      // Only show the card if:
      // 1. Notifications are supported
      // 2. AND (permission is not granted OR we want to show regardless of permission status)
      setShowCard(
        status !== 'unsupported' && 
        (!showOnlyIfNotGranted || status !== 'granted')
      );
    };
    
    checkPermission();
  }, [showOnlyIfNotGranted]);

  const handleRequestPermission = async () => {
    setIsLoading(true);
    try {
      const granted = await requestPushPermission();
      setPermissionStatus(granted ? 'granted' : 'denied');
      
      // If granted, send a test notification
      if (granted) {
        setTimeout(() => {
          sendTestPushNotification();
        }, 1000);
      }
    } catch (error) {
      console.error('Error requesting permission:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleClose = () => {
    setShowCard(false);
    onClose?.();
  };

  if (!showCard) return null;

  return (
    <Card className="w-full max-w-md mx-auto shadow-float border-0 rounded-[28px] animate-in fade-in-50 slide-in-from-top-5 duration-300">
      <CardHeader className="space-y-1">
        <div className="flex items-center justify-between">
          <CardTitle className="text-xl font-semibold">
            {permissionStatus === 'granted' ? 'Đã bật thông báo' : 'Bật thông báo'}
          </CardTitle>
          {permissionStatus === 'granted' && <Bell className="h-5 w-5 text-primary" />}
          {permissionStatus === 'denied' && <BellOff className="h-5 w-5 text-destructive" />}
          {permissionStatus === 'default' && <Bell className="h-5 w-5 text-primary" />}
        </div>
        <CardDescription>
          {permissionStatus === 'granted' 
            ? 'Bạn sẽ nhận thông báo về giao dịch và các cập nhật quan trọng.'
            : permissionStatus === 'denied'
              ? 'Bạn đã chặn thông báo. Hãy bật lại trong cài đặt trình duyệt.'
              : 'Nhận thông báo khi có giao dịch mới và cập nhật quan trọng.'}
        </CardDescription>
      </CardHeader>
      <CardContent>
        {permissionStatus === 'denied' && (
          <div className="bg-tint-yellow/40 p-3 rounded-2xl flex items-start gap-3 text-sm">
            <AlertTriangle className="h-5 w-5 text-foreground/60 flex-shrink-0 mt-0.5" />
            <p>
              Thông báo đang bị chặn. Để bật lại, hãy mở cài đặt trình duyệt
              và tìm mục quyền của trang web này.
            </p>
          </div>
        )}
        {!isPushNotificationSupported() && (
          <div className="bg-tint-yellow/40 p-3 rounded-2xl flex items-start gap-3 text-sm">
            <AlertTriangle className="h-5 w-5 text-foreground/60 flex-shrink-0 mt-0.5" />
            <p>
              Trình duyệt của bạn không hỗ trợ thông báo đẩy.
              Hãy thử Chrome, Firefox hoặc Edge bản mới.
            </p>
          </div>
        )}
      </CardContent>
      <CardFooter className="flex justify-between">
        <Button variant="outline" onClick={handleClose}>
          {permissionStatus === 'granted' ? 'Đóng' : 'Để sau'}
        </Button>
        {permissionStatus === 'default' && (
          <Button 
            onClick={handleRequestPermission} 
            disabled={isLoading || !isPushNotificationSupported()}
            className="gap-2"
          >
            {isLoading ? 'Đang xin quyền...' : 'Bật thông báo'}
            {!isLoading && <Bell className="h-4 w-4" />}
          </Button>
        )}
        {permissionStatus === 'denied' && (
          <Button 
            variant="default"
            onClick={() => window.open('about:preferences#permissions', '_blank')}
          >
            Mở cài đặt
          </Button>
        )}
      </CardFooter>
    </Card>
  );
}
