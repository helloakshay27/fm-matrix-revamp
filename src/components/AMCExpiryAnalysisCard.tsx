import React from "react";
import { TrendingUp, AlertTriangle, Clock } from "lucide-react";
import { XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, AreaChart, Area } from "recharts";
import { useToast } from "@/hooks/use-toast";
import { AnalyticsCard, AnalyticsKpiCard, AnalyticsKpiGrid } from "@/components/analytics-ui";

interface AMCExpiryAnalysisCardProps {
  data: Array<{
    period: string;
    expiringCount: number;
    expiredCount: number;
  }> | null;
  className?: string;
  onDownload?: () => Promise<void>;
  colorPalette?: {
    primary: string;
    secondary: string;
    tertiary: string;
    primaryLight: string;
    secondaryLight: string;
    tertiaryLight: string;
  };
  headerClassName?: string;
}

const TICK = { fill: "rgba(26,26,24,.48)", fontSize: 11 };

export const AMCExpiryAnalysisCard: React.FC<AMCExpiryAnalysisCardProps> = ({ data, className, onDownload }) => {
  const { toast } = useToast();

  const handleDownload = async () => {
    if (!onDownload) return;
    try {
      await onDownload();
      toast({ title: "Success", description: "AMC expiry analysis data downloaded successfully" });
    } catch (error) {
      console.error("Error downloading AMC expiry analysis data:", error);
      toast({ title: "Error", description: "Failed to download AMC expiry analysis data", variant: "destructive" });
    }
  };

  const has = !!data && data.length > 0;
  const expired = data?.find((i) => i.period === "Expired")?.expiredCount || 0;
  const n30 = data?.find((i) => i.period === "Next 30 Days")?.expiringCount || 0;
  const n60 = data?.find((i) => i.period === "Next 60 Days")?.expiringCount || 0;
  const n90 = data?.find((i) => i.period === "Next 90 Days")?.expiringCount || 0;

  return (
    <AnalyticsCard
      title="Expiry Analysis"
      subtitle={has ? `${expired} expired, ${n30} more expiring within 30 days` : undefined}
      onDownload={onDownload ? handleDownload : undefined}
      className={`h-full ${className ?? ""}`}
    >
      {has ? (
        <div>
          <AnalyticsKpiGrid columns={4}>
            <AnalyticsKpiCard label="Expired" value={expired.toLocaleString()} icon={<AlertTriangle className="w-[18px] h-[18px]" style={{ color: "#E5484D" }} />} delay={0} />
            <AnalyticsKpiCard label="30 Days" value={n30.toLocaleString()} icon={<Clock className="w-[18px] h-[18px]" />} delay={1} />
            <AnalyticsKpiCard label="60 Days" value={n60.toLocaleString()} icon={<Clock className="w-[18px] h-[18px]" />} delay={2} />
            <AnalyticsKpiCard label="90 Days" value={n90.toLocaleString()} icon={<TrendingUp className="w-[18px] h-[18px]" />} delay={3} />
          </AnalyticsKpiGrid>
          <div className="text-[12px] mb-2" style={{ color: "rgba(26,26,24,.48)" }}>
            AMC expiry forecast
          </div>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={data!.filter((item) => item.period !== "Expired")} margin={{ top: 10, right: 16, left: 0, bottom: 0 }}>
                <defs>
                  <linearGradient id="expiringGradient" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#5A4BE0" stopOpacity={0.18} />
                    <stop offset="95%" stopColor="#5A4BE0" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid vertical={false} stroke="rgba(26,26,24,.08)" />
                <XAxis dataKey="period" tick={TICK} axisLine={false} tickLine={false} />
                <YAxis tick={TICK} axisLine={false} tickLine={false} allowDecimals={false} />
                <Tooltip
                  contentStyle={{ background: "#fff", border: "1px solid rgba(26,26,24,.09)", borderRadius: 10, boxShadow: "none", fontSize: 12 }}
                  labelStyle={{ color: "#1A1A18", fontWeight: 600 }}
                />
                <Area
                  type="monotone"
                  dataKey="expiringCount"
                  stroke="#5A4BE0"
                  strokeWidth={2}
                  fill="url(#expiringGradient)"
                  dot={{ fill: "#5A4BE0", strokeWidth: 0, r: 3 }}
                  activeDot={{ r: 5, fill: "#5A4BE0", stroke: "#ffffff", strokeWidth: 2 }}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
      ) : (
        <div className="an-empty">No AMC expiry analysis data available for the selected date range</div>
      )}
    </AnalyticsCard>
  );
};
