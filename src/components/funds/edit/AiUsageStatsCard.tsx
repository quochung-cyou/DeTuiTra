import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Fund } from "@/types";

interface AiUsageStatsCardProps {
  stats: NonNullable<Fund["aiUsageStats"]>;
}

export function AiUsageStatsCard({ stats }: AiUsageStatsCardProps) {
  return (
    <Card className="mt-4">
      <CardHeader>
        <CardTitle>Thống kê sử dụng AI</CardTitle>
        <CardDescription>
          Thông kê lượt gọi API AI trong quỹ của bạn
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="space-y-2">
          <div className="flex justify-between">
            <span>Gọi API hôm nay:</span>
            <span className="font-bold">{stats.todayCalls || 0}</span>
          </div>
          <div className="flex justify-between">
            <span>Tổng số lượt gọi:</span>
            <span className="font-bold">{stats.totalCalls || 0}</span>
          </div>
          {stats.history && stats.history.length > 0 && (
            <div className="pt-4">
              <h4 className="text-sm font-medium mb-2">Lịch sử sử dụng (30 ngày gần đây)</h4>
              <div className="space-y-1 max-h-32 overflow-y-auto pr-2">
                {stats.history.map((day, index) => (
                  <div key={index} className="flex justify-between text-sm">
                    <span>{day.date}</span>
                    <span>{day.calls} lượt</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
