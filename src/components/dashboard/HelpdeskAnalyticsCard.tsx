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

const COLOR_LAST = '#5A4BE0';
const COLOR_CURRENT = '#2F6FE0';
const TICK = { fill: 'rgba(26,26,24,.48)', fontSize: 11 };

interface HelpdeskAnalyticsCardProps {
  title: string;
  data: any;
  type: "response_tat_quarterly" | "resolution_tat_quarterly";
  dateRange?: {
    startDate: Date;
    endDate: Date;
  };
  onDownload?: () => void;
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


export const HelpdeskAnalyticsCard: React.FC<HelpdeskAnalyticsCardProps> = ({
  title,
  data,
  type,
  dateRange,
  onDownload,
}) => {
  const { lastLabel, currentLabel, periodUnit } = useMemo(() => {
    // Check if API provides period information
    if (data?.date_range_info) {
      const periodType = data.date_range_info.current_period?.period_type || "";
      const currentStart = data.date_range_info.current_period?.start_date || "";
      const currentEnd = data.date_range_info.current_period?.end_date || "";
      const previousStart = data.date_range_info.previous_period?.start_date || "";
      const previousEnd = data.date_range_info.previous_period?.end_date || "";
      
      return {
        periodLabel: "Custom Range",
        periodUnit: "Period",
        lastLabel: `Previous Period (${previousStart} - ${previousEnd})`,
        currentLabel: `Current Period (${currentStart} - ${currentEnd})`,
      };
    }
    
    if (dateRange) {
      return getPeriodLabels(dateRange.startDate, dateRange.endDate);
    }
    return {
      periodLabel: "Quarterly",
      periodUnit: "Quarter",
      lastLabel: "Previous Period",
      currentLabel: "Current Period",
    };
  }, [data, dateRange]);

  // Transform data based on type
  const chartData = useMemo(() => {
    if (!data) return [];

    // Determine which array to use based on API response
    // Resolution TAT API returns resolution_performance_data
    // Response TAT API returns performance_data
    // Check for nested data.data.X OR direct data.X
    const performanceArray = type === "resolution_tat_quarterly"
      ? (data?.data?.resolution_performance_data 
         ?? data?.resolution_performance_data
         ?? data?.data?.performance_data 
         ?? data?.performance_data
         ?? [])
      : (data?.data?.performance_data 
         ?? data?.performance_data
         ?? data?.data?.resolution_performance_data 
         ?? data?.resolution_performance_data
         ?? []);

    // Handle new API structure with performance_data array
    if (Array.isArray(performanceArray) && performanceArray.length > 0) {
      return performanceArray
        .filter((item: any) => {
          // Filter out sites with no data in both periods
          const hasCurrentData = type === "response_tat_quarterly"
            ? item.current_period?.response_tat?.total_tickets > 0
            : item.current_period?.resolution_tat?.total_tickets > 0;
          const hasPreviousData = type === "response_tat_quarterly"
            ? item.previous_period?.response_tat?.total_tickets > 0
            : item.previous_period?.resolution_tat?.total_tickets > 0;
          return hasCurrentData || hasPreviousData;
        })
        .map((item: any) => {
          const site = item.center_name || item.site_name || item.site || '';
          const tatType = type === "response_tat_quarterly" ? "response_tat" : "resolution_tat";
          return {
            site,
            last: parseFloat(item.previous_period?.[tatType]?.achieved_percentage || 0),
            current: parseFloat(item.current_period?.[tatType]?.achieved_percentage || 0),
          };
        });
    }

    // Fallback to old structure (quarterly_performance)
    if (data.quarterly_performance) {
      return Object.entries(data.quarterly_performance).map(([site, values]: [string, any]) => ({
        site,
        last: parseFloat(values.last_quarter || 0),
        current: parseFloat(values.current_quarter || 0),
      }));
    }

    return [];
  }, [data, type]);

  // Set chart max to always be 100%
  const chartMax = 100;

  const handleDownload = () => {
    // CSV download functionality
    const csvContent = [
      ["Site", lastLabel, currentLabel],
      ...chartData.map((item) => [item.site, item.last, item.current]),
    ]
      .map((row) => row.join(","))
      .join("\n");

    const blob = new Blob([csvContent], { type: "text/csv" });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${type}_data.csv`;
    a.click();
    window.URL.revokeObjectURL(url);
  };

  const chartTitle = useMemo(() => {
    return type === "response_tat_quarterly" 
      ? "Response Achieved (TAT in Percentage)"
      : "Resolution Achieved (TAT in Percentage)";
  }, [type]);

  return (
    <AnalyticsCard
      title={chartTitle}
      subtitle={chartData.length ? `${chartData.length} sites, ${currentLabel.length > 50 ? "current period" : currentLabel.toLowerCase()} vs ${lastLabel.length > 50 ? "previous period" : lastLabel.toLowerCase()}` : undefined}
      onDownload={onDownload}
      className="h-full"
    >
      {!data || chartData.length === 0 || !chartData.some((d) => d.last > 0 || d.current > 0) ? (
        <div className="an-empty">No data available for the selected period</div>
      ) : (
        <>
          <div className="flex items-center justify-end gap-4 mb-3 flex-wrap" style={{ fontSize: 12, color: 'rgba(26,26,24,.68)' }}>
            <div className="flex items-center gap-2">
              <span className="w-3 h-3 rounded-sm" style={{ backgroundColor: COLOR_LAST }} />
              <span title={lastLabel}>{lastLabel.length > 50 ? "Previous Period" : lastLabel}</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="w-3 h-3 rounded-sm" style={{ backgroundColor: COLOR_CURRENT }} />
              <span title={currentLabel}>{currentLabel.length > 50 ? "Current Period" : currentLabel}</span>
            </div>
          </div>

          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={chartData} margin={{ top: 10, right: 10, left: 0, bottom: 60 }} barSize={28}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(26,26,24,.08)" vertical={false} />
              <XAxis tick={<WrappedAxisTick />} interval={0} height={60} dataKey="site" axisLine={false} tickLine={false} />
              <YAxis
                domain={[0, 100]}
                ticks={[0, 20, 40, 60, 80, 100]}
                tickFormatter={(tick) => `${tick}%`}
                tick={TICK}
                axisLine={false}
                tickLine={false}
              />
              <Tooltip
                cursor={{ fill: 'rgba(26,26,24,.04)' }}
                contentStyle={{ borderRadius: 10, border: '1px solid rgba(26,26,24,.09)', boxShadow: 'none', fontSize: 12 }}
                formatter={(v: number, name: string) => [`${v}%`, name]}
              />
              <Bar dataKey="last" fill={COLOR_LAST} name={lastLabel} radius={[4, 4, 0, 0]} />
              <Bar dataKey="current" fill={COLOR_CURRENT} name={currentLabel} radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>

          <p style={{ fontSize: 12, color: 'rgba(26,26,24,.48)', marginTop: 8 }}>
            Note: The bar graph represents the {type === "response_tat_quarterly" ? "response" : "resolution"} TAT achieved in the current and previous period.
          </p>
        </>
      )}
    </AnalyticsCard>
  );
};
