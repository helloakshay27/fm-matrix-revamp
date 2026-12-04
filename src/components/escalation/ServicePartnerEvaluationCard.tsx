import React from "react";
import { AnalyticsCard, AnalyticsTable } from "@/components/analytics-ui";

interface ServicePartnerEvaluationCardProps {
  data: unknown;
}

type ApiRecord = Record<string, unknown>;

// GET /escalation_dashboard/service_partner_evaluation.json hasn't been hit
// against a live backend from this environment, so the row shape is fully
// unknown. Rather than guess exact column names and risk showing nothing (as
// happened with cause_wise_incidents/safety_metrics before their real shapes
// were confirmed), this renders whatever columns the first row actually has
// — humanized from their key names — so real data always shows up, however
// the backend happens to name its fields.
function extractRows(raw: unknown): ApiRecord[] {
  if (Array.isArray(raw)) return raw.filter((r): r is ApiRecord => !!r && typeof r === "object");
  if (raw && typeof raw === "object") {
    const record = raw as ApiRecord;
    const resp = record["response"];
    if (Array.isArray(resp)) return resp.filter((r): r is ApiRecord => !!r && typeof r === "object");
  }
  return [];
}

function humanize(key: string): string {
  return key.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
}

function formatCell(value: unknown): string {
  if (value == null) return "-";
  if (typeof value === "number") return value.toLocaleString();
  if (typeof value === "object") return JSON.stringify(value);
  return String(value);
}

const MAX_COLUMNS = 6;

const ServicePartnerEvaluationCard: React.FC<ServicePartnerEvaluationCardProps> = ({ data }) => {
  const rows = extractRows(data);
  const columns = rows.length > 0 ? Object.keys(rows[0]).slice(0, MAX_COLUMNS) : [];
  const tableRows = rows.map((r, i) => ({ ...r, __sr: i + 1 }));

  return (
    <AnalyticsCard title="Service Partner Evaluation" subtitle={rows.length ? `${rows.length} records` : undefined}>
      <AnalyticsTable
        storageKey="exec-service-partner-evaluation"
        data={tableRows}
        columns={[{ key: "__sr", label: "Sr." }, ...columns.map((c) => ({ key: c, label: humanize(c) }))]}
        emptyMessage="No data available for the selected period"
        renderCell={(row, key) => (key === "__sr" ? row.__sr : formatCell(row[key]))}
      />
    </AnalyticsCard>
  );
};

export default ServicePartnerEvaluationCard;
