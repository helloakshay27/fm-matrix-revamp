import React from "react";
import { AnalyticsDonut } from "@/components/analytics-ui";
import {
  EmptyState,
  RenewableCardFrame,
  RenewableEnergyCardProps,
  useRenewableAreaFilter,
  useRenewableEndpoint,
  yearFromDate,
} from "./renewableEnergyShared";

interface BreakdownResponse {
  data?: { wind?: number; solar?: number; hydro?: number; iex_gdam?: number };
}

const SLICES = [
  { key: "hydro", name: "Total Hydro Per" },
  { key: "iex_gdam", name: "Total IEX GDAM Perc" },
  { key: "solar", name: "Total Solar Perc" },
  { key: "wind", name: "Total wind Perc" },
] as const;

const RenewableEnergyBreakdownCard: React.FC<RenewableEnergyCardProps> = ({
  startDate,
  endDate,
  siteName,
}) => {
  const { areas, area, setArea, areaParam } = useRenewableAreaFilter(siteName, yearFromDate(endDate));
  const { data, loading, error, reload } = useRenewableEndpoint<BreakdownResponse>(
    "/pms/assets/renewable_energy_breakdown.json",
    { from_date: startDate, to_date: endDate, site: siteName, area: areaParam }
  );

  const chartData = SLICES.map((s) => ({
    name: s.name,
    value: Number(data?.data?.[s.key] ?? 0),
  }));
  const slices = chartData.filter((d) => d.value > 0);
  const hasData = slices.length > 0;

  return (
    <RenewableCardFrame
      title="Total Renewable Energy Breakdown"
      subtitle={hasData ? `${slices[0] ? [...slices].sort((x, y) => y.value - x.value)[0].name : ""} leads at ${Math.max(...slices.map((d) => d.value)).toFixed(1)}%` : undefined}
      info="Share of renewable energy by source (hydro, IEX GDAM, solar, wind) for the selected period"
      areas={areas}
      area={area}
      onAreaChange={setArea}
      loading={loading}
      error={error}
      onRefresh={reload}
    >
      {!hasData ? (
        <EmptyState />
      ) : (
        <AnalyticsDonut data={slices.map((d) => ({ name: d.name, value: Number(d.value.toFixed(2)) }))} totalLabel="Total %" />
      )}
    </RenewableCardFrame>
  );
};

export default RenewableEnergyBreakdownCard;
