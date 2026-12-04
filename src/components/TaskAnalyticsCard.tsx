import React, { useState } from "react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  Cell,
} from "recharts";
import { taskAnalyticsDownloadAPI } from "@/services/taskAnalyticsDownloadAPI";
import { AnalyticsCard, AnalyticsBarList, AnalyticsTable, WrappedAxisTick } from "@/components/analytics-ui";
import "@/components/ticket-analytics/ticket-analytics.css";

type TaskCategoryValue = {
  open?: number;
  closed?: number;
  work_in_progress?: number;
  overdue?: number;
};
type TopTenItem = { type?: string; count?: number };

const isTotalRow = (label: string) => label.trim().toLowerCase() === 'total';

interface TaskAnalyticsCardProps {
  title: string;
  data: Record<string, TaskCategoryValue> | TopTenItem[] | unknown;
  type: "technical" | "nonTechnical" | "topTen" | "siteWise";
  className?: string;
  dateRange?: {
    startDate: Date;
    endDate: Date;
  };
}

// Bar series follow the design's fixed order: violet, blue, green (overdue = lighter violet). No red in bars.
const CHART_COLORS = {
  primary: "#5A4BE0",
  secondary: "#2F6FE0",
  tertiary: "#12A150",
  // rgb() on purpose: theme.css force-recolours [fill="#798C5E"] hex values.
  overdue: "rgb(121, 140, 94)",
};

const TICK = { fill: "rgba(26,26,24,.48)", fontSize: 11 };
const TOOLTIP_STYLE = { borderRadius: 10, border: "1px solid rgba(26,26,24,.09)", boxShadow: "none", fontSize: 12 };
const GRID = "rgba(26,26,24,.08)";

export const TaskAnalyticsCard: React.FC<TaskAnalyticsCardProps> = ({
  title,
  data,
  type,
  className = "",
  dateRange,
}) => {
  const [isDownloading, setIsDownloading] = useState(false);

  const handleDownload = async () => {
    if (!dateRange) return;

    setIsDownloading(true);
    try {
      switch (type) {
        case "technical":
          await taskAnalyticsDownloadAPI.downloadTechnicalChecklistData(
            dateRange.startDate,
            dateRange.endDate
          );
          break;
        case "nonTechnical":
          await taskAnalyticsDownloadAPI.downloadNonTechnicalChecklistData(
            dateRange.startDate,
            dateRange.endDate
          );
          break;
        case "topTen":
          await taskAnalyticsDownloadAPI.downloadTopTenChecklistData(
            dateRange.startDate,
            dateRange.endDate
          );
          break;
        case "siteWise":
          await taskAnalyticsDownloadAPI.downloadSiteWiseChecklistData(
            dateRange.startDate,
            dateRange.endDate
          );
          break;
        default:
          console.error("Unknown chart type for download");
      }
    } catch (error) {
      console.error("Error downloading data:", error);
    } finally {
      setIsDownloading(false);
    }
  };

    const renderContent = () => {
    if (!data) {
      return (
        <div className="an-empty">No data available</div>
      );
    }

    switch (type) {
      case "technical":
      case "nonTechnical": {
        const responseData = data?.response || data;
        if (!responseData || typeof responseData !== "object") {
          return (
            <div className="an-empty">No data available</div>
          );
        }

        const chartData = Object.entries(
          responseData as Record<string, TaskCategoryValue>
        ).map(([key, value]) => ({
          name: key,
          open: value?.open || 0,
          closed: value?.closed || 0,
          work_in_progress: value?.work_in_progress || 0,
          overdue: value?.overdue || 0,
          total:
            (value?.open || 0) +
            (value?.closed || 0) +
            (value?.work_in_progress || 0) +
            (value?.overdue || 0),
        }));

        return (
          <div className="flex flex-col h-full">
            {/* Bar Chart — fixed height, never shrinks */}
            <div className="h-52 flex-shrink-0">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={chartData}
                  margin={{ top: 5, right: 10, left: 10, bottom: 5 }}
                >
                  <CartesianGrid
                    strokeDasharray="3 3"
                    stroke={GRID}
                    vertical={false}
                  />
                  <XAxis
                    dataKey="name"
                    tick={TICK}
                    axisLine={false}
                    tickLine={false}
                    padding={{ left: 30, right: 20 }}
                  />
                  <YAxis width={40} tick={TICK} axisLine={false} tickLine={false} />
                  <Tooltip cursor={{ fill: "rgba(26,26,24,.04)" }} contentStyle={TOOLTIP_STYLE} />
                  <Bar
                    dataKey="open"
                    stackId="a"
                    fill={CHART_COLORS.primary}
                    name="Open"
                    radius={[0, 0, 0, 0]}
                    minPointSize={3}
                    maxBarSize={72}
                  />
                  <Bar
                    dataKey="closed"
                    stackId="a"
                    fill={CHART_COLORS.secondary}
                    name="Closed"
                    radius={[0, 0, 0, 0]}
                    minPointSize={3}
                    maxBarSize={72}
                  />
                  <Bar
                    dataKey="work_in_progress"
                    stackId="a"
                    fill={CHART_COLORS.tertiary}
                    name="Work in Progress"
                    radius={[0, 0, 0, 0]}
                    minPointSize={3}
                    maxBarSize={72}
                  />
                  <Bar
                    dataKey="overdue"
                    stackId="a"
                    fill={CHART_COLORS.overdue}
                    name="Overdue"
                    radius={[4, 4, 0, 0]}
                    minPointSize={3}
                    maxBarSize={72}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>

            {/* Scrollable table */}
            <div style={{ marginTop: 12 }}>
              <AnalyticsTable
                storageKey="task-analytics-category"
                data={chartData.map((item, index) => ({ ...item, id: `${index}-${item.name}` }))}
                columns={[
                  { key: 'name', label: 'Category' },
                  { key: 'open', label: 'Open' },
                  { key: 'closed', label: 'Closed' },
                  { key: 'work_in_progress', label: 'WIP' },
                  { key: 'overdue', label: 'Overdue' },
                  { key: 'total', label: 'Total' },
                ]}
                renderCell={(item, key) => {
                  const v = (item as any)[key] ?? 0;
                  const bold = key === 'name' || key === 'total' || isTotalRow(item.name);
                  return bold ? <span className="font-semibold">{key === 'name' ? item.name : v}</span> : v;
                }}
              />
            </div>
          </div>
        );
      }

      case "topTen": {
        const responseData = data?.response || data;
        if (!Array.isArray(responseData)) {
          return (
            <div className="an-empty">No data available or invalid data format</div>
          );
        }

        const items = (responseData as TopTenItem[]).slice(0, 10);

        return (
          <AnalyticsBarList
            data={items.map((item) => ({ name: item.type || "N/A", value: item.count || 0 }))}
            unit="tasks"
          />
        );
      }

      case "siteWise": {
        const responseData = data?.response || data;
        if (!responseData || typeof responseData !== "object") {
          return (
            <div className="an-empty">No data available</div>
          );
        }

        const chartData = Object.entries(
          responseData as Record<string, TaskCategoryValue>
        ).map(([siteName, value]) => ({
          site: siteName,
          open: value?.open || 0,
          closed: value?.closed || 0,
          work_in_progress: value?.work_in_progress || 0,
          overdue: value?.overdue || 0,
          total:
            (value?.open || 0) +
            (value?.closed || 0) +
            (value?.work_in_progress || 0) +
            (value?.overdue || 0),
        }));

        return (
          <div className="flex flex-col h-full">
            {/* Stacked Bar Chart — fixed height */}
            <div className="h-64 flex-shrink-0">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={chartData}
                  margin={{ top: 5, right: 10, left: 10, bottom: 5 }}
                >
                  <CartesianGrid
                    strokeDasharray="3 3"
                    stroke={GRID}
                    vertical={false}
                  />
                  <XAxis tick={<WrappedAxisTick />} interval={0} height={60}
                    dataKey="site"
                   
                    axisLine={false}
                    tickLine={false}
                   
                   
                   
                   
                    padding={{ left: 30, right: 20 }}
                  />
                  <YAxis width={40} tick={TICK} axisLine={false} tickLine={false} />
                  <Tooltip cursor={{ fill: "rgba(26,26,24,.04)" }} contentStyle={TOOLTIP_STYLE} />
                  <Legend wrapperStyle={{ fontSize: 11, paddingTop: 8, color: "rgba(26,26,24,.68)" }} />
                  <Bar
                    dataKey="open"
                    stackId="a"
                    fill={CHART_COLORS.primary}
                    name="Open"
                    radius={[0, 0, 0, 0]}
                    minPointSize={3}
                    maxBarSize={72}
                  />
                  <Bar
                    dataKey="closed"
                    stackId="a"
                    fill={CHART_COLORS.secondary}
                    name="Closed"
                    radius={[0, 0, 0, 0]}
                    minPointSize={3}
                    maxBarSize={72}
                  />
                  <Bar
                    dataKey="work_in_progress"
                    stackId="a"
                    fill={CHART_COLORS.tertiary}
                    name="Work in Progress"
                    radius={[0, 0, 0, 0]}
                    minPointSize={3}
                    maxBarSize={72}
                  />
                  <Bar
                    dataKey="overdue"
                    stackId="a"
                    fill={CHART_COLORS.overdue}
                    name="Overdue"
                    radius={[4, 4, 0, 0]}
                    minPointSize={3}
                    maxBarSize={72}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>

            {/* Scrollable table */}
            <div style={{ marginTop: 12 }}>
              <AnalyticsTable
                storageKey="task-analytics-site-wise"
                data={chartData.map((item, index) => ({ ...item, id: `${index}-${item.site}` }))}
                columns={[
                  { key: 'site', label: 'Site' },
                  { key: 'open', label: 'Open' },
                  { key: 'closed', label: 'Closed' },
                  { key: 'work_in_progress', label: 'WIP' },
                  { key: 'overdue', label: 'Overdue' },
                  { key: 'total', label: 'Total' },
                ]}
                renderCell={(item, key) => {
                  const v = (item as any)[key] ?? 0;
                  const bold = key === 'site' || key === 'total' || isTotalRow(item.site);
                  return bold ? <span className="font-semibold">{key === 'site' ? item.site : v}</span> : v;
                }}
              />
            </div>
          </div>
        );
      }

      default:
        return <div>Unknown chart type</div>;
    }
  };

  const subtitle = (() => {
    const responseData: any = (data as any)?.response || data;
    if (!responseData || typeof responseData !== "object") return undefined;
    if (type === "topTen") {
      if (!Array.isArray(responseData) || !responseData.length) return undefined;
      return `Top ${Math.min(responseData.length, 10)} checklist types by task count`;
    }
    if (type === "technical" || type === "nonTechnical" || type === "siteWise") {
      const rows = Object.entries(responseData as Record<string, TaskCategoryValue>).filter(([k]) => !isTotalRow(k));
      if (!rows.length) return undefined;
      const sum = (k: keyof TaskCategoryValue) => rows.reduce((t, [, v]) => t + (v?.[k] || 0), 0);
      const total = sum("open") + sum("closed") + sum("work_in_progress") + sum("overdue");
      if (!total) return undefined;
      return `${sum("closed").toLocaleString()} of ${total.toLocaleString()} tasks closed, ${sum("overdue").toLocaleString()} overdue`;
    }
    return undefined;
  })();

  return (
    <AnalyticsCard
      title={title}
      subtitle={subtitle}
      onDownload={dateRange && !isDownloading ? handleDownload : undefined}
      className={`flex h-full flex-col ${className ?? ""}`}
    >
      {renderContent()}
    </AnalyticsCard>
  );
};
