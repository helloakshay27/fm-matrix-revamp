import React, { useState, useEffect, useCallback } from "react";
import { RefreshCw, Download } from "lucide-react";
import { AnalyticsCard, AnalyticsKpiCard, AnalyticsKpiGrid } from "@/components/analytics-ui";
import { getFullUrl, getAuthenticatedFetchOptions } from "@/config/apiConfig";

interface WaterConsumptionTopManagementCardProps {
  startDate?: string;
  endDate?: string;
  /** Comma-separated site ids from the dashboard filter; falls back to localStorage. */
  siteIds?: string;
}

type ApiRecord = Record<string, unknown>;

interface TileConfig {
  key: string;
  label: string;
  unit: string;
  endpoint: string;
  defaultInfo: string;
}

const TILES: TileConfig[] = [
  {
    key: "totalSourced",
    label: "Total Sourced",
    unit: "KL",
    endpoint: "/utility_dashboard/card_total_water_consumption",
    defaultInfo: "Total water sourced across all inlets.",
  },
  {
    key: "domestic",
    label: "Domestic Outlet",
    unit: "KL",
    endpoint: "/utility_dashboard/card_water_consumption_cards",
    defaultInfo: "Water consumed via the domestic outlet.",
  },
  {
    key: "flushing",
    label: "Flushing Outlet",
    unit: "KL",
    endpoint: "/utility_dashboard/site_wise_water_flushing",
    defaultInfo: "Water consumed via the flushing outlet.",
  },
  {
    key: "irrigation",
    label: "Irrigation Outlet",
    unit: "KL",
    endpoint: "/utility_dashboard/site_wise_water_irrigation",
    defaultInfo: "Water consumed via the irrigation outlet.",
  },
];

// The 4 endpoints below haven't been hit against a live backend from this
// environment, so each value is read tolerantly — same flat
// { response, info: { info | formula } } shape already assumed for the
// sibling card_*/site_wise_* utility endpoints elsewhere in this app
// (EnergyIntensityCard, CarbonEmissionCard, FuelConsumptionCard,
// PowerConsumptionTopManagementCard) — instead of trusting one exact field
// name.
function pickNumber(raw: unknown): number {
  if (raw == null) return 0;
  if (typeof raw === "number" && Number.isFinite(raw)) return raw;
  if (typeof raw !== "object") return 0;
  const record = raw as ApiRecord;
  const root = (record["data"] as ApiRecord) ?? record;
  const value = root["response"];
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (typeof value === "string" && value.trim() !== "" && !Number.isNaN(Number(value))) return Number(value);
  return 0;
}

function pickInfo(raw: unknown): string | undefined {
  if (!raw || typeof raw !== "object") return undefined;
  const record = raw as ApiRecord;
  const root = (record["data"] as ApiRecord) ?? record;
  const info = root["info"];
  if (!info || typeof info !== "object") return undefined;
  const infoRecord = info as ApiRecord;
  for (const key of ["info", "formula", "Formula"]) {
    const value = infoRecord[key];
    if (typeof value === "string" && value.trim() !== "") return value;
  }
  return undefined;
}

function downloadTileCsv(label: string, unit: string, value: number) {
  const csv = `Metric,Value,Unit,Generated At\n"${label}",${value},${unit},${new Date().toISOString()}\n`;
  const blob = new Blob([csv], { type: "text/csv" });
  const url = window.URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `${label.toLowerCase().replace(/[^a-z0-9]+/g, "-")}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.URL.revokeObjectURL(url);
}

const WaterConsumptionTopManagementCard: React.FC<WaterConsumptionTopManagementCardProps> = ({
  startDate,
  endDate,
  siteIds,
}) => {
  const [rawByKey, setRawByKey] = useState<Record<string, unknown>>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const siteId = siteIds || localStorage.getItem("selectedSiteId") || "";
      const fromDate = startDate || "2020-01-01";
      const toDate = endDate || new Date().toISOString().split("T")[0];
      const params = new URLSearchParams({ from_date: fromDate, to_date: toDate });
      if (siteId) params.set("site_id", siteId);
      const qs = params.toString();

      const responses = await Promise.all(
        TILES.map((tile) => fetch(`${getFullUrl(tile.endpoint)}?${qs}`, getAuthenticatedFetchOptions()))
      );

      responses.forEach((res, idx) => {
        if (!res.ok) throw new Error(`HTTP ${res.status} (${TILES[idx].label})`);
      });

      const bodies = await Promise.all(responses.map((res) => res.json()));
      const next: Record<string, unknown> = {};
      TILES.forEach((tile, idx) => {
        next[tile.key] = bodies[idx];
      });
      setRawByKey(next);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load data");
    } finally {
      setLoading(false);
    }
  }, [startDate, endDate, siteIds]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  return (
    <AnalyticsCard
      title="Water Consumption Top Management"
      info="Consumption totals for the selected sites and period."
      actions={
        <button
          type="button"
          className="an-gbtn"
          title="Refresh"
          aria-label="Refresh"
          data-no-drag="true"
          onClick={fetchData}
        >
          <RefreshCw size={16} className={loading ? "animate-spin" : ""} />
        </button>
      }
      loading={loading}
    >
      {error ? <div className="an-empty">{error}</div> : null}
      {!error ? (
        <AnalyticsKpiGrid columns={4} flush>
          {TILES.map((tile, idx) => {
            const raw = rawByKey[tile.key];
            const value = pickNumber(raw);
            const info = pickInfo(raw) ?? tile.defaultInfo;
            return (
              <AnalyticsKpiCard
                key={tile.key}
                label={tile.label}
                value={`${value.toLocaleString()} ${tile.unit}`}
                delay={idx}
                detail={
                  <span className="flex items-center justify-between gap-2" title={info}>
                    <span className="truncate">{info}</span>
                    <button
                      type="button"
                      className="an-gbtn tile-download"
                      style={{ width: 24, height: 24, flexShrink: 0 }}
                      title="Download"
                      aria-label="Download"
                      data-no-drag="true"
                      onClick={() => downloadTileCsv(tile.label, tile.unit, value)}
                    >
                      <Download size={14} />
                    </button>
                  </span>
                }
              />
            );
          })}
        </AnalyticsKpiGrid>
      ) : null}
    </AnalyticsCard>
  );
};

export default WaterConsumptionTopManagementCard;
