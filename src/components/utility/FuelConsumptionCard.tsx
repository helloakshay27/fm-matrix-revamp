import React from "react";
import { AnalyticsCard, AnalyticsKpiCard, AnalyticsKpiGrid } from '@/components/analytics-ui';

interface Props {
  data: any;
}

const EXTRA_FIELD_LABELS: Record<string, string> = {
  fuel_consumption: "Fuel Consumption",
  factor: "Factor",
  area: "Area (sq ft)",
  power_value: "Power Value",
  incidents: "Incidents",
};

function humanize(key: string): string {
  return EXTRA_FIELD_LABELS[key] ?? key.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
}

function formatVal(val: unknown): string {
  return val !== null && val !== undefined && val !== "" && !Number.isNaN(Number(val))
    ? Number(val).toLocaleString(undefined, { maximumFractionDigits: 2 })
    : "0";
}

// GET /utility_dashboard/card_fuel_consumption.json?site_id=..&from_date=..&to_date=..
// responds with:
//   { "success": 1, "message": "get successfully", "response": { "fuel_consumption": 8.44 } }
// The headline number lives under `response.fuel_consumption` (not directly under
// `response`), so unwrap it — while still tolerating a flat numeric `response`.
const FuelConsumptionCard: React.FC<Props> = ({ data }) => {
  const root = data?.data ?? data ?? {};
  const response = root?.response ?? {};

  const responseEntries: Array<[string, unknown]> =
    response !== null && typeof response === "object"
      ? Object.entries(response as Record<string, unknown>)
      : [["fuel_consumption", response]];

  const stats = responseEntries
    .filter(
      ([, val]) =>
        typeof val === "number" ||
        (typeof val === "string" && val.trim() !== "" && !Number.isNaN(Number(val)))
    )
    .map(([key, val]) => ({ label: humanize(key), value: formatVal(val) }));

  // Never render an empty card if the API shape changes unexpectedly
  const displayStats = stats.length ? stats : [{ label: "Fuel Consumption", value: "0" }];

  return (
    <AnalyticsCard title="Fuel Consumption">
      <AnalyticsKpiGrid columns={4}>
        {displayStats.map((s, i) => (
          <AnalyticsKpiCard key={s.label} label={s.label} value={s.value} delay={i} />
        ))}
      </AnalyticsKpiGrid>
    </AnalyticsCard>
  );
};

export default FuelConsumptionCard;
