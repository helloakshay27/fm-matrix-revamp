import React from "react";
import { AlertTriangle } from "lucide-react";
import { AnalyticsCard, AnalyticsKpiCard, AnalyticsKpiGrid } from "@/components/analytics-ui";

interface EscalationKpiCardProps {
  data: unknown;
  loading?: boolean;
}

type ApiRecord = Record<string, unknown>;
type NameValueRow = { name: string; value: number };

// GET /escalation_dashboard/escalation_kpis.json?...&type=pie_chart hasn't
// been hit against a live backend from this environment. Two sibling
// "_dashboard" pie/category endpoints in this app (incident's
// cause_wise_incidents, confirmed live) return `response` as an array of
// { name, y } pairs rather than a flat { key: count } object, so — given the
// matching `type=pie_chart` param here — that shape is assumed first, with a
// flat-object fallback, and each of the 5 tiles below is matched by scanning
// row names for a keyword rather than trusting one exact field name.
function extractNameValueRows(raw: unknown): NameValueRow[] {
  if (!raw || typeof raw !== "object") return [];
  const record = raw as ApiRecord;
  const respVal = "response" in record ? record["response"] : raw;

  if (Array.isArray(respVal)) {
    return respVal
      .map((row): NameValueRow | null => {
        if (!row || typeof row !== "object") return null;
        const r = row as ApiRecord;
        const name = typeof r["name"] === "string" && r["name"].trim() !== "" ? (r["name"] as string) : "Unknown";
        const raw = r["y"] ?? r["value"] ?? r["count"];
        const num = typeof raw === "number" ? raw : Number(raw);
        if (!Number.isFinite(num)) return null;
        return { name, value: num };
      })
      .filter((r): r is NameValueRow => r !== null);
  }

  if (respVal && typeof respVal === "object" && !Array.isArray(respVal)) {
    return Object.entries(respVal as ApiRecord)
      .filter(([, v]) => typeof v === "number" || (typeof v === "string" && v.trim() !== "" && !Number.isNaN(Number(v))))
      .map(([key, v]) => ({
        name: key.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase()),
        value: Number(v),
      }));
  }

  return [];
}

function findByKeyword(rows: NameValueRow[], keywords: string[]): number {
  const row = rows.find((r) => keywords.some((k) => r.name.toLowerCase().includes(k)));
  return row ? row.value : 0;
}

const EscalationKpiCard: React.FC<EscalationKpiCardProps> = ({ data, loading = false }) => {
  const rows = extractNameValueRows(data);

  const openCount = findByKeyword(rows, ["open"]);
  const closeCount = findByKeyword(rows, ["close", "closed"]);
  const avgCount = findByKeyword(rows, ["average", "avg"]);
  const execCount = findByKeyword(rows, ["executive"]);

  const cards = [
    { label: "Open Escalations", value: openCount },
    { label: "Close Escalations", value: closeCount },
    { label: "Average Escalations", value: avgCount },
    { label: "Executive Escalations", value: execCount },
    { label: "Open & Close Escalations", value: `${openCount} / ${closeCount}` },
  ];

  return (
    <AnalyticsCard title="Escalation Overview" loading={loading}>
      <AnalyticsKpiGrid columns={5}>
        {cards.map((card, index) => (
          <AnalyticsKpiCard
            key={card.label}
            label={card.label}
            value={loading ? "--" : typeof card.value === "number" ? card.value.toLocaleString() : card.value}
            icon={<AlertTriangle size={18} />}
            delay={index}
          />
        ))}
      </AnalyticsKpiGrid>
    </AnalyticsCard>
  );
};

export default EscalationKpiCard;
