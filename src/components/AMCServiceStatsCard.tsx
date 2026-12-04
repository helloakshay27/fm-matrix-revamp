import React from "react";
import { CheckCircle, Clock, AlertTriangle } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { AnalyticsCard, AnalyticsDonut, AnalyticsKpiCard, AnalyticsKpiGrid } from "@/components/analytics-ui";

interface AMCServiceStatsCardProps {
  data: Array<{
    type: string;
    count: number;
    percentage: number;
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

const STATUS_META: Record<string, { color: string; Icon: React.ElementType }> = {
  Completed: { color: "#12A150", Icon: CheckCircle },
  Pending: { color: "#F2A312", Icon: Clock },
  Overdue: { color: "#E5484D", Icon: AlertTriangle },
};
const FALLBACK = ["#5A4BE0", "#2F6FE0", "#12A150"];

export const AMCServiceStatsCard: React.FC<AMCServiceStatsCardProps> = ({ data, className, onDownload }) => {
  const { toast } = useToast();

  const handleDownload = async () => {
    if (!onDownload) return;
    try {
      await onDownload();
      toast({ title: "Success", description: "AMC service statistics data downloaded successfully" });
    } catch (error) {
      console.error("Error downloading AMC service statistics data:", error);
      toast({ title: "Error", description: "Failed to download AMC service statistics data", variant: "destructive" });
    }
  };

  const totalServices = data?.reduce((sum, item) => sum + item.count, 0) || 0;
  const overdue = data?.find((d) => d.type === "Overdue")?.count ?? 0;
  const rows = (data ?? []).map((item, i) => ({
    name: item.type,
    value: item.count,
    color: STATUS_META[item.type]?.color ?? FALLBACK[i % FALLBACK.length],
  }));

  return (
    <AnalyticsCard
      title="Service Statistics"
      subtitle={totalServices ? `${overdue} of ${totalServices.toLocaleString()} services are overdue` : undefined}
      onDownload={onDownload ? handleDownload : undefined}
      className={`h-full ${className ?? ""}`}
    >
      {data && data.length > 0 && totalServices > 0 ? (
        <div className="space-y-6">
          <AnalyticsKpiGrid columns={Math.min(data.length, 3)}>
            {data.map((item, index) => {
              const Icon = STATUS_META[item.type]?.Icon ?? CheckCircle;
              return (
                <AnalyticsKpiCard
                  key={index}
                  label={item.type}
                  value={item.count.toLocaleString()}
                  detail={`${item.percentage.toFixed(1)}% of total`}
                  icon={<Icon className="w-[18px] h-[18px]" />}
                  delay={index}
                />
              );
            })}
          </AnalyticsKpiGrid>
          <AnalyticsDonut data={rows} emphasis={overdue > 0 ? "Overdue" : undefined} />
        </div>
      ) : (
        <div className="an-empty">No AMC service data found for the selected date range</div>
      )}
    </AnalyticsCard>
  );
};
