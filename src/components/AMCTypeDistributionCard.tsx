import React from "react";
import { useToast } from "@/hooks/use-toast";
import { AnalyticsCard, AnalyticsDonut } from "@/components/analytics-ui";

interface AMCTypeDistributionCardProps {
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

const COLORS = ["#5A4BE0", "#2F6FE0", "#12A150"];

export const AMCTypeDistributionCard: React.FC<AMCTypeDistributionCardProps> = ({ data, className, onDownload }) => {
  const { toast } = useToast();

  const handleDownload = async () => {
    if (!onDownload) return;
    try {
      await onDownload();
      toast({ title: "Success", description: "Breakdown vs preventive visit data downloaded successfully" });
    } catch (error) {
      console.error("Error downloading breakdown vs preventive visit data:", error);
      toast({ title: "Error", description: "Failed to download breakdown vs preventive visit data", variant: "destructive" });
    }
  };

  const rows = (data ?? []).map((item, i) => ({ name: item.type, value: item.count, color: COLORS[i % COLORS.length] }));
  const top = [...rows].sort((a, b) => b.value - a.value)[0];

  return (
    <AnalyticsCard
      title="Type Distribution"
      subtitle={top && top.value > 0 ? `${top.name} accounts for the most visits (${top.value})` : undefined}
      onDownload={onDownload ? handleDownload : undefined}
      className={`h-full ${className ?? ""}`}
    >
      {rows.length ? (
        <AnalyticsDonut data={rows} emphasis={top?.name} />
      ) : (
        <div className="an-empty">No breakdown vs preventive visit data available for the selected date range</div>
      )}
    </AnalyticsCard>
  );
};
