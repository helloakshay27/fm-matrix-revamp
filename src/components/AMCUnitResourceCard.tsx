import React from "react";
import { useToast } from "@/hooks/use-toast";
import { AnalyticsCard, AnalyticsDonut } from "@/components/analytics-ui";

interface AMCUnitResourceCardProps {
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

const COLORS = ["#5A4BE0", "#2F6FE0", "#12A150", "rgba(90,75,224,.5)", "rgba(47,111,224,.5)"];

export const AMCUnitResourceCard: React.FC<AMCUnitResourceCardProps> = ({ data, className, onDownload }) => {
  const { toast } = useToast();

  const handleDownload = async () => {
    if (!onDownload) return;
    try {
      await onDownload();
      toast({ title: "Success", description: "AMC unit resource data downloaded successfully" });
    } catch (error) {
      console.error("Error downloading AMC unit resource data:", error);
      toast({ title: "Error", description: "Failed to download AMC unit resource data", variant: "destructive" });
    }
  };

  const rows = (data ?? []).map((item, i) => ({ name: item.type, value: item.count, color: COLORS[i % COLORS.length] }));
  const total = rows.reduce((s, r) => s + r.value, 0);
  const top = [...rows].sort((a, b) => b.value - a.value)[0];

  return (
    <AnalyticsCard
      title="Unit Resource Distribution"
      subtitle={top && total ? `${total.toLocaleString()} units, mostly ${top.name}` : undefined}
      onDownload={onDownload ? handleDownload : undefined}
      className={`h-full ${className ?? ""}`}
    >
      {rows.length ? (
        <AnalyticsDonut data={rows} totalLabel="Total Units" emphasis={top?.name} />
      ) : (
        <div className="an-empty">No AMC unit resource data available for the selected date range</div>
      )}
    </AnalyticsCard>
  );
};
