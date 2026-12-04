import React from "react";
import { AnalyticsKpiCard, AnalyticsKpiGrid } from "@/components/analytics-ui";
import {
  Activity,
  AlertTriangle,
  BarChart3,
  Download,
  Info,
  Package,
  TrendingUp,
  Wrench,
} from "lucide-react";

interface AssetStatisticsCardProps {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  data: any;
  onDownload?: () => Promise<void>;
  metricDownloads?: Partial<
    Record<AssetStatisticsMetricKey, (() => Promise<void>) | undefined>
  >;
  /** When set, render only this metric's tile (used for separate dashboard cards). */
  metric?: AssetStatisticsMetricKey;
}

type AssetStatisticsMetricKey =
  | "total_assets"
  | "assets_in_use"
  | "assets_in_breakdown"
  | "critical_assets_breakdown"
  | "ppm_assets"
  | "amc_assets";

// Guideline colors: #EFEFFB/#6B5EA8, rgba(183,220,212,0.30)/#2E7D6B, rgba(227,144,144,0.15)/#D97655, rgba(133,189,246,0.20)/#85BDF6
const metricConfigs: Array<{
  key: AssetStatisticsMetricKey;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  color: string;
  bgColor: string;
  borderColor: string;
  iconBgColor: string;
  numColor: string;
}> = [
  {
    key: "total_assets",
    label: "Total Assets",
    icon: Package,
    color: "text-[#6B5EA8]",
    bgColor: "bg-[#EFEFFB]",
    borderColor: "border-transparent",
    iconBgColor: "bg-[#CDCAF5]",
    numColor: "#6B5EA8",
  },
  {
    key: "assets_in_use",
    label: "Assets in Use",
    icon: Activity,
    color: "text-[#2E7D6B]",
    bgColor: "bg-[#B7DCD44D]",
    borderColor: "border-transparent",
    iconBgColor: "bg-[#76CDC180]",
    numColor: "#2E7D6B",
  },
  {
    key: "assets_in_breakdown",
    label: "Assets in Breakdown",
    icon: AlertTriangle,
    color: "text-[#D97655]",
    bgColor: "bg-[#E3909026]",
    borderColor: "border-transparent",
    iconBgColor: "bg-[#E3909060]",
    numColor: "#D97655",
  },
  {
    key: "critical_assets_breakdown",
    label: "Critical Assets in Breakdown",
    icon: TrendingUp,
    color: "text-[#D97655]",
    bgColor: "bg-[#E3909026]",
    borderColor: "border-transparent",
    iconBgColor: "bg-[#E3909060]",
    numColor: "#D97655",
  },
  {
    key: "ppm_assets",
    label: "PPM Conduct Assets",
    icon: Wrench,
    color: "text-[#85BDF6]",
    bgColor: "bg-[#85BDF633]",
    borderColor: "border-transparent",
    iconBgColor: "bg-[#85BDF660]",
    numColor: "#85BDF6",
  },
  {
    key: "amc_assets",
    label: "AMC Assets",
    icon: BarChart3,
    color: "text-[#6B5EA8]",
    bgColor: "bg-[#EFEFFB]",
    borderColor: "border-transparent",
    iconBgColor: "bg-[#CDCAF5]",
    numColor: "#6B5EA8",
  },
];

export const AssetStatisticsCard: React.FC<AssetStatisticsCardProps> = ({
  data,
  onDownload,
  metricDownloads,
  metric: onlyMetric,
}) => {
  const stats = data?.assets_statistics || data || {};

  const formatValue = (value: number | string | undefined | null) => {
    if (value === undefined || value === null) return "N/A";
    return typeof value === "number" ? value.toLocaleString() : value;
  };

  const getMetricValue = (key: string) => {
    switch (key) {
      case "total_assets":
        return (
          stats.total_assets?.assets_total_count ||
          stats.total_assets_count?.total_assets_count ||
          0
        );
      case "assets_in_use":
        return stats.assets_in_use?.assets_in_use_total || 0;
      case "assets_in_breakdown":
        return stats.assets_in_breakdown?.assets_in_breakdown_total || 0;
      case "critical_assets_breakdown":
        return (
          stats.critical_assets_breakdown?.critical_assets_breakdown_total || 0
        );
      case "ppm_assets":
        return (
          stats.ppm_overdue_assets?.ppm_conduct_assets_count ||
          stats.ppm_conduct_assets_count?.total ||
          stats.ppm_conduct_assets_count?.ppm_conduct_assets_count ||
          0
        );
      case "amc_assets":
        return stats.amc_assets || null;
      default:
        return 0;
    }
  };

  const getMetricInfo = (key: AssetStatisticsMetricKey): string | undefined => {
    switch (key) {
      case "total_assets":
        return stats.total_assets?.assets_total_count_info;
      case "assets_in_use":
        return stats.assets_in_use?.assets_in_use_info;
      case "assets_in_breakdown":
        return stats.assets_in_breakdown?.assets_in_breakdown_info;
      case "critical_assets_breakdown":
        return stats.critical_assets_breakdown?.critical_assets_breakdown_info;
      case "ppm_assets":
        return (
          stats.ppm_overdue_assets?.ppm_conduct_assets_info?.info ||
          stats.ppm_conduct_assets_count?.ppm_conduct_assets_info
        );
      case "amc_assets":
        return stats.amc_assets?.info;
      default:
        return undefined;
    }
  };

  const renderInfoButton = (infoText?: string) => {
    if (!infoText) return null;
    return (
      <TooltipProvider>
        <UITooltip>
          <TooltipTrigger asChild>
            <Button
              variant="ghost"
              size="sm"
              className="w-8 h-8 p-0 opacity-0 group-hover:opacity-100 hover:bg-white/50 transition-opacity"
            >
              <Info className="w-4 h-4 text-[#6B7280]" />
            </Button>
          </TooltipTrigger>
          <TooltipContent className="bg-gray-900 text-white border-gray-700 max-w-xs">
            <p className="text-sm font-medium leading-snug">{infoText}</p>
          </TooltipContent>
        </UITooltip>
      </TooltipProvider>
    );
  };

  const renderDownloadButton = (
    handler?: () => Promise<void>,
    disabled?: boolean
  ) => {
    if (!handler) return null;
    return (
      <Download
        data-no-drag="true"
        className={`w-5 h-5 flex-shrink-0 cursor-pointer transition-all z-50 ${
          disabled 
            ? 'text-gray-400 cursor-not-allowed' 
            : 'text-black hover:text-gray-700 opacity-0 group-hover:opacity-100'
        }`}
        onClick={async (e) => {
          if (disabled) return;
          e.preventDefault();
          e.stopPropagation();
          try {
            await handler();
          } catch (error) {
            console.error("Failed to download asset statistics metric:", error);
          }
        }}
        onPointerDown={(e) => {
          e.stopPropagation();
        }}
        onMouseDown={(e) => {
          e.stopPropagation();
        }}
        style={{ pointerEvents: disabled ? 'none' : 'auto' }}
        title={disabled ? 'No data to download' : 'Download data'}
      />
    );
  };

  const renderTile = (metric: (typeof metricConfigs)[number], idx: number) => {
        const Icon = metric.icon;
        const value = getMetricValue(metric.key);
        const infoText = getMetricInfo(metric.key);
        const downloadHandler = metricDownloads?.[metric.key];

        if (metric.key === "amc_assets" && (value === null || typeof value === "object")) {
          const amcData = (value ?? {}) as { assets_under_amc?: number; assets_missing_amc?: number; info?: string };
          const underAmc = amcData.assets_under_amc ?? 0;
          const missingAmc = amcData.assets_missing_amc ?? 0;
          return (
            <AnalyticsKpiCard
              key={metric.key}
              delay={idx}
              label={metric.label}
              icon={<Icon className="w-[18px] h-[18px]" />}
              value={underAmc.toLocaleString()}
              detail={`Under AMC · ${missingAmc.toLocaleString()} missing AMC`}
            />
          );
        }

        const displayValue =
          typeof value === "object" && value !== null
            ? "N/A"
            : formatValue(value as number | string | undefined | null);
        const canDownload = !!downloadHandler && displayValue !== "N/A" && displayValue !== "0";

        return (
          <AnalyticsKpiCard
            key={metric.key}
            delay={idx}
            label={metric.label}
            icon={<Icon className="w-[18px] h-[18px]" />}
            value={displayValue}
            detail={
              infoText || canDownload ? (
                <span className="inline-flex items-center gap-2">
                  {infoText ? <span title={infoText} className="inline-flex"><Info className="w-3.5 h-3.5" /></span> : null}
                  {canDownload ? (
                    <button
                      type="button"
                      title="Download data"
                      className="inline-flex"
                      onPointerDown={(e) => e.stopPropagation()}
                      onClick={async (e) => {
                        e.stopPropagation();
                        try { await downloadHandler!(); } catch (error) { console.error("Failed to download asset statistics metric:", error); }
                      }}
                    >
                      <Download className="w-3.5 h-3.5" />
                    </button>
                  ) : null}
                </span>
              ) : undefined
            }
          />
        );
  };

  if (onlyMetric) {
    const cfg = metricConfigs.find((m) => m.key === onlyMetric);
    return cfg ? <div className="h-full [&>*]:h-full">{renderTile(cfg, 0)}</div> : null;
  }

  return <AnalyticsKpiGrid columns={3}>{metricConfigs.map(renderTile)}</AnalyticsKpiGrid>;
};
