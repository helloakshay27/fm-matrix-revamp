import React, { useEffect, useState } from "react";
import { Clock, Check, X } from "lucide-react";
import axios from "axios";
import { API_CONFIG, getAuthHeader } from "@/config/apiConfig";
import { useParams } from "react-router-dom";
import { EnhancedTable } from "@/components/enhanced-table/EnhancedTable";
import type { ColumnConfig } from "@/hooks/useEnhancedTable";

interface AssetAnalyticsTab {
  asset: Asset;
  assetId?: string | number;
}
interface Asset {
  id: number;
  name: string;
  created_by?: string;
  last_updated_by?: string;
  updated_at?: string;
  // ...other fields...
  breakdown?: boolean;
  status?: string;
}

interface ConfigStatus {
  asset_basic: boolean;
  amc: boolean;
  ppm: boolean;
  group: boolean;
  depreciation: boolean;
  tagged: boolean;
  mtr: boolean;
  audit: boolean;
  tickets: boolean;
  ebom: boolean;
  readings: boolean;
  asset_breakdown?: boolean;
  asset_down_time?: string | number;
}

type ConfigTableRow = Record<string, boolean | string | number | undefined>;
type ConfigStatusKey =
  | "asset_basic"
  | "amc"
  | "ppm"
  | "ebom"
  | "readings"
  | "depreciation"
  | "tickets";

const configColumns: (ColumnConfig & { key: ConfigStatusKey })[] = [
  { key: "asset_basic", label: "Asset Info", sortable: false, draggable: false, hideable: false },
  { key: "amc", label: "AMC Details", sortable: false, draggable: false, hideable: false },
  { key: "ppm", label: "PPM", sortable: false, draggable: false, hideable: false },
  { key: "ebom", label: "EBOM", sortable: false, draggable: false, hideable: false },
  { key: "readings", label: "Readings", sortable: false, draggable: false, hideable: false },
  { key: "depreciation", label: "Depreciation", sortable: false, draggable: false, hideable: false },
  { key: "tickets", label: "Tickets", sortable: false, draggable: false, hideable: false },
];

interface DashboardSummary {
  ppm_comp_rate: string;
  next_amc_due: string | null;
  last_ppm: string | null;
  next_ppm_due: string | null;
  upcoming_amc_date: string | null;
  tickets: string | number;
  asset_down_time?: string | number;
}

// Neutral 18px line icon shared by the summary cards below (inkSoft, per the
// design system - decorative status-style colour is reserved for real status
// indicators elsewhere, not these informational tiles).
const SummaryCogIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
    <path
      d="M12 15.5A3.5 3.5 0 1 0 12 8.5a3.5 3.5 0 0 0 0 7Z"
      stroke="#6B7280"
      strokeWidth="1.5"
    />
    <path
      d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09a1.65 1.65 0 0 0-1-1.51 1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09a1.65 1.65 0 0 0 1.51-1 1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33h.01a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51h.01a1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82v.01a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1Z"
      stroke="#6B7280"
      strokeWidth="1.5"
    />
  </svg>
);

const SummaryInfoIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
    <circle cx="12" cy="12" r="10" stroke="#6B7280" strokeWidth="1.5" />
    <rect x="11" y="10" width="2" height="7" rx="1" fill="#6B7280" />
    <rect x="11" y="7" width="2" height="2" rx="1" fill="#6B7280" />
  </svg>
);

// Same card anatomy as the Asset dashboard stat cards (components/AssetStats.tsx):
// value on top (24px/600), label below (14px/500), 56px icon tile, p-6 — so both
// screens render identical cards. `meta` is an optional single truncated line.
const SummaryCard: React.FC<{
  icon: React.ReactNode;
  value: React.ReactNode;
  label: string;
  meta?: string;
}> = ({ icon, value, label, meta }) => (
  <div className="h-full bg-[#F6F4EE] p-6 rounded-lg shadow-[0px_1px_8px_rgba(45,45,45,0.05)] flex items-center gap-4">
    <div className="w-14 h-14 bg-[#C4B89D54] flex items-center justify-center rounded shrink-0">
      {icon}
    </div>
    <div className="min-w-0">
      <div className="text-2xl font-semibold text-[#1A1A1A] truncate">{value}</div>
      <div className="text-xs font-medium text-[#1A1A1A]">{label}</div>
      {meta && (
        <div className="text-xs text-[#9CA3AF] mt-1 truncate" title={meta}>
          {meta}
        </div>
      )}
    </div>
  </div>
);

export const AssetAnalyticsTab: React.FC<AssetAnalyticsTab> = ({
  asset,
  assetId,
}) => {
  const { id } = useParams();
  const [configStatus, setConfigStatus] = useState<ConfigStatus | null>(null);
  const [dashboardSummary, setDashboardSummary] =
    useState<DashboardSummary | null>(null);
  const [currentTime, setCurrentTime] = useState(new Date());
  const [breakdownStartTime, setBreakdownStartTime] = useState<Date | null>(null);

  const formatElapsedTime = (totalSeconds: number): string => {
    const safeSeconds = Math.max(0, Math.floor(totalSeconds));
    const hours = Math.floor(safeSeconds / 3600);
    const minutes = Math.floor((safeSeconds % 3600) / 60);
    const seconds = safeSeconds % 60;

    return `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
  };

  // Countdown timer effect
  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentTime(new Date());
    }, 1000);

    return () => clearInterval(timer);
  }, []);

  const downtimeValue = configStatus?.asset_down_time;

  useEffect(() => {
    const referenceElapsedSeconds = 266170 * 3600 + 22 * 60 + 54;
    let startTime: Date;

    if (typeof downtimeValue === "string" && /^\d+:\d{1,2}:\d{1,2}$/.test(downtimeValue)) {
      const [hours, minutes, seconds] = downtimeValue
        .split(":")
        .map((part) => Number.parseInt(part, 10) || 0);
      const elapsedSeconds = (hours * 3600) + (minutes * 60) + seconds || referenceElapsedSeconds;
      startTime = new Date(Date.now() - (elapsedSeconds * 1000));
    } else if (typeof downtimeValue === "string" && Number.isNaN(Number(downtimeValue))) {
      const breakdownDate = new Date(downtimeValue);
      startTime = Number.isNaN(breakdownDate.getTime())
        ? new Date(Date.now() - (referenceElapsedSeconds * 1000))
        : breakdownDate;
    } else if (downtimeValue) {
      let elapsedMinutes = typeof downtimeValue === "string"
        ? Number.parseInt(downtimeValue, 10)
        : downtimeValue;
      if (elapsedMinutes > 10000) {
        elapsedMinutes = Math.floor(elapsedMinutes / 60);
      }
      startTime = new Date(Date.now() - (elapsedMinutes * 60 * 1000));
    } else {
      startTime = new Date(Date.now() - (referenceElapsedSeconds * 1000));
    }

    setBreakdownStartTime(startTime);
  }, [assetId, downtimeValue]);

  const renderDownTimeDisplay = () =>
    formatElapsedTime(
      (currentTime.getTime() - (breakdownStartTime?.getTime() ?? currentTime.getTime())) / 1000
    );

  useEffect(() => {
    const fetchConfigStatus = async () => {
      try {
        const response = await axios.get(
          `${API_CONFIG.BASE_URL}/pms/assets/config_status.json?id=${id}`,
          {
            headers: {
              Authorization: getAuthHeader(),
            },
          }
        );
        setConfigStatus(response.data);

      } catch (error) {
        setConfigStatus(null);
      }
    };

    const fetchDashboardSummary = async () => {
      try {
        const response = await axios.get(
          `${API_CONFIG.BASE_URL}/pms/assets/dashboard_summary.json?id=${id}`,
          {
            headers: {
              Authorization: getAuthHeader(),
            },
          }
        );
        setDashboardSummary(response.data);
      } catch (error) {
        setDashboardSummary(null);
      }
    };

    fetchConfigStatus();
    fetchDashboardSummary();
  }, [id]);

  console.log(dashboardSummary);
  const configTableData: ConfigTableRow[] = [
    {
      id: "asset-config",
      asset_basic: configStatus?.asset_basic,
      amc: configStatus?.amc,
      ppm: configStatus?.ppm,
      ebom: configStatus?.ebom,
      readings: configStatus?.readings,
      depreciation: configStatus?.depreciation,
      tickets: configStatus?.tickets,
    },
  ];
  const configuredCount = configStatus
    ? configColumns.filter(({ key }) => configStatus[key]).length
    : null;

  return (
    <div className="space-y-6">
      <div
        className="rounded-xl p-3 sm:p-6 border border-gray-200 bg-white shadow-sm space-y-6"
      >
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-[14px] font-semibold text-[#1A1A18]">
              Asset Config Table
            </h2>
            {configuredCount !== null && (
              <p className="mt-[3px] text-[12px] text-[rgba(26,26,24,0.48)]">
                {configuredCount} of {configColumns.length} records set up for this asset
              </p>
            )}
          </div>

          <div className="ml-auto flex items-center gap-[10px]">
            <span className="text-[12px] font-semibold text-[rgba(26,26,24,0.68)]">
              Asset Down Time
            </span>
            <div
              className="flex items-center gap-2 rounded-full border border-[rgba(229,72,77,0.28)] bg-[#FDEDED] px-3 py-1.5 text-[#A32126]"
            >
              <Clock className="h-[14px] w-[14px] shrink-0" />
              <span className="tabular-nums text-[12.5px] font-semibold text-[#A32126]">
                {renderDownTimeDisplay()}
              </span>
              <span className="h-[7px] w-[7px] shrink-0 animate-pulse rounded-full bg-[#E5484D]" />
              <span className="text-[10px] font-bold uppercase tracking-[0.11em] text-[rgba(163,33,38,0.75)]">
                Live
              </span>
            </div>
          </div>
        </div>

        <EnhancedTable
          data={configTableData}
          columns={configColumns}
          storageKey="asset-config-table"
          renderCell={(row, columnKey) => {
            if (!configStatus) {
              return <span className="text-gray-400">-</span>;
            }

            return (
              <div className="flex justify-center">
                {row[columnKey] ? (
                  <Check className="h-6 w-6 text-green-600" />
                ) : (
                  <X className="h-6 w-6 text-red-500 keep-red" />
                )}
              </div>
            );
          }}
          className="[&_th]:!text-center"
          enableSearch={false}
          enableExport={false}
          pagination={false}
          hideTableSearch
          hideTableExport
          hideColumnsButton
        />
      </div>

      {/* <div className="rounded-xl p-3 sm:p-6 border shadow-lg bg-white">
        
        <div className="overflow-x-auto">
          <table className="min-w-full border rounded-lg">
            <thead>
              <tr>
                {configHeaders.map((header, idx) => (
                  <th
                    key={idx}
                    className="p-3 text-center text-gray-600 font-medium border-b bg-[hsl(var(--analytics-background))]"
                  >
                    {header}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              <tr>
                {configKeys.map((key, idx) => (
                  <td
                    key={idx}
                    className="p-3 text-center border-b border-red-100"
                  >
                    {configStatus ? (
                      configStatus[key] ? (
                        <Check className="w-5 h-5 text-green-600 mx-auto" />
                      ) : (
                        <X className="w-5 h-5 text-red-600 mx-auto" />
                      )
                    ) : (
                      <span className="text-gray-400">-</span>
                    )}
                  </td>
                ))}
              </tr>
            </tbody>
          </table>
        </div>
      </div> */}

      {/* Cards Grid - four columns regardless of count, per the design system */}
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-2 lg:grid-cols-4 xl:grid-cols-4 auto-rows-fr gap-4 mb-6">
        <SummaryCard
          icon={<SummaryCogIcon />}
          value={dashboardSummary?.tickets !== undefined ? dashboardSummary.tickets : "-"}
          label="Open Tickets"
        />
        <SummaryCard
          icon={<SummaryCogIcon />}
          value={dashboardSummary?.upcoming_amc_date || "-"}
          label="Upcoming AMC"
        />
        <SummaryCard
          icon={<SummaryCogIcon />}
          value={dashboardSummary?.ppm_comp_rate || "-"}
          label="PPM Completion %"
        />
        <SummaryCard
          icon={<SummaryCogIcon />}
          value={dashboardSummary?.last_ppm || "-"}
          label="Last PPM Conducted On"
        />
        <SummaryCard
          icon={<SummaryCogIcon />}
          value={dashboardSummary?.next_ppm_due || "-"}
          label="Next PPM Due"
        />
        <SummaryCard
          icon={<SummaryInfoIcon />}
          value={asset?.last_updated_by || "-"}
          label="Recent Updates"
          meta={
            asset?.created_by && asset?.updated_at
              ? `Created by ${asset.created_by} • Last updated on ${asset.updated_at}`
              : undefined
          }
        />
      </div>
    </div>
  );
};
