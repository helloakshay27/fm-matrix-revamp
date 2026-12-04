import React, { useMemo } from "react";
import { AnalyticsCard, WrappedAxisTick } from "@/components/analytics-ui";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";

const COLOR_LAST = "#5A4BE0";
const COLOR_CURRENT = "#2F6FE0";

interface ResolutionTATQuarterlyCardProps {
  data: any;
  className?: string;
  dateRange?: { startDate: Date; endDate: Date };
}

// Helper function to get period labels
const getPeriodLabels = (startDate: Date, endDate: Date) => {
  const monthsDiff = Math.abs(
    (endDate.getFullYear() - startDate.getFullYear()) * 12 +
      (endDate.getMonth() - startDate.getMonth())
  );

  if (monthsDiff <= 1) {
    return {
      periodLabel: "Weekly",
      periodUnit: "Week",
      lastLabel: "Last Week",
      currentLabel: "Current Week",
    };
  } else if (monthsDiff <= 3) {
    return {
      periodLabel: "Monthly",
      periodUnit: "Month",
      lastLabel: "Last Month",
      currentLabel: "Current Month",
    };
  } else if (monthsDiff <= 6) {
    return {
      periodLabel: "Quarterly",
      periodUnit: "Quarter",
      lastLabel: "Last Quarter",
      currentLabel: "Current Quarter",
    };
  } else {
    return {
      periodLabel: "Yearly",
      periodUnit: "Year",
      lastLabel: "Previous",
      currentLabel: "Current",
    };
  }
};

export const ResolutionTATQuarterlyCard: React.FC<
  ResolutionTATQuarterlyCardProps
> = ({ data, className, dateRange }) => {
  const { lastLabel, currentLabel } = useMemo(() => {
    if (dateRange) {
      return getPeriodLabels(dateRange.startDate, dateRange.endDate);
    }
    return {
      periodLabel: "Quarterly",
      periodUnit: "Quarter",
      lastLabel: "Previous Period",
      currentLabel: "Current Period",
    };
  }, [dateRange]);

  // Transform data based on API response structure
  const chartData = useMemo(() => {
    if (!data) return [];

    // Check for nested data.data.X OR direct data.X
    const performanceArray =
      data?.data?.resolution_performance_data ??
      data?.resolution_performance_data ??
      data?.data?.performance_data ??
      data?.performance_data ??
      [];

    console.log(
      "🔍 ResolutionTATQuarterlyCard - performanceArray:",
      performanceArray
    );

    // Handle new API structure with performance_data array
    if (Array.isArray(performanceArray) && performanceArray.length > 0) {
      return performanceArray
        .filter((item: any) => {
          // Filter out sites with no data in both periods
          const hasCurrentData =
            item.current_period?.resolution_tat?.total_tickets > 0;
          const hasPreviousData =
            item.previous_period?.resolution_tat?.total_tickets > 0;
          return hasCurrentData || hasPreviousData;
        })
        .map((item: any) => {
          const site = item.center_name || item.site_name || item.site || "";
          return {
            site,
            last: parseFloat(
              item.previous_period?.resolution_tat?.achieved_percentage || 0
            ),
            current: parseFloat(
              item.current_period?.resolution_tat?.achieved_percentage || 0
            ),
          };
        });
    }

    // Fallback for old structure
    if (Array.isArray(data) && data.length > 0) {
      return data.map((item: any) => ({
        site: item.site || "",
        last: parseFloat(item.resolutionLast || 0),
        current: parseFloat(item.resolutionCurrent || 0),
      }));
    }

    return [];
  }, [data]);

  const TICK = { fill: "rgba(26,26,24,.48)", fontSize: 11 };
  const hasData = chartData.some((d: any) => d.last > 0 || d.current > 0);

  return (
    <AnalyticsCard
      title="Resolution TAT Performance"
      subtitle={`${chartData.length} site${chartData.length === 1 ? "" : "s"}, achieved % ${lastLabel} vs ${currentLabel}`}
      info="The bar graph represents the resolution TAT achieved in the current and previous quarter."
      className={`h-full ${className || ""}`}
    >
      {!data || !hasData ? (
        <div className="an-empty">No data available for the selected period</div>
      ) : (
        <>
          <div className="flex items-center justify-end gap-4 mb-3 flex-wrap">
            <div className="flex items-center gap-2">
              <div className="w-2.5 h-2.5 rounded-[3px]" style={{ backgroundColor: COLOR_LAST }} />
              <span style={{ fontSize: 11, color: "rgba(26,26,24,.68)" }} title={lastLabel}>
                {lastLabel.length > 50 ? "Previous Period" : lastLabel}
              </span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-2.5 h-2.5 rounded-[3px]" style={{ backgroundColor: COLOR_CURRENT }} />
              <span style={{ fontSize: 11, color: "rgba(26,26,24,.68)" }} title={currentLabel}>
                {currentLabel.length > 50 ? "Current Period" : currentLabel}
              </span>
            </div>
          </div>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={chartData} margin={{ top: 10, right: 10, left: 0, bottom: 60 }} barSize={28}>
              <CartesianGrid strokeDasharray="0" stroke="rgba(26,26,24,.08)" vertical={false} />
              <XAxis tick={<WrappedAxisTick />} interval={0} height={60} dataKey="site" axisLine={false} tickLine={false} />
              <YAxis domain={[0, 100]} ticks={[0, 20, 40, 60, 80, 100]} tickFormatter={(tick) => `${tick}%`} tick={TICK} axisLine={false} tickLine={false} />
              <Tooltip
                cursor={{ fill: "rgba(26,26,24,.04)" }}
                contentStyle={{ borderRadius: 12, border: "1px solid rgba(26,26,24,.09)", fontSize: 12, boxShadow: "0 4px 16px rgba(26,26,24,.08)" }}
                formatter={(v: number, name: string) => [`${v}%`, name]}
              />
              <Bar dataKey="last" fill={COLOR_LAST} name={lastLabel} radius={[6, 6, 0, 0]} />
              <Bar dataKey="current" fill={COLOR_CURRENT} name={currentLabel} radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </>
      )}
    </AnalyticsCard>
  );
};

export default ResolutionTATQuarterlyCard;
