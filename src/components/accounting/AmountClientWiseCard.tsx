import React, { useState, useEffect, useCallback } from "react";
import { AnalyticsCard, AnalyticsTable } from "@/components/analytics-ui";
import { AnRefreshButton, AnError } from "@/components/dashboard/anChartStyle";
import { getFullUrl, getAuthenticatedFetchOptions } from "@/config/apiConfig";

interface AmountClientWiseCardProps {
  startDate?: string;
  endDate?: string;
  /** Comma-separated site ids from the dashboard filter; falls back to localStorage. */
  siteIds?: string;
}

interface ClientRow {
  site_name: string;
  outstanding_amount: number;
  paid_amount: number;
  total_amount: number;
  percentage: number;
}

interface ApiResponse {
  success: number;
  client_outstanding: ClientRow[];
  info?: { formula: string; info: string };
}

const formatINR = (n: number | null | undefined): string => {
  if (n === null || n === undefined) return "₹ 0";
  const num = Number(n);
  if (Number.isNaN(num)) return "₹ 0";
  return `₹ ${num.toLocaleString("en-IN")}`;
};

const COLUMNS = [
  { key: "site_name", label: "Site Name" },
  { key: "total_amount", label: "Total Amount" },
  { key: "paid_amount", label: "Paid Amount" },
  { key: "outstanding_amount", label: "Outstanding Amount" },
  { key: "percentage", label: "Outstanding %" },
];

// Local-time YYYY-MM-DD (toISOString would shift the date back a day in timezones ahead of UTC)
const formatLocalDate = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

const AmountClientWiseCard: React.FC<AmountClientWiseCardProps> = ({
  startDate,
  endDate,
  siteIds,
}) => {
  const [rows, setRows] = useState<ClientRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchData = useCallback(async (signal?: AbortSignal) => {
    // siteIds is passed (even as "") by the dashboard; "" means the site list is still loading.
    const siteId = siteIds ?? localStorage.getItem("selectedSiteId") ?? "";
    if (siteIds !== undefined && !siteId) return;

    setLoading(true);
    setError(null);
    try {
      const fromDate = startDate || "2020-01-01";
      const toDate = endDate || formatLocalDate(new Date());

      const params = new URLSearchParams({
        from_date: fromDate,
        to_date: toDate,
        assets_status: "true",
      });
      if (siteId) params.set("site_id", siteId);

      const url = `${getFullUrl("/pms/account_setups/total_outstanding_amount_client_wise")}?${params.toString()}`;
      const response = await fetch(url, { ...getAuthenticatedFetchOptions(), signal });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const data: ApiResponse = await response.json();
      setRows(Array.isArray(data.client_outstanding) ? data.client_outstanding : []);
    } catch (err) {
      if (err instanceof DOMException && err.name === "AbortError") return;
      setError(err instanceof Error ? err.message : "Failed to load data");
    } finally {
      if (!signal?.aborted) setLoading(false);
    }
  }, [startDate, endDate, siteIds]);

  useEffect(() => {
    // Abort the in-flight request when filters change so a stale response can't overwrite a newer one.
    const controller = new AbortController();
    fetchData(controller.signal);
    return () => controller.abort();
  }, [fetchData]);

  return (
    <AnalyticsCard
      title="Site-wise Outstanding Amount"
      subtitle={rows.length ? `${rows.length} sites` : undefined}
      actions={<AnRefreshButton onClick={() => fetchData()} loading={loading} />}
      loading={loading}
    >
      {error && <AnError message={error} />}
      <AnalyticsTable
        storageKey="exec-amount-client-wise"
        data={rows}
        columns={COLUMNS}
        loading={loading}
        emptyMessage="No data available for the selected period"
        renderCell={(row, key) => {
          if (key === "site_name") return <span className="font-semibold">{row.site_name || "—"}</span>;
          if (key === "percentage") {
            const pct = Number(row.percentage) || 0;
            return (
              <div className="flex items-center gap-2">
                <div className="flex-1 h-2 rounded-full overflow-hidden min-w-[50px]" style={{ background: "rgba(26,26,24,.05)" }}>
                  <div className="h-full rounded-full" style={{ width: `${Math.min(pct, 100)}%`, background: "#5A4BE0" }} />
                </div>
                <span className="text-xs font-semibold whitespace-nowrap">{pct}%</span>
              </div>
            );
          }
          return formatINR(row[key as keyof ClientRow] as number);
        }}
      />
    </AnalyticsCard>
  );
};

export default AmountClientWiseCard;
