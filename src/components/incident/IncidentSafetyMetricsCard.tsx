import React from "react";
import { ShieldAlert } from "lucide-react";
import { AnalyticsCard, AnalyticsKpiCard, AnalyticsKpiGrid } from "@/components/analytics-ui";

interface IncidentSafetyMetricsCardProps {
  data: unknown;
  loading?: boolean;
}

type ApiRecord = Record<string, unknown>;

// Confirmed live shape of GET /incident_dashboard/safety_metrics.json —
// unlike most other not-yet-confirmed endpoints in this app, this one HAS
// been checked against a real response:
//   {
//     success, message,
//     card_incidentNearMissAndGoodCatch: { response: <number>, info: {...}, ... },
//     card_incidentPerSquareFit:          { response: <number>, info: {...}, ... },
//     get_SafeManHours:                   { response: <number>, info: {...}, ... },
//   }
// Each metric is its own sub-object keyed by a card_*/get_* name, with the
// actual number under `.response` and a human-readable blurb under
// `.info.info` (falling back to `.info.formula`/`.info.Formula`).
//
// LTIR and Zero Incident Days did NOT appear anywhere in the confirmed
// response — the backend may not have those two cards implemented yet, or
// they're conditional on data this sample didn't have. Their key names below
// are therefore still guesses (several candidates), so they'll render 0
// until confirmed for real.
function getCard(record: ApiRecord | null, keys: string[]): ApiRecord | null {
  if (!record) return null;
  for (const key of keys) {
    const value = record[key];
    if (value && typeof value === "object" && !Array.isArray(value)) return value as ApiRecord;
  }
  return null;
}

function cardValue(card: ApiRecord | null): number {
  if (!card) return 0;
  const value = card["response"];
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (typeof value === "string" && value.trim() !== "" && !Number.isNaN(Number(value))) return Number(value);
  return 0;
}

function cardInfo(card: ApiRecord | null): string | undefined {
  const info = card?.["info"];
  if (!info || typeof info !== "object") return undefined;
  const row = info as ApiRecord;
  for (const key of ["info", "formula", "Formula"]) {
    const value = row[key];
    if (typeof value === "string" && value.trim() !== "") return value;
  }
  return undefined;
}

// LTIR and Zero Incident Days come from /incident_dashboard/incident_kpis.json
// (merged into the data as `incident_kpis`):
//   { zero_incident_days: number, ltir: { injuries, work_hours, value }, ... }
function kpiNumber(value: unknown): number {
  return typeof value === "number" && Number.isFinite(value) ? value : 0;
}

const METRICS: { label: string; cardKeys: string[]; kpi?: (kpis: ApiRecord | null) => number }[] = [
  {
    label: "LTIR",
    cardKeys: [],
    kpi: (kpis) => kpiNumber((kpis?.["ltir"] as ApiRecord | undefined)?.["value"]),
  },
  {
    label: "Zero Incident Days",
    cardKeys: [],
    kpi: (kpis) => kpiNumber(kpis?.["zero_incident_days"]),
  },
  {
    label: "Incident Per Million Sq Ft Per Annum",
    cardKeys: ["card_incidentPerSquareFit", "card_incidentPerMillionSqFt"],
  },
  {
    label: "Incident Near Miss Good Catch Per Million Sq Ft Per Annum",
    cardKeys: ["card_incidentNearMissAndGoodCatch"],
  },
  {
    label: "Safe Man-Hours",
    cardKeys: ["get_SafeManHours", "card_SafeManHours"],
  },
];

const IncidentSafetyMetricsCard: React.FC<IncidentSafetyMetricsCardProps> = ({ data, loading = false }) => {
  const record = data && typeof data === "object" && !Array.isArray(data) ? (data as ApiRecord) : null;

  const kpis =
    record?.["incident_kpis"] && typeof record["incident_kpis"] === "object"
      ? (record["incident_kpis"] as ApiRecord)
      : null;

  const cards = METRICS.map(({ label, cardKeys, kpi }) => {
    const card = getCard(record, cardKeys);
    return {
      label,
      value: kpi ? kpi(kpis) : cardValue(card),
      info: cardInfo(card),
    };
  });

  return (
    <AnalyticsCard title="Incident Summary" loading={loading}>
      <AnalyticsKpiGrid columns={5}>
        {cards.map((card, index) => (
          <AnalyticsKpiCard
            key={card.label}
            label={card.label}
            value={loading ? "--" : Number(card.value).toLocaleString()}
            detail={card.info}
            icon={<ShieldAlert size={18} />}
            delay={index}
          />
        ))}
      </AnalyticsKpiGrid>
    </AnalyticsCard>
  );
};

export default IncidentSafetyMetricsCard;
