import React, { useState, useEffect, useCallback } from "react";
import { Users } from "lucide-react";
import { AnalyticsCard, AnalyticsKpiCard, AnalyticsKpiGrid } from "@/components/analytics-ui";
import { AnRefreshButton, AnError } from "@/components/dashboard/anChartStyle";
import { getFullUrl, getAuthenticatedFetchOptions } from "@/config/apiConfig";

interface QuickGateOverviewCardProps {
  startDate?: string;
  endDate?: string;
  /** Comma-separated site ids from the dashboard filter; falls back to localStorage. */
  siteIds?: string;
}

interface ApiResponse {
  success: number;
  totalVisitors: number;
  expectedVisitors: number;
  unexpectedVisitors: number;
  totalGatePass: number;
  returnableGatePass: number;
  nonReturnableGatePass: number;
  totalVehicle: number;
  info?: {
    totalVisitors?: string;
    expectedVisitors?: string;
    unexpectedVisitors?: string;
    totalGatePass?: string;
    returnableGatePass?: string;
    nonReturnableGatePass?: string;
    totalVehicle?: string;
  };
}

const QuickGateOverviewCard: React.FC<QuickGateOverviewCardProps> = ({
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

      const url = `${getFullUrl("/pms/visitors/visitor_summary")}?${params.toString()}`;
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

  const cards = [
    {
      label: "Total Visitors",
      value: apiData?.totalVisitors ?? 0,
      info: apiData?.info?.totalVisitors,
    },
    {
      label: "Expected Visitors",
      value: apiData?.expectedVisitors ?? 0,
      info: apiData?.info?.expectedVisitors,
    },
    {
      label: "Unexpected Visitors",
      value: apiData?.unexpectedVisitors ?? 0,
      info: apiData?.info?.unexpectedVisitors,
    },
    {
      label: "Total Gate Pass",
      value: apiData?.totalGatePass ?? 0,
      info: apiData?.info?.totalGatePass,
    },
    {
      label: "Returnable Gate Pass Issued",
      value: apiData?.returnableGatePass ?? 0,
      info: apiData?.info?.returnableGatePass,
    },
    {
      label: "Non-Returnable Gate Pass Issued",
      value: apiData?.nonReturnableGatePass ?? 0,
      info: apiData?.info?.nonReturnableGatePass,
    },
    {
      label: "Total Vehicle",
      value: apiData?.totalVehicle ?? 0,
      info: apiData?.info?.totalVehicle,
    },
  ];

  return (
    <AnalyticsCard
      title="Quick Gate Pass Overview"
      actions={<AnRefreshButton onClick={fetchData} loading={loading} />}
      loading={loading}
    >
      {error && <AnError message={error} />}
      <AnalyticsKpiGrid>
        {cards.map((card, index) => (
          <AnalyticsKpiCard
            key={card.label}
            label={card.label}
            value={loading ? "--" : Number(card.value).toLocaleString()}
            detail={card.info}
            icon={<Users size={18} />}
            delay={index}
          />
        ))}
      </AnalyticsKpiGrid>
    </AnalyticsCard>
  );
};

export default QuickGateOverviewCard;
