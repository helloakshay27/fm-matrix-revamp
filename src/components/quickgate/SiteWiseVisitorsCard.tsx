import React, { useState, useEffect, useCallback, useMemo } from "react";
import {
  BarChart,
  Bar,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";
import { AnalyticsCard, WrappedAxisTick } from "@/components/analytics-ui";
import { AN_TICK, AN_GRID, AN_BAR_COLORS, AN_TOOLTIP_STYLE, AnRefreshButton, AnError } from "@/components/dashboard/anChartStyle";
import { getFullUrl, getAuthenticatedFetchOptions } from "@/config/apiConfig";

interface SiteWiseVisitorsCardProps {
  startDate?: string;
  endDate?: string;
  /** Comma-separated site ids from the dashboard filter; falls back to localStorage. */
  siteIds?: string;
}

interface ApiResponse {
  success: number;
  response: Record<string, number>;
  info?: { formula: string; info: string };
}

const SiteWiseVisitorsCard: React.FC<SiteWiseVisitorsCardProps> = ({
  startDate,
  endDate,
  siteIds,
}) => {
  const [apiData, setApiData] = useState<ApiResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const siteId = siteIds || localStorage.getItem("selectedSiteId") || "";
      const fromDate = startDate || "2020-01-01";
      const toDate = endDate || new Date().toISOString().split("T")[0];

      const params = new URLSearchParams({
        from_date: fromDate,
        to_date: toDate,
        assets_status: "true",
      });
      if (siteId) params.set("site_id", siteId);

      const url = `${getFullUrl("/pms/visitors/site_wise_visitors")}?${params.toString()}`;
      const response = await fetch(url, getAuthenticatedFetchOptions());
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const data: ApiResponse = await response.json();
      setApiData(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load data");
    } finally {
      setLoading(false);
    }
  }, [startDate, endDate, siteIds]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const chartData = useMemo(() => {
    if (!apiData?.response || typeof apiData.response !== "object") return [];
    return Object.entries(apiData.response)
      .map(([site, count]) => ({ site, count: Number(count) || 0 }))
      .sort((a, b) => b.count - a.count);
  }, [apiData]);

  const total = chartData.reduce((s, d) => s + d.count, 0);
  const subtitle = chartData.length ? `${total.toLocaleString()} visitors across ${chartData.length} sites` : undefined;

  return (
    <AnalyticsCard
      title="Site-wise Visitor Count"
      subtitle={subtitle}
      actions={<AnRefreshButton onClick={fetchData} loading={loading} />}
      loading={loading}
      className="h-full"
    >
      {error && <AnError message={error} />}
      {!loading && !error && (chartData.length === 0 || total === 0) ? (
        <div className="an-empty">No data available for the selected period</div>
      ) : !error && chartData.length > 0 ? (
        <>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={chartData} margin={{ top: 10, right: 10, left: 0, bottom: 60 }} barSize={28}>
              <CartesianGrid strokeDasharray="3 3" stroke={AN_GRID} vertical={false} />
              <XAxis tick={<WrappedAxisTick />} interval={0} height={60} dataKey="site" axisLine={false} tickLine={false} />
              <YAxis allowDecimals={false} tick={AN_TICK} axisLine={false} tickLine={false} />
              <Tooltip contentStyle={AN_TOOLTIP_STYLE} cursor={{ fill: "rgba(26,26,24,.04)" }} formatter={(v: number) => [v, "Visitors"]} />
              <Bar dataKey="count" name="Visitor Count" radius={[6, 6, 0, 0]} fill={AN_BAR_COLORS[0]}>
                {chartData.map((_, i) => (
                  <Cell key={i} fill={AN_BAR_COLORS[0]} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
          {apiData?.info?.info && (
            <p className="mt-3" style={{ fontSize: 11, color: "rgba(26,26,24,.48)" }}>
              <span style={{ fontWeight: 600 }}>Note:</span> {apiData.info.info}
            </p>
          )}
        </>
      ) : null}
    </AnalyticsCard>
  );
};

export default SiteWiseVisitorsCard;
