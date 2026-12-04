import React, { useState, useEffect, useCallback } from "react";
import { IndianRupee } from "lucide-react";
import { AnalyticsCard, AnalyticsKpiCard, AnalyticsKpiGrid } from "@/components/analytics-ui";
import { AnRefreshButton, AnError } from "@/components/dashboard/anChartStyle";
import { getFullUrl, getAuthenticatedFetchOptions } from "@/config/apiConfig";

interface AmountOverviewCardProps {
  startDate?: string;
  endDate?: string;
  /** Comma-separated site ids from the dashboard filter; falls back to localStorage. */
  siteIds?: string;
}

interface ApiResponse {
  success: number;
  total_amount_response: number;
  received_amount_response: number;
  total_outstanding: number;
  info_total?: { info: string };
  info_paid?: { info: string };
  info_outstanding?: { info: string };
}

const formatINR = (n: number | null | undefined): string => {
  if (n === null || n === undefined) return "₹ 0";
  const num = Number(n);
  if (Number.isNaN(num)) return "₹ 0";
  return `₹ ${num.toLocaleString("en-IN")}`;
};

// Local-time YYYY-MM-DD (toISOString would shift the date back a day in timezones ahead of UTC)
const formatLocalDate = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

const AmountOverviewCard: React.FC<AmountOverviewCardProps> = ({
  startDate,
  endDate,
  siteIds,
}) => {
  const [apiData, setApiData] = useState<ApiResponse | null>(null);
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

      const url = `${getFullUrl("/pms/account_setups/top_management_total_amount")}?${params.toString()}`;
      const response = await fetch(url, { ...getAuthenticatedFetchOptions(), signal });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const data: ApiResponse = await response.json();
      setApiData(data);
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

  const cards = [
    {
      label: "Total Amount",
      value: formatINR(apiData?.total_amount_response),
      info: apiData?.info_total?.info,
    },
    {
      label: "Total Received",
      value: formatINR(apiData?.received_amount_response),
      info: apiData?.info_paid?.info,
    },
    {
      label: "Total Outstanding",
      value: formatINR(apiData?.total_outstanding),
      info: apiData?.info_outstanding?.info,
    },
  ];

  return (
    <AnalyticsCard
      title="Amount Overview"
      actions={<AnRefreshButton onClick={() => fetchData()} loading={loading} />}
      loading={loading}
    >
      {error && <AnError message={error} />}
      <AnalyticsKpiGrid columns={3}>
        {cards.map((card, index) => (
          <AnalyticsKpiCard
            key={card.label}
            label={card.label}
            value={loading ? "--" : card.value}
            detail={card.info}
            icon={<IndianRupee size={18} />}
            delay={index}
          />
        ))}
      </AnalyticsKpiGrid>
    </AnalyticsCard>
  );
};

export default AmountOverviewCard;
