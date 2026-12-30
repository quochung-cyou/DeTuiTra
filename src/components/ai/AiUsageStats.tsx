import { useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Fund } from "@/types";

export function AiUsageStats({ fund }: { fund: Fund }) {
  const [showApiInfo, setShowApiInfo] = useState(false);

  return (
    <div className="mb-4">
      <div className="flex justify-between items-center">
        <div className="text-xs text-muted-foreground mb-2">Thống kê sử dụng:</div>
        <button
          onClick={() => setShowApiInfo(!showApiInfo)}
          className="text-xs text-primary hover:underline"
        >
          {showApiInfo ? "Ẩn chi tiết" : "Xem chi tiết"}
        </button>
      </div>
      <div className="bg-muted/30 p-3 rounded-md text-sm">
        <div className="flex justify-between mb-1">
          <span>Hôm nay:</span>
          <span className="font-medium">{fund.aiUsageStats?.todayCalls || 0} lượt</span>
        </div>
        <div className="flex justify-between">
          <span>Tổng:</span>
          <span className="font-medium">{fund.aiUsageStats?.totalCalls || 0} lượt</span>
        </div>

        {showApiInfo && (
          <div className="mt-3 pt-3 border-t border-border">
            <div className="text-xs font-medium mb-2">API Keys:</div>
            {fund.aiApiKeys && fund.aiApiKeys.length > 0 ? (
              <div className="space-y-2">
                {fund.aiApiKeys.map((apiKey) => (
                  <div key={apiKey.id} className="flex items-center justify-between">
                    <div>
                      <span className={`inline-block w-2 h-2 rounded-full mr-2 ${apiKey.isActive ? 'bg-green-500' : 'bg-red-500'}`}></span>
                      <span className="text-xs">{apiKey.label}</span>
                    </div>
                    <Badge variant="outline" className="text-xs">{apiKey.provider}</Badge>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-xs text-muted-foreground">Chưa có API key nào được cấu hình</div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
