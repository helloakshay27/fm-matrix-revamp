import React, { useState, useEffect, useCallback } from "react";
import { Car, Bike, MapPin, Activity, CheckCircle, RefreshCw } from "lucide-react";
import { AnalyticsCard, AnalyticsKpiCard, AnalyticsKpiGrid } from "@/components/analytics-ui";
import { getFullUrl, getAuthenticatedFetchOptions } from "@/config/apiConfig";

interface ExecutiveParkingStatsCardProps {
  startDate?: string;
  endDate?: string;
  /** Comma-separated site ids from the dashboard filter; falls back to localStorage. */
  siteIds?: string;
}

interface ApiResponse {
  success: number;
  total_parking: number;
  free_parking: number;
  paid_parking: number;
  booked: {
    total: number;
    two_wheeler: number;
    four_wheeler: number;
  };
  available: {
    total: number;
    two_wheeler: number;
    four_wheeler: number;
  };
}

const singleMetrics = [
  {
    key: "total_parking" as const,
    label: "Total Parking",
    icon: MapPin,
    color: "text-[#6B5EA8]",
    bgColor: "bg-[#EFEFFB]",
    iconBgColor: "bg-[#CDCAF5]",
    numColor: "#6B5EA8",
  },
  {
    key: "free_parking" as const,
    label: "Free Parking",
    icon: Car,
    color: "text-[#2E7D6B]",
    bgColor: "bg-[#B7DCD44D]",
    iconBgColor: "bg-[#76CDC180]",
    numColor: "#2E7D6B",
  },
  {
    key: "paid_parking" as const,
    label: "Paid Parking",
    icon: Activity,
    color: "text-[#D97655]",
    bgColor: "bg-[#E3909026]",
    iconBgColor: "bg-[#E3909060]",
    numColor: "#D97655",
  },
];

const dualMetrics = [
  {
    key: "booked" as const,
    label: "Allocated Parking",
    icon: CheckCircle,
    bgColor: "bg-[#FFF8EC]",
    iconBgColor: "bg-[#FFDD9480]",
    color: "text-[#B45309]",
    numColor: "#B45309",
  },
  {
    key: "available" as const,
    label: "Available Parking",
    icon: Bike,
    bgColor: "bg-[#85BDF633]",
    iconBgColor: "bg-[#85BDF660]",
    color: "text-[#1565C0]",
    numColor: "#1565C0",
  },
];

// Local-time YYYY-MM-DD (toISOString would shift the date back a day in timezones ahead of UTC)
const formatLocalDate = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

const fmt = (val: number | undefined | null) => (val ?? 0).toLocaleString();

const ExecutiveParkingStatsCard: React.FC<ExecutiveParkingStatsCardProps> = ({
  startDate,
  endDate,
  siteIds,
}) => {
  const [apiData, setApiData] = useState<ApiResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchData = useCallback(
    async (signal?: AbortSignal) => {
      // siteIds is passed (even as "") by the dashboard; "" means the site list is still loading.
      const siteId = siteIds ?? localStorage.getItem("selectedSiteId") ?? "";
      if (siteIds !== undefined && !siteId) return;

      setLoading(true);
      setError(null);
      try {
        const fromDate = startDate || "2020-01-01";
        const toDate = endDate || formatLocalDate(new Date());

        const params = new URLSearchParams({ from_date: fromDate, to_date: toDate });
        if (siteId) params.set("site_id", siteId);

        const url = `${getFullUrl("/parking_dashboard/parking_statistics")}?${params.toString()}`;
        const response = await fetch(url, { ...getAuthenticatedFetchOptions(), signal });

        if (!response.ok) throw new Error(`HTTP ${response.status}`);

        const data: ApiResponse = await response.json();
        if (!data.success) throw new Error("Failed to load parking statistics");
        setApiData(data);
      } catch (err) {
        if (err instanceof DOMException && err.name === "AbortError") return;
        setError(err instanceof Error ? err.message : "Failed to load data");
      } finally {
        if (!signal?.aborted) setLoading(false);
      }
    },
    [startDate, endDate, siteIds]
  );

  useEffect(() => {
    // Abort the in-flight request when filters change so a stale response can't overwrite a newer one.
    const controller = new AbortController();
    fetchData(controller.signal);
    return () => controller.abort();
  }, [fetchData]);

  const stats = {
    total_parking: apiData?.total_parking ?? 0,
    free_parking: apiData?.free_parking ?? 0,
    paid_parking: apiData?.paid_parking ?? 0,
    booked: {
      total: apiData?.booked?.total ?? 0,
      two_wheeler: apiData?.booked?.two_wheeler ?? 0,
      four_wheeler: apiData?.booked?.four_wheeler ?? 0,
    },
    available: {
      total: apiData?.available?.total ?? 0,
      two_wheeler: apiData?.available?.two_wheeler ?? 0,
      four_wheeler: apiData?.available?.four_wheeler ?? 0,
    },
  };

  const skeleton = <span className="inline-block w-16 h-6 bg-[#F5F4F0] rounded animate-pulse" />;

  return (
    <AnalyticsCard
      title="Parking Statistics Overview"
      subtitle={
        loading
          ? undefined
          : `${fmt(stats.booked.total)} allocated and ${fmt(stats.available.total)} available out of ${fmt(stats.total_parking)} spaces`
      }
      className="w-full"
    >
      <button
        type="button"
        className="an-gbtn"
        style={{ position: "absolute", top: 18, right: 20 }}
        title="Refresh"
        aria-label="Refresh"
        onClick={() => fetchData()}
      >
        <RefreshCw size={16} className={loading ? "animate-spin" : ""} />
      </button>

      {error && (
        <div className="mb-4 p-3 rounded-xl bg-[#E5484D]/10 text-[#E5484D] text-[12.5px]">
          {error}
        </div>
      )}

      <AnalyticsKpiGrid columns={3}>
        {singleMetrics.map((metric, i) => {
          const Icon = metric.icon;
          return (
            <AnalyticsKpiCard
              key={metric.key}
              label={metric.label}
              value={loading ? skeleton : fmt(stats[metric.key] as number)}
              icon={<Icon size={18} />}
              delay={i}
            />
          );
        })}
        {dualMetrics.map((metric, i) => {
          const Icon = metric.icon;
          const group = stats[metric.key];
          return (
            <AnalyticsKpiCard
              key={metric.key}
              label={metric.label}
              value={loading ? skeleton : fmt(group.total)}
              detail={loading ? undefined : `4-Wheelers ${fmt(group.four_wheeler)} · 2-Wheelers ${fmt(group.two_wheeler)}`}
              icon={<Icon size={18} />}
              delay={i + 3}
            />
          );
        })}
      </AnalyticsKpiGrid>
    </AnalyticsCard>
  );
};

export default ExecutiveParkingStatsCard;
