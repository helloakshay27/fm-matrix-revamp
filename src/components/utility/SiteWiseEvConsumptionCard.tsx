import React, { useMemo } from "react";
import { AnalyticsCard, AnalyticsBarList } from "@/components/analytics-ui";

interface SiteWiseEvConsumptionCardProps {
  data: any;
  onDownload?: () => void;
}

export const SiteWiseEvConsumptionCard: React.FC<SiteWiseEvConsumptionCardProps> = ({
  data,
  onDownload,
}) => {
  const chartData = useMemo(() => {
    if (!data?.response) return [];
    return Object.entries(data.response).map(([site, values]: [string, any]) => ({
      site: site.trim(),
      ev: parseFloat(values.ev) || 0,
    }));
  }, [data]);

  const handleDownload = () => {
    const csvContent = [
      ["Site", "EV Consumption (kWh)"],
      ...chartData.map((item) => [item.site, item.ev]),
    ]
      .map((row) => row.join(","))
      .join("\n");

    const blob = new Blob([csvContent], { type: "text/csv" });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "site_wise_ev_consumption.csv";
    a.click();
    window.URL.revokeObjectURL(url);
  };

  const totalEv = chartData.reduce((sum, d) => sum + d.ev, 0);
  const hasData = !!data && chartData.some((d) => d.ev > 0);

  return (
    <AnalyticsCard
      title="Site Wise EV Consumption"
      subtitle={hasData ? `${totalEv.toLocaleString(undefined, { maximumFractionDigits: 2 })} kWh across ${chartData.length} sites` : undefined}
      info="Total EV energy consumption (in kWh) broken down by site."
      onDownload={onDownload}
    >
      {hasData ? (
        <AnalyticsBarList
          data={[...chartData].sort((a, b) => b.ev - a.ev).map((d) => ({ name: d.site, value: d.ev }))}
          unit="kWh"
        />
      ) : (
        <div className="an-empty">No data available for the selected period</div>
      )}
    </AnalyticsCard>
  );
};
