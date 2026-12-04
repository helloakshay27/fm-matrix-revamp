// new comment //
import React, { useState, useEffect } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { DateRange } from "react-day-picker";
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
} from "@dnd-kit/core";
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  rectSortingStrategy,
} from "@dnd-kit/sortable";
import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import {
  Calendar,
  BarChart3,
  TrendingUp,
  Activity,
  Package,
  Settings,
  Home,
  AlertCircle,
  GripVertical,
  MapPin,
  LayoutDashboard,
  Save,
  Loader2,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { fetchAllowedSites, Site } from "@/services/sitesAPI";
import { Sidebar } from "@/components/Sidebar";
import {
  UnifiedAnalyticsSelector,
  dashboardAnalyticsOptions,
  executiveAnalyticsOptions,
  syncTicketTypeWiseCard,
  TICKET_TYPE_WISE_ANALYTIC,
  TICKET_TYPE_WISE_ID,
} from "@/components/dashboard/UnifiedAnalyticsSelector";
import { AddToDashboardButton } from "@/components/dashboard/AddToDashboardButton";
import { useMyDashboardStore } from "@/stores/myDashboardStore";
import {
  fetchDashboardLayouts,
  createDashboardLayout,
  updateDashboardLayout,
  deleteDashboardLayout,
} from "@/services/dashboardLayoutAPI";
import { PatrollingCard } from "@/components/dashboard/PatrollingSection";
import { TicketAnalyticsCard } from "@/components/dashboard/TicketAnalyticsCard";
import { TaskAnalyticsCard } from "@/components/TaskAnalyticsCard";
import { AMCAnalyticsCard } from "@/components/AMCAnalyticsCard";
import { AMCStatusCard } from "@/components/AMCStatusCard";
import { AMCTypeDistributionCard } from "@/components/AMCTypeDistributionCard";
import { AMCExpiryAnalysisCard } from "@/components/AMCExpiryAnalysisCard";
import { AMCServiceTrackingCard } from "@/components/AMCServiceTrackingCard";
import { AMCVendorPerformanceCard } from "@/components/AMCVendorPerformanceCard";
import { AMCUnitResourceCard } from "@/components/AMCUnitResourceCard";
import { AMCServiceStatsCard } from "@/components/AMCServiceStatsCard";
import { AMCCoverageByLocationCard } from "@/components/AMCCoverageByLocationCard";
import { InventoryAnalyticsCard } from "@/components/InventoryAnalyticsCard";
import { ScheduleAnalyticsCard } from "@/components/dashboard/ScheduleAnalyticsCard";
// Import individual asset analytics components
import { AssetStatisticsCard } from "@/components/asset-analytics";
import { AssetAnalyticsCard } from "@/components/AssetAnalyticsCard";
// Import individual ticket analytics components from TicketDashboard
import communityAnalyticsAPI from "@/services/communityAnalyticsAPI";
import { CommunityEngagementMetricsCard } from "@/components/community/CommunityEngagementMetricsCard";
import { SiteWiseAdoptionRateCard } from "@/components/community/SiteWiseAdoptionRateCard";
import {
  TicketStatusOverviewCard,
  ProactiveReactiveCard,
  CategoryWiseProactiveReactiveCard,
  UnitCategoryWiseCard,
  TicketAgingMatrixCard,
} from "@/components/ticket-analytics";
import { ResponseTATCard } from "@/components/ResponseTATCard";
import { ResolutionTATCard } from "@/components/ResolutionTATCard";
// Import survey analytics components
import { SurveyStatusOverviewCard } from "@/components/SurveyStatusOverviewCard";
import { SurveyAnalyticsCard } from "@/components/SurveyAnalyticsCard";
import { surveyAnalyticsAPI } from "@/services/surveyAnalyticsAPI";
import { ticketAnalyticsAPI } from "@/services/ticketAnalyticsAPI";
import { taskAnalyticsAPI } from "@/services/taskAnalyticsAPI";
import { amcAnalyticsAPI } from "@/services/amcAnalyticsAPI";
import { amcAnalyticsDownloadAPI } from "@/services/amcAnalyticsDownloadAPI";
import { assetAnalyticsDownloadAPI } from "@/services/assetAnalyticsDownloadAPI";
import { inventoryAnalyticsAPI } from "@/services/inventoryAnalyticsAPI";
import { scheduleAnalyticsAPI } from "@/services/scheduleAnalyticsAPI";
import { assetAnalyticsAPI } from "@/services/assetAnalyticsAPI";
import { toast } from "sonner";
import {
  AnalyticsCard,
  AnalyticsKpiCard,
  AnalyticsKpiGrid,
  AnalyticsTable,
  AnalyticsDateFilterDialog,
} from "@/components/analytics-ui";
import "@/components/analytics-ui/analytics-ui.css";
import { DashboardHeader } from "@/components/DashboardHeader";
import { meetingRoomAnalyticsAPI } from "@/services/meetingRoomAnalyticsAPI";
import assetManagementAnalyticsAPI from "@/services/assetManagementAnalyticsAPI";
import CompanyAssetOverviewCard from "@/components/asset-management/CompanyAssetOverviewCard";
import CenterAssetsDowntimeMetricsCard from "@/components/asset-management/CenterAssetsDowntimeMetricsCard";
import HighestMaintenanceAssetsCard from "@/components/asset-management/HighestMaintenanceAssetsCard";
import AmcContractSummaryCard from "@/components/asset-management/AmcContractSummaryCard";
import AmcExpiringContractsCard from "@/components/asset-management/AmcExpiringContractsCard";
import AmcExpiredContractsCard from "@/components/asset-management/AmcExpiredContractsCard";
import helpdeskAnalyticsAPI from "@/services/helpdeskAnalyticsAPI";
import inventoryManagementAnalyticsAPI from "@/services/inventoryManagementAnalyticsAPI";
import TopConsumablesCenterOverviewCard from "@/components/consumables/TopConsumablesCenterOverviewCard";
import ConsumableInventoryQuarterlyComparisonCard from "@/components/consumables/ConsumableInventoryQuarterlyComparisonCard";
import InventoryOverviewSummaryCard from "@/components/inventory-management/InventoryOverviewSummaryCard";
import OverstockTop10ItemsCard from "@/components/inventory-management/OverstockTop10ItemsCard";
import { HelpdeskSnapshotCard } from "@/components/helpdesk/HelpdeskSnapshotCard";
import { TicketAgingClosureFeedbackCard } from "@/components/helpdesk/TicketAgingClosureFeedbackCard";
import { TicketPerformanceMetricsCard } from "@/components/helpdesk/TicketPerformanceMetricsCard";
import { CustomerExperienceFeedbackCard } from "@/components/helpdesk/CustomerExperienceFeedbackCard";
import { CustomerRatingOverviewCard } from "@/components/helpdesk/CustomerRatingOverviewCard";
import { TicketTypeWiseCard } from "@/components/helpdesk/TicketTypeWiseCard";
import { UnitCategoryWiseProactiveCard } from "@/components/helpdesk/UnitCategoryWiseProactiveCard";
import { CommonAreaCategoryWiseCard } from "@/components/helpdesk/CommonAreaCategoryWiseCard";
import { CommonAreaCategoryWiseProactiveCard } from "@/components/helpdesk/CommonAreaCategoryWiseProactiveCard";
import { ticketAnalyticsDownloadAPI } from "@/services/ticketAnalyticsDownloadAPI";
import { AIAssistantWidget } from "@/components/AIAssistantWidget";
import { DashboardAIAssistant } from "@/components/DashboardAIAssistant";
import { AiAssistantChat } from "@/components/dashboard/AiAssistantChat";
import { format as formatDate } from "date-fns";
import { HelpdeskAnalyticsCard } from "@/components/dashboard/HelpdeskAnalyticsCard";
import MeetingRoomUtilizationCard from "@/components/meeting-room/MeetingRoomUtilizationCard";
import { RevenueGenerationOverviewCard } from "@/components/meeting-room/RevenueGenerationOverviewCard";
import { CenterPerformanceOverviewCard } from "@/components/meeting-room/CenterPerformanceOverviewCard";
import ResponseTATQuarterlyCard from "@/components/meeting-room/ResponseTATQuarterlyCard";
import ResolutionTATQuarterlyCard from "@/components/meeting-room/ResolutionTATQuarterlyCard";
import parkingManagementAnalyticsAPI from "@/services/parkingManagementAnalyticsAPI";
import ParkingAllocationOverviewCard from "@/components/parking/ParkingAllocationOverviewCard";
import ExecutiveParkingStatsCard from "@/components/parking-analytics/ExecutiveParkingStatsCard";
import RenewableEnergyBreakdownCard from "@/components/renewable-energy/RenewableEnergyBreakdownCard";
import RenewableEnergyComparisonCard from "@/components/renewable-energy/RenewableEnergyComparisonCard";
import RenewableEnergyOverTimeCard from "@/components/renewable-energy/RenewableEnergyOverTimeCard";
import AmountOverviewCard from "@/components/accounting/AmountOverviewCard";
import AmountClientWiseCard from "@/components/accounting/AmountClientWiseCard";
import QuickGateOverviewCard from "@/components/quickgate/QuickGateOverviewCard";
import SiteWiseVisitorsCard from "@/components/quickgate/SiteWiseVisitorsCard";
import SiteWiseGoodsInwardCard from "@/components/quickgate/SiteWiseGoodsInwardCard";
import DeliveryVisitorsCard from "@/components/quickgate/DeliveryVisitorsCard";
import QuickGateGoodsStaffCard from "@/components/quickgate/QuickGateGoodsStaffCard";
import visitorManagementAnalyticsAPI from "@/services/visitorManagementAnalyticsAPI";
import VisitorTrendAnalysisCard from "@/components/visitor/VisitorTrendAnalysisCard";
import checklistManagementAnalyticsAPI from "@/services/checklistManagementAnalyticsAPI";
import permitToWorkAnalyticsAPI from "@/services/permitToWorkAnalyticsAPI";
import incidentAnalyticsAPI from "@/services/incidentAnalyticsAPI";
import IncidentSafetyMetricsCard from "@/components/incident/IncidentSafetyMetricsCard";
import escalationAnalyticsAPI from "@/services/escalationAnalyticsAPI";
import EscalationKpiCard from "@/components/escalation/EscalationKpiCard";
import ServicePartnerEvaluationCard from "@/components/escalation/ServicePartnerEvaluationCard";
import OccupancySummaryCard from "@/components/occupancy/OccupancySummaryCard";
import BodyInjuryChartCard from "@/components/incident-analytics/BodyInjuryChartCard";
// import ChartAiInsights from "@/components/dashboard/ChartAiInsights"; // AI Insights disabled for now
import utilityAnalyticsAPI from "@/services/utilityAnalyticsAPI";
import UtilityConsumptionCard from "@/components/utility/UtilityConsumptionCard";
import WaterConsumptionCard from "@/components/utility/WaterConsumptionCard";
import CarbonEmissionCard from "@/components/utility/CarbonEmissionCard";
import EnergyIntensityCard from "@/components/utility/EnergyIntensityCard";
import FuelConsumptionCard from "@/components/utility/FuelConsumptionCard";
import PowerConsumptionTopManagementCard from "@/components/utility/PowerConsumptionTopManagementCard";
import WaterConsumptionTopManagementCard from "@/components/utility/WaterConsumptionTopManagementCard";
import { SiteWiseEvConsumptionCard } from "@/components/utility/SiteWiseEvConsumptionCard";
import { SiteWiseDryWasteSegregationCard } from "@/components/utility/SiteWiseDryWasteSegregationCard";
import { CumulativePowerWidget } from "@/components/charts/CumulativePowerWidget";
import { SiteWisePowerConsumptionChart } from "@/components/charts/SiteWisePowerConsumptionChart";
import { WaterTimeSeriesChart } from "@/components/charts/WaterTimeSeriesChart";
import { ChecklistProgressQuarterlyCard } from "@/components/checklist-management/ChecklistProgressQuarterlyCard";
import { TopOverdueChecklistsCenterwiseCard } from "@/components/checklist-management/TopOverdueChecklistsCenterwiseCard";
import { RecentUpdatedSidebar } from "@/components/RecentUpdatedSidebar";
import GridLayout from "react-grid-layout";
import { Responsive, WidthProvider } from "react-grid-layout";
import "react-grid-layout/css/styles.css";
import "react-resizable/css/styles.css";

const ResponsiveGridLayout = WidthProvider(Responsive);

interface SelectedAnalytic {
  id: string;
  /** Set on the per-tile cards split out of the Asset Statistics card. */
  metric?: string;
  module:
  | "tickets"
  | "tasks"
  | "schedule"
  | "inventory"
  | "amc"
  | "assets"
  | "meeting_room"
  | "community"
  | "helpdesk"
  | "asset_management"
  | "inventory_management"
  | "parking_management"
  | "visitor_management"
  | "checklist_management"
  | "surveys"
  | "permit_to_work"
  | "incident_management"
  | "utility"
  | "amount_management"
  | "quickgate_management"
  | "escalation_management"
  | "occupancy_management"
  | "renewable_energy"
  | "patrolling";
  endpoint: string;
  title: string;
}

// Asset Statistics is one catalogue entry but each of its six tiles is its own draggable /
// resizable grid card. These helpers expand the entry into tiles for the grid and collapse
// the tiles back to the single entry the selector knows about.
const ASSET_STATS_ID = "assets_statistics";
const ASSET_STAT_TILES: Array<{ key: string; label: string }> = [
  { key: "total_assets", label: "Total Assets" },
  { key: "assets_in_use", label: "Assets in Use" },
  { key: "assets_in_breakdown", label: "Assets in Breakdown" },
  { key: "critical_assets_breakdown", label: "Critical Assets in Breakdown" },
  { key: "ppm_assets", label: "PPM Conduct Assets" },
  { key: "amc_assets", label: "AMC Assets" },
];
const expandAssetStats = (list: SelectedAnalytic[]): SelectedAnalytic[] =>
  list.flatMap((a) =>
    a.id === ASSET_STATS_ID && !a.metric
      ? ASSET_STAT_TILES.map((t) => ({ ...a, id: `${ASSET_STATS_ID}__${t.key}`, metric: t.key, title: t.label }))
      : [a]
  );
const collapseAssetStats = (list: SelectedAnalytic[]): SelectedAnalytic[] => {
  const seen = new Set<string>();
  const out: SelectedAnalytic[] = [];
  for (const a of list) {
    if (a.metric && a.id.startsWith(`${ASSET_STATS_ID}__`)) {
      if (seen.has(ASSET_STATS_ID)) continue;
      seen.add(ASSET_STATS_ID);
      const { metric, ...rest } = a;
      out.push({ ...rest, id: ASSET_STATS_ID, title: "Asset Statistics" });
    } else out.push(a);
  }
  return out;
};

interface DashboardData {
  tickets: any;
  tasks: any;
  schedule: any;
  inventory: any;
  amc: any;
  assets: any;
  meeting_room?: any;
  community?: any;
  helpdesk?: any;
  asset_management?: any;
  inventory_management?: any;
  parking_management?: any;
  visitor_management?: any;
  checklist_management?: any;
  surveys?: any;
  permit_to_work?: any;
  incident_management?: any;
  utility?: any;
  amount_management?: any;
  quickgate_management?: any;
  escalation_management?: any;
  occupancy_management?: any;
  renewable_energy?: any;
}

// Track errors per module/endpoint so we can show error state inside each analytic
type DashboardErrors = Partial<
  Record<keyof DashboardData, Record<string, string | null>>
> &
  Record<string, Record<string, string | null>>;

// Track last successful fetch key (by date range) per module/endpoint to prevent redundant network calls
type LastFetchedMap = Partial<
  Record<keyof DashboardData, Record<string, string>>
> &
  Record<string, Record<string, string>>;
// Track last failed fetch key (by date range) per module/endpoint to suppress auto-retries for the same range
type LastFailedMap = Partial<
  Record<keyof DashboardData, Record<string, string>>
> &
  Record<string, Record<string, string>>;

// Cards for these endpoints fetch their own data and ignore dashboardData, so a
// null dashboardData entry here does NOT mean "no data" — never show the
// empty-state card for them (see the quick-gate/occupancy/utility/incident cards).
const SELF_FETCH_ENDPOINTS = new Set<string>([
  "visitor_summary",
  "site_wise_visitors",
  "site_wise_goods_inward",
  "delivery_visitor_data",
  "goods_staff_overview",
  "occupancy_summary",
  "power_consumption_top_management",
  "water_consumption_top_management",
  "body_injury_chart",
  "safety_metrics",
  "escalation_kpis",
  "parking_statistics",
  "renewable_energy_breakdown",
  "renewable_energy_comparison",
  "renewable_energy_breakdown_over_time",
  "top_management_total_amount",
  "total_outstanding_amount_client_wise",
]);

const buildAssetStatusChartData = (data: any) => {
  const statusData = data?.assets_statistics?.status || data || {};
  const siteNames =
    data?.assets_statistics?.filters?.site_names ||
    data?.filters?.site_names ||
    [];
  const hasSiteNames = Array.isArray(siteNames) && siteNames.length > 0;

  const chartData = [
    {
      name: "In Use",
      value:
        statusData.assets_in_use_total ??
        statusData.total_assets_in_use ??
        0,
      color: "#C4B99D",
    },
    {
      name: "Breakdown",
      value:
        statusData.assets_in_breakdown_total ??
        statusData.total_assets_in_breakdown ??
        0,
      color: "#DAD6CA",
    },
    {
      name: "In Store",
      value: statusData.in_store ?? 0,
      color: "#D5DBDB",
    },
    {
      name: "Disposed",
      value: statusData.in_disposed ?? 0,
      color: "#A5A5A5",
    },
  ].filter((item) => item.value > 0);

  const info =
    statusData.info ??
    (hasSiteNames
      ? `Status distribution for ${siteNames.join(", ")}`
      : "Overall distribution between in-use, breakdown, in-store, disposed assets");

  return {
    data: chartData.length
      ? chartData
      : [{ name: "No Data", value: 0, color: "#D5DBDB" }],
    info,
  };
};

const buildAssetDistributionChartData = (data: any) => {
  const distribution =
    data?.assets_statistics?.assets_distribution ||
    data?.assets_distribution ||
    {};
  const siteNames =
    data?.assets_statistics?.filters?.site_names ||
    data?.filters?.site_names ||
    [];
  const hasSiteNames = Array.isArray(siteNames) && siteNames.length > 0;

  const itAssets =
    distribution.it_assets_count ?? data?.info?.total_it_assets ?? 0;
  const nonItAssets =
    distribution.non_it_assets_count ??
    data?.info?.total_non_it_assets ??
    0;

  const chartData =
    itAssets + nonItAssets > 0
      ? [
        { name: "IT Equipment", value: itAssets, color: "#C4B99D" },
        { name: "Non-IT Equipment", value: nonItAssets, color: "#DAD6CA" },
      ]
      : [{ name: "No Data", value: 0, color: "#D5DBDB" }];

  const info = hasSiteNames
    ? `IT vs Non-IT assets for ${siteNames.join(", ")}`
    : data?.info?.info || "Distribution between IT and Non-IT assets";

  return { data: chartData, info };
};

const buildAssetCategoryChartData = (data: any) => {
  let categories: Array<{ name: string; value: number }> = [];
  const siteNames =
    data?.assets_statistics?.filters?.site_names ||
    data?.filters?.site_names ||
    [];
  const hasSiteNames = Array.isArray(siteNames) && siteNames.length > 0;

  if (data?.assets_statistics?.asset_categorywise) {
    categories = data.assets_statistics.asset_categorywise.map((item: any) => ({
      name: item.category,
      value: Number(item.count) || 0,
    }));
  } else if (Array.isArray(data?.categories)) {
    categories = data.categories.map((item: any) => ({
      name: item.category_name,
      value: Number(item.asset_count) || 0,
    }));
  } else if (data?.asset_type_category_counts) {
    categories = Object.entries(data.asset_type_category_counts).map(
      ([name, value]: [string, any]) => ({
        name,
        value: Number(value) || 0,
      })
    );
  }

  const info = hasSiteNames
    ? `Category distribution for ${siteNames.join(", ")}`
    : "Assets category-wise based on site/date range";

  if (!categories.length) {
    categories = [{ name: "No Data", value: 0 }];
  }

  return { data: categories, info };
};

const buildAssetGroupChartData = (data: any) => {
  let groups: Array<{ name: string; value: number }> = [];
  const siteNames =
    data?.assets_statistics?.filters?.site_names ||
    data?.filters?.site_names ||
    [];
  const hasSiteNames = Array.isArray(siteNames) && siteNames.length > 0;

  if (data?.assets_statistics?.assets_group_count_by_name) {
    groups = data.assets_statistics.assets_group_count_by_name.map(
      (item: any) => ({
        name: item.group_name,
        value: Number(item.count) || 0,
      })
    );
  } else if (Array.isArray(data?.group_wise_assets)) {
    groups = data.group_wise_assets.map((item: any) => ({
      name: item.group_name,
      value: Number(item.asset_count) || 0,
    }));
  }

  const info = hasSiteNames
    ? `Group-wise assets for ${siteNames.join(", ")}`
    : data?.info || "Assets group-wise based on site/date range";

  if (!groups.length) {
    groups = [{ name: "No Data", value: 0 }];
  }

  return { data: groups, info };
};

// Executive date-range trigger + dialog (analytics-ui styling). Same behaviour as UnifiedDateRangeFilter.
const ExecutiveDateRangeFilter = ({
  dateRange,
  onDateRangeChange,
}: {
  dateRange: DateRange | undefined;
  onDateRangeChange: (range: DateRange | undefined) => void;
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");

  const toHtml = (d: Date) => formatDate(d, "yyyy-MM-dd");
  const toDisplay = (d: Date) => formatDate(d, "dd/MM/yyyy");
  const parseHtml = (v: string): Date | null => {
    if (!v) return null;
    const [y, m, d] = v.split("-").map(Number);
    return new Date(y, m - 1, d);
  };

  useEffect(() => {
    setStartDate(dateRange?.from ? toHtml(dateRange.from) : "");
    setEndDate(dateRange?.to ? toHtml(dateRange.to) : "");
  }, [dateRange]);

  const handleApply = () => {
    const from = parseHtml(startDate);
    const to = parseHtml(endDate);
    if (from && to) {
      onDateRangeChange({ from, to });
      setIsOpen(false);
      toast.success("Date range applied successfully");
    } else {
      toast.error("Please select both start and end dates");
    }
  };

  const handleClear = () => {
    setStartDate("");
    setEndDate("");
    onDateRangeChange(undefined);
    setIsOpen(false);
    toast.success("Date range cleared successfully");
  };

  const label = !dateRange?.from
    ? "Pick a date range"
    : dateRange.to
    ? `${toDisplay(dateRange.from)} - ${toDisplay(dateRange.to)}`
    : toDisplay(dateRange.from);

  return (
    <>
      <Button
        variant="ghost"
        onClick={() => setIsOpen(true)}
        className="flex h-10 items-center gap-2 rounded-xl border border-[rgba(26,26,24,0.09)] bg-white px-4 text-[13px] font-medium text-[#1A1A18] hover:bg-[#F7F6F2]"
      >
        <Calendar className="h-4 w-4 text-[rgba(26,26,24,0.68)]" />
        <span className="truncate">{label}</span>
      </Button>
      <AnalyticsDateFilterDialog
        isOpen={isOpen}
        onClose={() => setIsOpen(false)}
        startDate={startDate}
        endDate={endDate}
        onStartDateChange={setStartDate}
        onEndDateChange={setEndDate}
        onApply={handleApply}
        onReset={handleClear}
        title="Filter Date Range"
      />
    </>
  );
};

// Sortable Chart Item Component for Drag and Drop
/**
 * Puts `id`'s card at the very top of the grid. Cards that sat above it shift down by its height so
 * nothing overlaps; react-grid-layout's vertical compaction then closes any gap.
 */
const moveLayoutToTop = (layouts: GridLayout.Layout[], id: string): GridLayout.Layout[] => {
  const item = layouts.find((l) => l.i === id);
  if (!item || item.y === 0) return layouts;
  return layouts.map((l) =>
    l.i === id ? { ...l, y: 0 } : l.y < item.y ? { ...l, y: l.y + item.h } : l
  );
};

const SortableChartItem = ({
  id,
  children,
  className,
}: {
  id: string;
  children: React.ReactNode;
  className?: string;
}) => {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({
    id,
  });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.5 : 1,
  };

  // Handle pointer down to prevent drag on button/icon clicks
  const handlePointerDown = (e: React.PointerEvent) => {
    const target = e.target as HTMLElement;

    // Check if the click is on an element marked as non-draggable
    if (target.closest("[data-no-drag]")) {
      // Don't start dragging - just return without calling listeners
      return;
    }

    // Check if the click is on a button, icon, or download element
    // Check for lucide-react Download icon or any clickable SVG/button
    if (
      target.closest("button") ||
      target.closest("[data-download]") ||
      target.closest(".download-btn") ||
      target.closest("[data-download-button]") ||
      target.tagName === "BUTTON"
    ) {
      // Don't start dragging - just return without calling listeners
      return;
    }

    // Special handling for SVG icons - check if it's inside a clickable area
    if (target.tagName === "SVG" || target.closest("svg")) {
      const svg = target.tagName === "SVG" ? target : target.closest("svg");
      // Check if the SVG has a cursor-pointer class (indicating it's clickable)
      if (svg?.classList.contains("cursor-pointer") ||
        svg?.parentElement?.classList.contains("cursor-pointer")) {
        // Don't start dragging - just return without calling listeners
        return;
      }
    }

    // For other elements, proceed with drag
    if (listeners?.onPointerDown) {
      listeners.onPointerDown(e);
    }
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      {...attributes}
      onPointerDown={handlePointerDown}
      className={`relative cursor-grab active:cursor-grabbing transition-all duration-200 group ${className ?? ""
        }`}
    >
      {children}
    </div>
  );
};

// Simple loader overlay to show on each section while data is loading
const SectionLoader: React.FC<{
  loading: boolean;
  children: React.ReactNode;
  className?: string;
}> = ({ loading, children, className }) => {
  return (
    <div className={`relative h-full flex flex-col ${className ?? ""}`}>
      <div className="flex-1 overflow-auto relative z-0">
        {children}
      </div>
      {loading && (
        <div className="absolute inset-0 z-20 rounded-2xl bg-white flex items-center justify-center pointer-events-none">
          <div className="h-7 w-7 rounded-full border-2 border-gray-300 border-t-gray-600 animate-spin" />
        </div>
      )}
    </div>
  );
};

/**
 * Executive dashboard only: the analytics cards and their services turn the range into
 * YYYY-MM-DD with `date.toISOString().split("T")[0]`, which converts to UTC first. A picked
 * local-midnight date in a timezone ahead of UTC (IST) therefore goes out as the PREVIOUS day
 * (30/09 -> 2025-09-29). Pinning each bound to 12:00 UTC of the chosen calendar day makes the
 * UTC date and the local date identical, so every card sends exactly what was picked, with no
 * per-card changes. (Correct for timezones from UTC-12 to UTC+11.)
 */
const pinToCalendarDay = (d?: Date): Date | undefined =>
  d ? new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate(), 12, 0, 0)) : d;
const pinRange = (r?: DateRange): DateRange | undefined =>
  r ? { ...r, from: pinToCalendarDay(r.from), to: pinToCalendarDay(r.to) } : r;

const subtractCalendarMonths = (date: Date, months: number): Date => {
  const result = new Date(date);
  const day = result.getDate();
  result.setDate(1);
  result.setMonth(result.getMonth() - months);
  const lastDayOfTargetMonth = new Date(
    result.getFullYear(),
    result.getMonth() + 1,
    0
  ).getDate();
  result.setDate(Math.min(day, lastDayOfTargetMonth));
  return result;
};

export const Dashboard = () => {
  const navigate = useNavigate();
  const location = useLocation();

  // Determine if this is an executive dashboard to use separate storage
  const isExecutiveDashboard = location.pathname.includes('/dashboard-executive');
  const storagePrefix = isExecutiveDashboard ? 'executive' : 'regular';

  const [selectedAnalytics, setSelectedAnalytics] = useState<
    SelectedAnalytic[]
  >([]);
  const [dateRange, setDateRange] = useState<DateRange | undefined>(() => {
    const now = new Date();
    const from = isExecutiveDashboard
      ? subtractCalendarMonths(now, 2)
      : new Date(now.setFullYear(now.getFullYear() - 1));
    const initial: DateRange = {
      from,
      to: new Date(),
    };
    return isExecutiveDashboard ? pinRange(initial) : initial;
  });
  const [allowedSites, setAllowedSites] = useState<Site[]>([]);
  const [selectedSite, setSelectedSite] = useState<string>(() => {
    const stored = localStorage.getItem("selecteSiteIdsDashboard");
    return stored && !stored.includes(",") ? stored : "all";
  });
  const [sitesLoading, setSitesLoading] = useState(false);
  const activeSiteIds =
    selectedSite === "all"
      ? allowedSites.map((s) => s.id).join(",")
      : selectedSite;

  // What the AI Insights button on each chart analyses: the sites and period currently
  // selected. Memoised on primitives, not the objects — otherwise every render hands
  // the button a new object and it refetches.
  const insightScope = React.useMemo(() => {
    const d = (x?: Date) =>
      x
        ? `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, "0")}-${String(
            x.getDate()
          ).padStart(2, "0")}`
        : undefined;
    return {
      siteIds: String(activeSiteIds || "")
        .split(",")
        .map((v) => v.trim())
        .filter(Boolean),
      fromDate: d(dateRange?.from),
      toDate: d(dateRange?.to),
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeSiteIds, dateRange?.from?.getTime(), dateRange?.to?.getTime()]);
  const [dashboardData, setDashboardData] = useState<DashboardData>({
    tickets: null,
    tasks: null,
    schedule: null,
    inventory: null,
    amc: null,
    assets: null,
    meeting_room: null,
  });
  const [dashboardErrors, setDashboardErrors] = useState<DashboardErrors>({});
  const [lastFetchedKey, setLastFetchedKey] = useState<LastFetchedMap>({});
  const [lastFailedKey, setLastFailedKey] = useState<LastFailedMap>({});
  // Per-analytic loading map: { [module]: { [endpoint]: boolean } }
  const [loadingMap, setLoadingMap] = useState<
    Record<string, Record<string, boolean>>
  >({});
  const [loading, setLoading] = useState(false);
  const [chartOrder, setChartOrder] = useState<string[]>([]);
  // Ticket type ("technical", "non-technical", ...) chosen in the Ticket Type Wise card's dropdown.
  // Passed to the ticket / helpdesk endpoints below; "all" sends no filter.
  const [ticketTypeFilter, setTicketTypeFilter] = useState<string>("all");
  const [layouts, setLayouts] = useState<GridLayout.Layout[]>([]);

  // Rendered height (px) of each chart's open AI Insights panel, keyed by layout id.
  // react-grid-layout gives every item a FIXED height, so without this the panel is
  // either clipped or overlaps the chart below. effectiveLayouts turns these into extra
  // rows, and the card grows and shrinks as the panel opens, loads and collapses.
  const [insightHeights, setInsightHeights] = useState<Record<string, number>>({});
  const handleInsightHeight = React.useCallback((chartId: string, px: number) => {
    setInsightHeights((prev) => {
      const next = Math.round(px);
      // Ignore sub-row jitter, or a ResizeObserver feedback loop re-renders forever.
      if (Math.abs((prev[chartId] ?? 0) - next) < 8) return prev;
      if (next <= 0) {
        if (!(chartId in prev)) return prev;
        const { [chartId]: _drop, ...rest } = prev;
        return rest;
      }
      return { ...prev, [chartId]: next };
    });
  }, []);
  const isInitialMount = React.useRef(true);

  // --- My Dashboard (pinned cards, persisted server-side via /dashboard_layouts) ---
  const [dashboardTab, setDashboardTab] = useState<"build" | "my-dashboard">("build");
  const myDashboardCards = useMyDashboardStore((s) => s.cards);
  const addMyDashboardCard = useMyDashboardStore((s) => s.addCard);
  const setMyDashboardServerId = useMyDashboardStore((s) => s.setServerId);
  const updateMyDashboardCardLayout = useMyDashboardStore((s) => s.updateCardLayout);
  const markMyDashboardSaved = useMyDashboardStore((s) => s.markSaved);
  const [isSavingMyDashboard, setIsSavingMyDashboard] = useState(false);
  // "regular"/"executive" chart_code prefix so pinning the same analytic id from
  // /dashboard and /dashboard-executive never collide on the shared backend rows.
  const myDashboardChartPrefix = `${storagePrefix}_`;

  // Flat id -> {module, endpoint, title} lookup built from the same catalog
  // UnifiedAnalyticsSelector uses, so a chart_code fetched from the server (saved from
  // another browser/session) can be turned back into a renderable SelectedAnalytic.
  const analyticsCatalogById = React.useMemo(() => {
    const catalog: Record<string, { module: SelectedAnalytic["module"]; endpoint: string; title: string }> = {};
    const source = isExecutiveDashboard ? executiveAnalyticsOptions : dashboardAnalyticsOptions;
    Object.entries(source).forEach(([moduleKey, moduleDef]) => {
      (moduleDef as unknown as { options: { id: string; endpoint: string; label: string; module?: string }[] }).options.forEach((option) => {
        catalog[option.id] = {
          module: (option.module ?? moduleKey) as SelectedAnalytic["module"],
          endpoint: option.endpoint,
          title: option.label,
        };
      });
    });
    if (isExecutiveDashboard) {
      catalog[TICKET_TYPE_WISE_ANALYTIC.id] = {
        module: TICKET_TYPE_WISE_ANALYTIC.module,
        endpoint: TICKET_TYPE_WISE_ANALYTIC.endpoint,
        title: TICKET_TYPE_WISE_ANALYTIC.title,
      };
    }
    return catalog;
  }, [isExecutiveDashboard]);

  // My Dashboard cards re-expressed as SelectedAnalytic so they can be run through the
  // same renderAnalyticsCard/fetchAnalyticsData machinery as the Build Dashboard tab.
  const pinnedAnalytics: SelectedAnalytic[] = React.useMemo(
    () =>
      myDashboardCards.map((card) => ({
        id: card.chartId,
        module: card.moduleKey as SelectedAnalytic["module"],
        endpoint: card.subTab,
        title: card.label,
      })),
    [myDashboardCards]
  );

  // The filter only applies while the Ticket Type Wise card (which owns the dropdown) is on screen
  // — selected here or pinned to My Dashboard — so a hidden card can never silently filter others.
  const ticketTypeCardVisible =
    selectedAnalytics.some((a) => a.endpoint === TICKET_TYPE_WISE_ANALYTIC.endpoint) ||
    pinnedAnalytics.some((a) => a.endpoint === TICKET_TYPE_WISE_ANALYTIC.endpoint);
  const ticketTypeFilterValue =
    ticketTypeCardVisible && ticketTypeFilter !== "all" ? ticketTypeFilter : undefined;

  const myDashboardLayout: GridLayout.Layout[] = React.useMemo(
    () =>
      myDashboardCards.map((card) => {
        const [xStr, yStr] = card.position.split(",");
        return {
          i: card.chartId,
          x: Number(xStr) || 0,
          y: Number(yStr) || 0,
          w: Number(card.width) || 12,
          h: Number(card.height) || 8,
          minW: 4,
          minH: 3,
        };
      }),
    [myDashboardCards]
  );

  // Mirrors RevampDashboardPage's handleMyDashboardMaintenanceLayoutChange: updates local state
  // immediately, and PATCHes /dashboard_layouts/{id} right away so a drag/resize on My Dashboard
  // doesn't sit unsaved until the next explicit "Save Dashboard" click. A card that was pinned in
  // this session and never saved yet has no serverId — POST it once here instead of silently
  // skipping the API call, so the very first drag on a brand-new card also persists.
  const handleMyDashboardLayoutPersist = (layout: GridLayout.Layout[]) => {
    layout.forEach((item) => {
      const card = myDashboardCards.find((c) => c.chartId === item.i);
      if (!card) return;
      const height = String(item.h);
      const width = String(item.w);
      const position = `${item.x},${item.y}`;
      if (height === card.height && width === card.width && position === card.position) return;
      updateMyDashboardCardLayout(item.i, { height, width, position });

      const payload = { chart_code: card.chartId, height, width, position };
      const persist = card.serverId
        ? updateDashboardLayout(card.serverId, payload)
        : createDashboardLayout(payload).then((saved) => {
          setMyDashboardServerId(card.chartId, saved.id);
          return saved;
        });
      persist.catch((error) => {
        console.error(`Failed to save layout for ${card.chartId}:`, error);
      });
    });
  };

  const getCurrentUserId = (): number | null => {
    const raw = localStorage.getItem("userId") ?? localStorage.getItem("user_id");
    const id = Number(raw);
    return raw && !Number.isNaN(id) ? id : null;
  };

  // Fetch this user's persisted /dashboard_layouts as soon as My Dashboard opens, and rebuild
  // any card saved from another browser/session that isn't in local storage yet — classifying
  // its module/endpoint from the analytics catalog since the backend row only stores chart_code.
  useEffect(() => {
    if (dashboardTab !== "my-dashboard") return;
    const userId = getCurrentUserId();
    if (!userId) return;
    let cancelled = false;
    fetchDashboardLayouts(userId)
      .then((rows) => {
        if (cancelled) return;
        const localChartIds = new Set(myDashboardCards.map((c) => c.chartId));
        const seenThisRun = new Set<string>();
        rows.forEach((row) => {
          if (!row.chart_code || !row.chart_code.startsWith(myDashboardChartPrefix)) return;
          if (seenThisRun.has(row.chart_code)) return;
          seenThisRun.add(row.chart_code);

          if (localChartIds.has(row.chart_code)) {
            setMyDashboardServerId(row.chart_code, row.id);
            return;
          }

          const analyticId = row.chart_code.slice(myDashboardChartPrefix.length);
          const classified = analyticsCatalogById[analyticId];
          if (!classified) {
            console.warn(`My Dashboard: chart_code "${row.chart_code}" doesn't match any known analytic — skipping.`);
            return;
          }
          addMyDashboardCard({
            chartId: row.chart_code,
            label: classified.title,
            moduleKey: classified.module,
            subTab: classified.endpoint,
            height: row.height ?? "8",
            width: row.width ?? "12",
            position: row.position ?? "0,0",
          });
          setMyDashboardServerId(row.chart_code, row.id);
        });
      })
      .catch((error) => console.error("Error fetching dashboard layouts:", error));
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dashboardTab, myDashboardChartPrefix]);

  const handleSaveMyDashboard = async () => {
    const userId = getCurrentUserId();
    if (!userId) {
      toast.error("Could not determine the logged-in user — please log in again.");
      return;
    }
    setIsSavingMyDashboard(true);
    try {
      // Only "my" existing rows — show/update/destroy aren't scoped to the caller server-side,
      // so an unfiltered GET here would let another user's same-chart_code row get matched.
      const existing = await fetchDashboardLayouts(userId);
      const existingByChartCode = new Map(existing.map((row) => [row.chart_code, row]));
      const localChartCodes = new Set(myDashboardCards.map((c) => c.chartId));

      const upserts = await Promise.allSettled(
        myDashboardCards.map(async (card) => {
          const payload = {
            chart_code: card.chartId,
            height: card.height,
            width: card.width,
            position: card.position,
          };
          const match = existingByChartCode.get(card.chartId);
          const saved = match
            ? await updateDashboardLayout(match.id, payload)
            : await createDashboardLayout(payload);
          setMyDashboardServerId(card.chartId, saved.id);
        })
      );

      // Rows for cards the user has since removed locally — clean them up server-side too.
      const deletions = await Promise.allSettled(
        existing
          .filter((row) => row.chart_code?.startsWith(myDashboardChartPrefix) && !localChartCodes.has(row.chart_code))
          .map((row) => deleteDashboardLayout(row.id))
      );

      const failedUpserts = upserts.filter((r) => r.status === "rejected").length;
      const failedDeletions = deletions.filter((r) => r.status === "rejected").length;
      if (failedUpserts || failedDeletions) {
        toast.error(
          `Dashboard saved with ${failedUpserts + failedDeletions} error(s) — some cards may not have synced.`
        );
      } else {
        toast.success("Dashboard saved");
      }
      markMyDashboardSaved();
    } catch (error) {
      console.error("Error saving dashboard:", error);
      toast.error("Failed to save dashboard. Please try again.");
    } finally {
      setIsSavingMyDashboard(false);
    }
  };

  // Drag and drop sensors
  const sensors = useSensors(
    useSensor(PointerSensor),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  );

  // Convert date to DD/MM/YYYY format for date range display
  const convertDateToString = (date: Date): string => {
    const day = date.getDate().toString().padStart(2, "0");
    const month = (date.getMonth() + 1).toString().padStart(2, "0");
    const year = date.getFullYear();
    return `${day}/${month}/${year}`;
  };

  // Load saved layout and selected analytics from localStorage on mount
  useEffect(() => {
    const savedLayout = localStorage.getItem(`${storagePrefix}DashboardGridLayout`);
    const savedAnalytics = localStorage.getItem(`${storagePrefix}DashboardSelectedAnalytics`);

    console.log(`🔍 Loading ${storagePrefix} dashboard from localStorage:`, { savedLayout, savedAnalytics });

    if (savedLayout) {
      try {
        const parsedLayout = JSON.parse(savedLayout);
        console.log("✅ Parsed saved layout:", parsedLayout);

        // Build id→endpoint map from saved analytics for accurate endpoint lookup
        const idToEndpoint: Record<string, string> = {};
        if (savedAnalytics) {
          try {
            (JSON.parse(savedAnalytics) as { id: string; endpoint: string }[]).forEach((a) => {
              if (a.id && a.endpoint) idToEndpoint[a.id] = a.endpoint;
            });
          } catch (e) { console.warn('Could not parse saved analytics for migration', e); }
        }

        // Per-endpoint config: h=default, minH=minimum, maxH=maximum allowed (for compact cards)
        const cardConfig: Record<string, { h: number; minH: number; maxH?: number }> = {
          // compact stat-box cards — cap at maxH=6 so oversized saved layouts shrink
          engagement_metrics: { h: 4, minH: 3, maxH: 4 },
          snapshot: { h: 4, minH: 3, maxH: 4 },
          customer_experience_feedback: { h: 4, minH: 3, maxH: 4 },
          revenue_generation_overview: { h: 4, minH: 3, maxH: 4 },
          amc_contract_summary: { h: 4, minH: 3, maxH: 4 },
          company_asset_overview: { h: 4, minH: 3, maxH: 4 },
          // default chart/mixed cards
          customer_rating_overview: { h: 8, minH: 6 },
          type_distribution: { h: 8, minH: 6 },
          ticket_status: { h: 8, minH: 6 },
          tickets_proactive_reactive: { h: 8, minH: 6 },
          asset_status: { h: 8, minH: 6 },
          group_wise: { h: 8, minH: 6 },
          category_wise: { h: 8, minH: 6 },
          expiry_analysis: { h: 8, minH: 6 },
          service_stats: { h: 8, minH: 6 },
          // tall table cards
          site_wise_adoption_rate: { h: 10, minH: 8 },
          center_performance_overview: { h: 10, minH: 8 },
          ticket_aging_matrix: { h: 10, minH: 8 },
          tickets_categorywise: { h: 10, minH: 8 },
          unit_categorywise: { h: 10, minH: 8 },
          tickets_unit_categorywise: { h: 10, minH: 8 },
          response_tat: { h: 10, minH: 8 },
          tickets_response_tat: { h: 10, minH: 8 },
          resolution_tat: { h: 10, minH: 8 },
          tickets_resolution_tat: { h: 10, minH: 8 },
          cm_progress_quarterly: { h: 10, minH: 8 },
          cm_overdue_centerwise: { h: 10, minH: 8 },
          center_assets_downtime: { h: 10, minH: 8 },
          highest_maintenance_assets: { h: 10, minH: 8 },
          amc_contract_expiry_90: { h: 10, minH: 8 },
          amc_contract_expired: { h: 10, minH: 8 },
          top_consumables_center: { h: 10, minH: 8 },
          inventory_overstock_top10: { h: 10, minH: 8 },
          parking_statistics: { h: 10, minH: 8 },
          renewable_energy_breakdown: { h: 10, minH: 8 },
          renewable_energy_comparison: { h: 10, minH: 8 },
          renewable_energy_breakdown_over_time: { h: 10, minH: 8 },
          top_management_total_amount: { h: 4, minH: 3, maxH: 4 },
          total_outstanding_amount_client_wise: { h: 10, minH: 8 },
          visitor_summary: { h: 4, minH: 3, maxH: 4 },
          site_wise_visitors: { h: 10, minH: 8 },
          site_wise_goods_inward: { h: 10, minH: 8 },
          delivery_visitor_data: { h: 10, minH: 8 },
          goods_staff_overview: { h: 4, minH: 3, maxH: 4 },
          safety_metrics: { h: 4, minH: 3, maxH: 4 },
          escalation_kpis: { h: 4, minH: 3, maxH: 4 },
          occupancy_summary: { h: 4, minH: 3, maxH: 4 },
          parking_allocation_overview: { h: 10, minH: 8 },
          technical_checklist: { h: 10, minH: 8 },
          non_technical_checklist: { h: 10, minH: 8 },
          top_ten_checklist: { h: 10, minH: 8 },
          site_wise_checklist: { h: 10, minH: 8 },
          ticket_performance_metrics: { h: 10, minH: 8 },
          aging_closure_feedback: { h: 9, minH: 8, maxH: 9 },
          center_wise_meeting_room_utilization: { h: 10, minH: 8 },
          asset_statistics: { h: 10, minH: 8 },
          visitor_trend_analysis: { h: 10, minH: 8 },
          response_tat_performance_quarterly: { h: 10, minH: 8 },
          resolution_tat_performance_quarterly: { h: 10, minH: 8 },
          unit_categorywise_proactive: { h: 10, minH: 8 },
          common_area_categorywise: { h: 10, minH: 8 },
          common_area_categorywise_proactive: { h: 10, minH: 8 },
          inventory_overview_summary: { h: 4, minH: 3, maxH: 4 },
          consumable_inventory_value_quarterly: { h: 10, minH: 8 },
          status_overview: { h: 10, minH: 8 },
          unit_resource_wise: { h: 10, minH: 8 },
          service_tracking: { h: 10, minH: 8 },
          coverage_by_location: { h: 10, minH: 8 },
          vendor_performance: { h: 10, minH: 8 },
          energy_kpis: { h: 4, minH: 3, maxH: 4 },
          sub_meter_sources: { h: 10, minH: 8 },
          site_wise_power: { h: 10, minH: 8 },
          water_kpis: { h: 4, minH: 3, maxH: 4 },
          source_breakdown: { h: 10, minH: 8 },
          site_wise_water: { h: 10, minH: 8 },
          water_time_series: { h: 10, minH: 8 },
          carbon_emission: { h: 4, minH: 3, maxH: 4 },
          energy_intensity: { h: 4, minH: 3, maxH: 4 },
          card_fuel_consumption: { h: 4, minH: 3, maxH: 4 },
          power_consumption_top_management: { h: 8, minH: 6 },
          water_consumption_top_management: { h: 5, minH: 4, maxH: 6 },
          site_wise_ev_consumption: { h: 10, minH: 8 },
          site_wise_dry_waste_segregation: { h: 10, minH: 8 },
        };

        const migratedLayout = parsedLayout.map((item: GridLayout.Layout) => {
          // Asset Statistics tiles are compact cards of their own. An earlier pass applied the
          // old combined card's 8-row minimum to them — reset those to the compact size.
          if (item.i?.startsWith(`${ASSET_STATS_ID}__`)) {
            // Tiles are content-sized (~2 rows); shrink the old 3-row default so no blank band shows below.
            return (item.minH && item.minH > 2) || item.h === 3 ? { ...item, h: 2, minH: 2 } : item;
          }
          // Prefer endpoint from saved analytics; fall back to stripping first module prefix
          const endpoint = idToEndpoint[item.i] ?? item.i?.replace(/^[^_]+_/, '') ?? '';
          const cfg = cardConfig[endpoint];
          if (!cfg) return item;

          const tooShort = item.h < cfg.minH;
          const tooTall = cfg.maxH != null && item.h > cfg.maxH;
          if (tooShort || tooTall) {
            return { ...item, h: cfg.h, minH: cfg.minH };
          }
          return item;
        });
        // One-time: an already-saved Ticket Type Wise card was added at the bottom/middle before it
        // was meant to lead — move it to the top once, then respect wherever the user drags it.
        const topFlagKey = `${storagePrefix}DashboardTicketTypeAtTop-v1`;
        let layoutToApply = migratedLayout;
        if (!localStorage.getItem(topFlagKey)) {
          layoutToApply = moveLayoutToTop(migratedLayout, TICKET_TYPE_WISE_ID);
          localStorage.setItem(topFlagKey, "1");
          if (layoutToApply !== migratedLayout) {
            localStorage.setItem(`${storagePrefix}DashboardGridLayout`, JSON.stringify(layoutToApply));
          }
        }
        setLayouts(layoutToApply);
      } catch (e) {
        console.error("❌ Failed to parse saved layout", e);
      }
    }

    if (savedAnalytics) {
      try {
        // Re-derive module from the catalog: asset cards saved under
        // "asset_management" earlier must run under "assets" to be fetched.
        const rehydratedAnalytics = (JSON.parse(savedAnalytics) as SelectedAnalytic[]).map((a) =>
          analyticsCatalogById[a.id] ? { ...a, module: analyticsCatalogById[a.id].module } : a
        );
        // Ticket Type Wise is derived from the Helpdesk selection — re-sync rather than trust storage.
        const parsedAnalytics = isExecutiveDashboard
          ? syncTicketTypeWiseCard(rehydratedAnalytics)
          : rehydratedAnalytics;
        console.log("✅ Parsed saved analytics:", parsedAnalytics);
        setSelectedAnalytics(expandAssetStats(parsedAnalytics));
        // Pre-mark every saved analytic as loading so the spinner shows
        // from the very first render instead of flashing empty card content.
        const initLoadingMap: Record<string, Record<string, boolean>> = {};
        parsedAnalytics.forEach((a: { module: string; endpoint: string }) => {
          initLoadingMap[a.module] = initLoadingMap[a.module] || {};
          initLoadingMap[a.module][a.endpoint] = true;
        });
        setLoadingMap(initLoadingMap);
      } catch (e) {
        console.error("❌ Failed to parse saved analytics", e);
      }
    } else if (isExecutiveDashboard) {
      // First visit to the executive dashboard: preselect the Asset Management cards
      // so it doesn't open empty. Once the user changes the selection it is saved
      // to localStorage and this default no longer applies.
      const defaultAssetCardIds = [
        "am_company_asset_overview",
        "am_center_assets_downtime",
        "am_highest_maintenance_assets",
        "assets_status",
        "assets_statistics",
        "assets_group_wise",
        "assets_category_wise",
      ];
      const defaultAnalytics = defaultAssetCardIds
        .filter((id) => analyticsCatalogById[id])
        .map((id) => ({
          id,
          module: analyticsCatalogById[id].module,
          endpoint: analyticsCatalogById[id].endpoint,
          title: analyticsCatalogById[id].title,
        })) as SelectedAnalytic[];
      setSelectedAnalytics(expandAssetStats(defaultAnalytics));
      const initLoadingMap: Record<string, Record<string, boolean>> = {};
      defaultAnalytics.forEach((a) => {
        initLoadingMap[a.module] = initLoadingMap[a.module] || {};
        initLoadingMap[a.module][a.endpoint] = true;
      });
      setLoadingMap(initLoadingMap);
    }
    // If site_id or access_token are present in the URL, persist them to localStorage
    // so the dashboard's own site selection (a dedicated key, since the shared
    // `selectedSiteId` key is already used by other pages) is seeded from the URL.
    try {
      const params = new URLSearchParams(window.location.search);
      const siteIdParam = params.get('site_id');
      const accessTokenParam = params.get('access_token');
      if (siteIdParam) {
        console.log(`Setting selecteSiteIdsDashboard from URL param: ${siteIdParam}`);
        localStorage.setItem('selecteSiteIdsDashboard', siteIdParam);
      }
      if (accessTokenParam) {
        console.log(`Setting access_token from URL param: [REDACTED]`);
        localStorage.setItem('access_token', accessTokenParam);
      }
    } catch (e) {
      console.warn('Unable to persist URL site_id/access_token to localStorage', e);
    }

    // Mark initial mount as complete
    isInitialMount.current = false;
  }, [storagePrefix]);

  // Load allowed sites for the current user and default-select their current site
  useEffect(() => {
    let cancelled = false;
    const userId =
      localStorage.getItem("userId") ??
      localStorage.getItem("user_id") ??
      "";
    if (!userId) {
      setSitesLoading(false);
      return;
    }
    setSitesLoading(true);
    fetchAllowedSites(userId)
      .then((res) => {
        if (cancelled) return;
        const sites = res.sites ?? [];
        setAllowedSites(sites);
        if (sites.length > 0) {
          const stored = localStorage.getItem("selecteSiteIdsDashboard");
          const valid =
            stored &&
            !stored.includes(",") &&
            sites.some((s) => String(s.id) === stored);
          setSelectedSite(valid ? stored : "all");
        }
      })
      .catch((err) => {
        if (cancelled) return;
        console.error("Failed to fetch allowed sites:", err);
      })
      .finally(() => {
        if (!cancelled) setSitesLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  // Update chart order and generate layout only for new cards when selected analytics change
  useEffect(() => {
    console.log("🔄 selectedAnalytics changed:", selectedAnalytics.length, "isInitialMount:", isInitialMount.current);

    // Skip layout generation on initial mount - layouts are loaded from localStorage
    if (isInitialMount.current) {
      console.log("⏭️ Skipping layout generation on initial mount");
      setChartOrder(selectedAnalytics.map((analytic) => analytic.id));
      return;
    }

    // Skip layout generation when no analytics selected (fires on initial mount before
    // localStorage loads because the first effect sets isInitialMount=false synchronously)
    if (selectedAnalytics.length === 0) {
      setChartOrder([]);
      return;
    }

    setChartOrder(selectedAnalytics.map((analytic) => analytic.id));

    console.log("📐 Current layouts:", layouts);

    // Only generate layouts for new cards that don't have existing layouts
    const newLayouts = selectedAnalytics.map((analytic, index) => {
      const existingLayout = layouts.find((l) => l.i === analytic.id);
      if (existingLayout) {
        console.log("✅ Using existing layout for:", analytic.id, existingLayout);
        return existingLayout;
      }

      console.log("🆕 Generating new layout for:", analytic.id);

      // Cards that should use compact height (simple stat/metric cards only)
      const compactCards = [
        'customer_experience_feedback',
        'engagement_metrics',
        'revenue_generation_overview',
        'amc_contract_summary',
        'snapshot',                  // helpdesk snapshot — 5 stat boxes, no table
        'company_asset_overview',    // 3 stat boxes only
        'inventory_overview_summary', // 6 stat boxes only
        'energy_kpis',               // 4 KPI stat boxes
        'water_kpis',                // 4 KPI stat boxes
        'carbon_emission',           // 2 KPI stat boxes
        'energy_intensity',          // 4 KPI stat boxes
      ];

      // Table-heavy and complex cards that need extra height to show all rows
      const tallCards = [
        'site_wise_adoption_rate',
        'center_performance_overview',
        'ticket_aging_matrix',
        'tickets_categorywise',
        'unit_categorywise',
        'tickets_unit_categorywise',
        'response_tat',
        'tickets_response_tat',
        'resolution_tat',
        'tickets_resolution_tat',
        'cm_progress_quarterly',
        'cm_overdue_centerwise',
        'center_assets_downtime',
        'highest_maintenance_assets',
        'amc_contract_expiry_90',
        'amc_contract_expired',
        'top_consumables_center',
        'inventory_overstock_top10',
        'parking_allocation_overview',
        'technical_checklist',
        'non_technical_checklist',
        'top_ten_checklist',
        'site_wise_checklist',
        'ticket_performance_metrics',
        'aging_closure_feedback',
        'center_wise_meeting_room_utilization',
        'asset_statistics',
        'visitor_trend_analysis',
        'response_tat_performance_quarterly',
        'resolution_tat_performance_quarterly',
        'unit_categorywise_proactive',
        'common_area_categorywise',
        'common_area_categorywise_proactive',
        'consumable_inventory_value_quarterly',
        'status_overview',
        'unit_resource_wise',
        'service_tracking',
        'coverage_by_location',
        'vendor_performance',
        'service_stats',
        'sub_meter_sources',
        'site_wise_power',
        'source_breakdown',
        'site_wise_water',
        'water_time_series',
        'site_wise_ev_consumption',
        'site_wise_dry_waste_segregation',
      ];

      const isCompactCard = compactCards.includes(analytic.endpoint);
      const isTallCard = tallCards.includes(analytic.endpoint);

      const h4Cards = ['engagement_metrics', 'customer_experience_feedback', 'snapshot', 'company_asset_overview', 'inventory_overview_summary', 'revenue_generation_overview', 'amc_contract_summary', 'energy_kpis', 'water_kpis', 'carbon_emission', 'energy_intensity', 'card_fuel_consumption'];
      const h9Cards = ['aging_closure_feedback'];
      const cardH = h4Cards.includes(analytic.endpoint) ? 4 : h9Cards.includes(analytic.endpoint) ? 9 : isCompactCard ? 5 : isTallCard ? 10 : 8;
      const cardMinH = h4Cards.includes(analytic.endpoint) ? 3 : h9Cards.includes(analytic.endpoint) ? 8 : isCompactCard ? 4 : isTallCard ? 8 : 6;

      // Find the maximum y position to place new cards below existing ones
      const maxY = layouts.length > 0
        ? Math.max(...layouts.map(l => l.y + l.h))
        : 0;

      // Full width layout for analytics cards: each card takes full width (12 columns)
      // Recent Updates sidebar is outside the grid system
      const row = index;

      if (analytic.metric) {
        const tiles = selectedAnalytics.filter((a) => a.metric);
        const n = tiles.findIndex((a) => a.id === analytic.id);
        return { i: analytic.id, x: (n % 3) * 4, y: maxY + Math.floor(n / 3) * 2, w: 4, h: 2, minW: 2, minH: 2 };
      }

      return {
        i: analytic.id,
        x: 0, // Start at column 0 for full width
        y: maxY + row * cardH,
        w: 12, // Full width (12 columns)
        h: cardH,
        minW: 4,
        minH: cardMinH,
      };
    });

    // Remove layouts for cards that are no longer selected
    const selectedIds = selectedAnalytics.map(a => a.id);
    let filteredLayouts = newLayouts.filter(layout => selectedIds.includes(layout.i));

    // Ticket Type Wise appears first: when it's newly added, put it at the top and push the rest down.
    const typeCard = filteredLayouts.find((l) => l.i === TICKET_TYPE_WISE_ID);
    if (typeCard && !layouts.some((l) => l.i === TICKET_TYPE_WISE_ID)) {
      filteredLayouts = filteredLayouts.map((l) =>
        l.i === TICKET_TYPE_WISE_ID ? { ...l, y: 0 } : { ...l, y: l.y + typeCard.h }
      );
    }

    setLayouts(filteredLayouts);
  }, [selectedAnalytics]);

  // Fetch analytics data based on selections and date range
  const fetchAnalyticsData = async () => {
    // Union of the Build Dashboard selection and whatever's pinned to My Dashboard (deduped by
    // module+endpoint) — so a card pinned from another session still gets its data fetched even
    // when it isn't part of the current Build Dashboard selection.
    // Tiles split from one card share an endpoint — fetch each endpoint once.
    const analyticsToFetch: SelectedAnalytic[] = [];
    const seenModuleEndpoint = new Set<string>();
    selectedAnalytics.forEach((a) => {
      const k = `${a.module}:${a.endpoint}`;
      if (!seenModuleEndpoint.has(k)) {
        seenModuleEndpoint.add(k);
        analyticsToFetch.push(a);
      }
    });
    pinnedAnalytics.forEach((a) => {
      const key = `${a.module}:${a.endpoint}`;
      if (!seenModuleEndpoint.has(key)) {
        seenModuleEndpoint.add(key);
        analyticsToFetch.push(a);
      }
    });

    if (!dateRange?.from || !dateRange?.to || analyticsToFetch.length === 0)
      return;

    try {
      const SKIP_RETRY = "__SKIP_RETRY__";
      const promises: Promise<any>[] = [];
      const updatedData: Partial<DashboardData> = {};
      const updatedErrors: Partial<DashboardErrors> = {};
      const updatedFetchedKeys: Partial<LastFetchedMap> = {};
      const updatedFailedKeys: Partial<LastFailedMap> = {};
      const toLoad: Record<string, Record<string, boolean>> = {};

      // Build a stable key for this date range (YYYY-MM-DD) to use in caching
      const toKey = (d: Date) => {
        const year = d.getFullYear();
        const month = String(d.getMonth() + 1).padStart(2, "0");
        const day = String(d.getDate()).padStart(2, "0");
        return `${year}-${month}-${day}`;
      };
      const dateKey = `${toKey(dateRange.from)}_${toKey(dateRange.to)}&site_${selectedSite}`;

      // Endpoints that honour the Ticket Type Wise dropdown. Their cache key also carries the chosen
      // type so changing it refetches just these cards, not every other module on the dashboard.
      const TYPE_FILTERED_ENDPOINTS = new Set([
        "tickets:ticket_status",
        "tickets:tickets_categorywise",
        "tickets:unit_categorywise",
        "tickets:tickets_unit_categorywise",
        "tickets:tickets_proactive_reactive",
        "tickets:ticket_aging_matrix",
        "tickets:response_tat",
        "tickets:tickets_response_tat",
        "tickets:resolution_tat",
        "tickets:tickets_resolution_tat",
        "helpdesk:aging_closure_feedback",
        "helpdesk:ticket_performance_metrics",
        "helpdesk:customer_experience_feedback",
        "helpdesk:customer_rating_overview",
        "helpdesk:response_tat_performance_quarterly",
        "helpdesk:resolution_tat_performance_quarterly",
        "helpdesk:unit_categorywise_proactive",
      ]);
      const cacheKeyFor = (mod: string, endpoint: string) =>
        TYPE_FILTERED_ENDPOINTS.has(`${mod}:${endpoint}`)
          ? `${dateKey}&type_${ticketTypeFilterValue ?? "all"}`
          : dateKey;

      // Group analytics by module to minimize API calls
      const moduleGroups = analyticsToFetch.reduce((groups, analytic) => {
        if (!groups[analytic.module]) groups[analytic.module] = [];
        groups[analytic.module].push(analytic);
        return groups;
      }, {} as Record<string, SelectedAnalytic[]>);

      // Fetch data for each module
      for (const [module, analytics] of Object.entries(moduleGroups)) {
        switch (module) {
          case "tickets":
            for (const analytic of analytics) {
              const cachedOk =
                (lastFetchedKey as any)?.[module]?.[analytic.endpoint] ===
                cacheKeyFor(module, analytic.endpoint) &&
                (dashboardData as any)?.[module]?.[analytic.endpoint] != null;
              if (cachedOk) {
                // Use cached data to keep Promise order alignment and avoid network hit
                promises.push(
                  Promise.resolve(
                    (dashboardData as any)[module][analytic.endpoint]
                  )
                );
                continue;
              }
              const failedSameRange =
                (lastFailedKey as any)?.[module]?.[analytic.endpoint] ===
                cacheKeyFor(module, analytic.endpoint) &&
                ((dashboardErrors as any)?.[module]?.[analytic.endpoint] ??
                  null) != null;
              if (failedSameRange) {
                // Suppress retry for the same date range; maintain order with a rejected sentinel
                promises.push(Promise.reject(SKIP_RETRY));
                continue;
              }
              // Mark real fetches in toLoad
              toLoad[module] = toLoad[module] || {};
              toLoad[module][analytic.endpoint] = true;
              switch (analytic.endpoint) {
                case "tickets_categorywise":
                  promises.push(
                    ticketAnalyticsAPI.getTicketsCategorywiseData(
                      dateRange.from,
                      dateRange.to,
                      activeSiteIds,
                      ticketTypeFilterValue
                    )
                  );
                  break;
                case "tickets_proactive_reactive":
                  promises.push(
                    ticketAnalyticsAPI.getTicketStatusData(
                      dateRange.from,
                      dateRange.to,
                      activeSiteIds,
                      ticketTypeFilterValue
                    )
                  );
                  break;
                case "ticket_status":
                  promises.push(
                    ticketAnalyticsAPI.getTicketStatusData(
                      dateRange.from,
                      dateRange.to,
                      activeSiteIds,
                      ticketTypeFilterValue
                    )
                  );
                  break;
                case "ticket_aging_matrix":
                  promises.push(
                    ticketAnalyticsAPI.getTicketAgingMatrix(
                      dateRange.from,
                      dateRange.to,
                      activeSiteIds,
                      ticketTypeFilterValue
                    )
                  );
                  break;
                case "unit_categorywise":
                case "tickets_unit_categorywise":
                  promises.push(
                    ticketAnalyticsAPI.getUnitCategorywiseData(
                      dateRange.from,
                      dateRange.to,
                      activeSiteIds,
                      ticketTypeFilterValue
                    )
                  );
                  break;
                case "response_tat":
                case "tickets_response_tat":
                  promises.push(
                    ticketAnalyticsAPI.getResponseTATData(
                      dateRange.from,
                      dateRange.to,
                      activeSiteIds,
                      ticketTypeFilterValue
                    )
                  );
                  break;
                case "resolution_tat":
                case "tickets_resolution_tat":
                  promises.push(
                    ticketAnalyticsAPI.getResolutionTATReportData(
                      dateRange.from,
                      dateRange.to,
                      activeSiteIds,
                      ticketTypeFilterValue
                    )
                  );
                  break;
              }
            }
            break;

          case "tasks":
            for (const analytic of analytics) {
              const cachedOk =
                (lastFetchedKey as any)?.[module]?.[analytic.endpoint] ===
                dateKey &&
                (dashboardData as any)?.[module]?.[analytic.endpoint] != null;
              if (cachedOk) {
                promises.push(
                  Promise.resolve(
                    (dashboardData as any)[module][analytic.endpoint]
                  )
                );
                continue;
              }
              const failedSameRange =
                (lastFailedKey as any)?.[module]?.[analytic.endpoint] ===
                dateKey &&
                ((dashboardErrors as any)?.[module]?.[analytic.endpoint] ??
                  null) != null;
              if (failedSameRange) {
                promises.push(Promise.reject(SKIP_RETRY));
                continue;
              }
              toLoad[module] = toLoad[module] || {};
              toLoad[module][analytic.endpoint] = true;
              switch (analytic.endpoint) {
                case "technical_checklist":
                  promises.push(
                    taskAnalyticsAPI.getTechnicalChecklistData(
                      dateRange.from,
                      dateRange.to,
                      activeSiteIds
                    )
                  );
                  break;
                case "non_technical_checklist":
                  promises.push(
                    taskAnalyticsAPI.getNonTechnicalChecklistData(
                      dateRange.from,
                      dateRange.to,
                      activeSiteIds
                    )
                  );
                  break;
                case "top_ten_checklist":
                  promises.push(
                    taskAnalyticsAPI.getTopTenChecklistData(
                      dateRange.from,
                      dateRange.to,
                      activeSiteIds
                    )
                  );
                  break;
                case "site_wise_checklist":
                  promises.push(
                    taskAnalyticsAPI.getSiteWiseChecklistData(
                      dateRange.from,
                      dateRange.to,
                      activeSiteIds
                    )
                  );
                  break;
              }
            }
            break;

          case "amc":
            for (const analytic of analytics) {
              const cachedOk =
                (lastFetchedKey as any)?.[module]?.[analytic.endpoint] ===
                dateKey &&
                (dashboardData as any)?.[module]?.[analytic.endpoint] != null;
              if (cachedOk) {
                promises.push(
                  Promise.resolve(
                    (dashboardData as any)[module][analytic.endpoint]
                  )
                );
                continue;
              }
              const failedSameRange =
                (lastFailedKey as any)?.[module]?.[analytic.endpoint] ===
                dateKey &&
                ((dashboardErrors as any)?.[module]?.[analytic.endpoint] ??
                  null) != null;
              if (failedSameRange) {
                promises.push(Promise.reject(SKIP_RETRY));
                continue;
              }
              toLoad[module] = toLoad[module] || {};
              toLoad[module][analytic.endpoint] = true;
              switch (analytic.endpoint) {
                case "status_overview":
                  promises.push(
                    amcAnalyticsAPI.getAMCStatusSummary(
                      dateRange.from,
                      dateRange.to,
                      activeSiteIds
                    )
                  );
                  break;
                case "type_distribution":
                  promises.push(
                    amcAnalyticsAPI.getAMCTypeDistribution(
                      dateRange.from,
                      dateRange.to,
                      activeSiteIds
                    )
                  );
                  break;
                case "unit_resource_wise":
                  promises.push(
                    amcAnalyticsAPI.getAMCUnitResourceWise(
                      dateRange.from,
                      dateRange.to,
                      activeSiteIds
                    )
                  );
                  break;
                case "service_stats":
                  promises.push(
                    amcAnalyticsAPI.getAMCServiceStats(
                      dateRange.from,
                      dateRange.to,
                      activeSiteIds
                    )
                  );
                  break;
                case "expiry_analysis":
                  promises.push(
                    amcAnalyticsAPI.getAMCExpiryAnalysis(
                      dateRange.from,
                      dateRange.to,
                      activeSiteIds
                    )
                  );
                  break;
                case "service_tracking":
                  promises.push(
                    amcAnalyticsAPI.getAMCServiceTracking(
                      dateRange.from,
                      dateRange.to,
                      activeSiteIds
                    )
                  );
                  break;
                case "coverage_by_location":
                  promises.push(
                    amcAnalyticsAPI.getAMCCoverageByLocation(
                      dateRange.from,
                      dateRange.to,
                      activeSiteIds
                    )
                  );
                  break;
                case "vendor_performance":
                  promises.push(
                    amcAnalyticsAPI.getAMCVendorPerformance(
                      dateRange.from,
                      dateRange.to,
                      activeSiteIds
                    )
                  );
                  break;
                default:
                  // Fallback to basic status data
                  promises.push(
                    amcAnalyticsAPI.getAMCStatusData(
                      dateRange.from,
                      dateRange.to,
                      activeSiteIds
                    )
                  );
                  break;
              }
            }
            break;

          case "inventory":
            for (const analytic of analytics) {
              const cachedOk =
                (lastFetchedKey as any)?.[module]?.[analytic.endpoint] ===
                dateKey &&
                (dashboardData as any)?.[module]?.[analytic.endpoint] != null;
              if (cachedOk) {
                promises.push(
                  Promise.resolve(
                    (dashboardData as any)[module][analytic.endpoint]
                  )
                );
                continue;
              }
              const failedSameRange =
                (lastFailedKey as any)?.[module]?.[analytic.endpoint] ===
                dateKey &&
                ((dashboardErrors as any)?.[module]?.[analytic.endpoint] ??
                  null) != null;
              if (failedSameRange) {
                promises.push(Promise.reject(SKIP_RETRY));
                continue;
              }
              toLoad[module] = toLoad[module] || {};
              toLoad[module][analytic.endpoint] = true;
              switch (analytic.endpoint) {
                case "items_status":
                  promises.push(
                    inventoryAnalyticsAPI.getItemsStatus(
                      dateRange.from,
                      dateRange.to,
                      activeSiteIds
                    )
                  );
                  break;
                case "category_wise":
                  promises.push(
                    inventoryAnalyticsAPI.getCategoryWise(
                      dateRange.from,
                      dateRange.to,
                      activeSiteIds
                    )
                  );
                  break;
                case "green_consumption":
                  promises.push(
                    inventoryAnalyticsAPI.getGreenConsumption(
                      dateRange.from,
                      dateRange.to,
                      activeSiteIds
                    )
                  );
                  break;
                case "aging_matrix":
                  promises.push(
                    inventoryAnalyticsAPI.getAgingMatrix(
                      dateRange.from,
                      dateRange.to,
                      activeSiteIds
                    )
                  );
                  break;
                case "low_stock":
                  promises.push(
                    inventoryAnalyticsAPI.getLowStockItems(
                      dateRange.from,
                      dateRange.to,
                      activeSiteIds
                    )
                  );
                  break;
                case "high_value":
                  promises.push(
                    inventoryAnalyticsAPI.getHighValueItems(
                      dateRange.from,
                      dateRange.to,
                      activeSiteIds
                    )
                  );
                  break;
              }
            }
            break;

          case "schedule":
            for (const analytic of analytics) {
              const cachedOk =
                (lastFetchedKey as any)?.[module]?.[analytic.endpoint] ===
                dateKey &&
                (dashboardData as any)?.[module]?.[analytic.endpoint] != null;
              if (cachedOk) {
                promises.push(
                  Promise.resolve(
                    (dashboardData as any)[module][analytic.endpoint]
                  )
                );
                continue;
              }
              const failedSameRange =
                (lastFailedKey as any)?.[module]?.[analytic.endpoint] ===
                dateKey &&
                ((dashboardErrors as any)?.[module]?.[analytic.endpoint] ??
                  null) != null;
              if (failedSameRange) {
                promises.push(Promise.reject(SKIP_RETRY));
                continue;
              }
              toLoad[module] = toLoad[module] || {};
              toLoad[module][analytic.endpoint] = true;
              switch (analytic.endpoint) {
                case "schedule_overview":
                  promises.push(
                    scheduleAnalyticsAPI.getScheduleOverview(
                      dateRange.from,
                      dateRange.to,
                      activeSiteIds
                    )
                  );
                  break;
                case "schedule_completion":
                  promises.push(
                    scheduleAnalyticsAPI.getScheduleCompletion(
                      dateRange.from,
                      dateRange.to,
                      activeSiteIds
                    )
                  );
                  break;
                case "resource_utilization":
                  promises.push(
                    scheduleAnalyticsAPI.getResourceUtilization(
                      dateRange.from,
                      dateRange.to,
                      activeSiteIds
                    )
                  );
                  break;
              }
            }
            break;

          case "assets":
            for (const analytic of analytics) {
              const cachedOk =
                (lastFetchedKey as any)?.[module]?.[analytic.endpoint] ===
                dateKey &&
                (dashboardData as any)?.[module]?.[analytic.endpoint] != null;
              if (cachedOk) {
                promises.push(
                  Promise.resolve(
                    (dashboardData as any)[module][analytic.endpoint]
                  )
                );
                continue;
              }
              const failedSameRange =
                (lastFailedKey as any)?.[module]?.[analytic.endpoint] ===
                dateKey &&
                ((dashboardErrors as any)?.[module]?.[analytic.endpoint] ??
                  null) != null;
              if (failedSameRange) {
                promises.push(Promise.reject(SKIP_RETRY));
                continue;
              }
              toLoad[module] = toLoad[module] || {};
              toLoad[module][analytic.endpoint] = true;
              switch (analytic.endpoint) {
                case "asset_status":
                  promises.push(
                    assetAnalyticsAPI.getAssetStatus(
                      dateRange.from,
                      dateRange.to,
                      activeSiteIds
                    )
                  );
                  break;
                case "asset_statistics":
                  promises.push(
                    assetAnalyticsAPI.getAssetStatistics(
                      dateRange.from,
                      dateRange.to,
                      activeSiteIds
                    )
                  );
                  break;
                case "group_wise":
                  promises.push(
                    assetAnalyticsAPI.getGroupWiseAssets(
                      dateRange.from,
                      dateRange.to,
                      activeSiteIds
                    )
                  );
                  break;
                case "category_wise":
                  promises.push(
                    assetAnalyticsAPI.getCategoryWiseAssets(
                      dateRange.from,
                      dateRange.to,
                      activeSiteIds
                    )
                  );
                  break;
                case "asset_distribution":
                  promises.push(
                    assetAnalyticsAPI.getAssetDistribution(
                      dateRange.from,
                      dateRange.to,
                      activeSiteIds
                    )
                  );
                  break;
              }
            }
            break;
          case "meeting_room":
            for (const analytic of analytics) {
              const cachedOk =
                (lastFetchedKey as any)?.[module]?.[analytic.endpoint] ===
                dateKey &&
                (dashboardData as any)?.[module]?.[analytic.endpoint] != null;
              if (cachedOk) {
                promises.push(
                  Promise.resolve(
                    (dashboardData as any)[module][analytic.endpoint]
                  )
                );
                continue;
              }
              const failedSameRange =
                (lastFailedKey as any)?.[module]?.[analytic.endpoint] ===
                dateKey &&
                ((dashboardErrors as any)?.[module]?.[analytic.endpoint] ??
                  null) != null;
              if (failedSameRange) {
                promises.push(Promise.reject(SKIP_RETRY));
                continue;
              }
              toLoad[module] = toLoad[module] || {};
              toLoad[module][analytic.endpoint] = true;
              switch (analytic.endpoint) {
                case "revenue_generation_overview":
                  promises.push(
                    meetingRoomAnalyticsAPI.getMeetingRoomRevenueOverview(
                      dateRange.from,
                      dateRange.to,
                      activeSiteIds
                    )
                  );
                  break;
                case "center_performance_overview":
                  promises.push(
                    meetingRoomAnalyticsAPI.getMeetingRoomCenterPerformance(
                      dateRange.from,
                      dateRange.to,
                      activeSiteIds
                    )
                  );
                  break;
                case "center_wise_meeting_room_utilization":
                  promises.push(
                    meetingRoomAnalyticsAPI.getCenterWiseMeetingRoomUtilization(
                      dateRange.from!,
                      dateRange.to!,
                      activeSiteIds
                    )
                  );
                  break;
                case "response_tat_performance_quarterly":
                  promises.push(
                    meetingRoomAnalyticsAPI.getResponseTATPerformanceQuarterly(activeSiteIds)
                  );
                  break;
                case "resolution_tat_performance_quarterly":
                  promises.push(
                    meetingRoomAnalyticsAPI.getResolutionTATPerformanceQuarterly(activeSiteIds)
                  );
                  break;
              }
            }
            break;
          case "community":
            for (const analytic of analytics) {
              const cachedOk =
                (lastFetchedKey as any)?.[module]?.[analytic.endpoint] ===
                dateKey &&
                (dashboardData as any)?.[module]?.[analytic.endpoint] != null;
              if (cachedOk) {
                promises.push(
                  Promise.resolve(
                    (dashboardData as any)[module][analytic.endpoint]
                  )
                );
                continue;
              }
              const failedSameRange =
                (lastFailedKey as any)?.[module]?.[analytic.endpoint] ===
                dateKey &&
                ((dashboardErrors as any)?.[module]?.[analytic.endpoint] ??
                  null) != null;
              if (failedSameRange) {
                promises.push(Promise.reject(SKIP_RETRY));
                continue;
              }
              toLoad[module] = toLoad[module] || {};
              toLoad[module][analytic.endpoint] = true;
              switch (analytic.endpoint) {
                case "engagement_metrics":
                  promises.push(
                    communityAnalyticsAPI.getCommunityEngagementMetrics(activeSiteIds)
                  );
                  break;
                case "site_wise_adoption_rate":
                  promises.push(
                    communityAnalyticsAPI.getSiteWiseAdoptionRate(
                      dateRange.from!,
                      dateRange.to!,
                      activeSiteIds
                    )
                  );
                  break;
              }
            }
            break;
          case "asset_management":
            for (const analytic of analytics) {
              const cachedOk =
                (lastFetchedKey as any)?.[module]?.[analytic.endpoint] ===
                dateKey &&
                (dashboardData as any)?.[module]?.[analytic.endpoint] != null;
              if (cachedOk) {
                promises.push(
                  Promise.resolve(
                    (dashboardData as any)[module][analytic.endpoint]
                  )
                );
                continue;
              }
              const failedSameRange =
                (lastFailedKey as any)?.[module]?.[analytic.endpoint] ===
                dateKey &&
                ((dashboardErrors as any)?.[module]?.[analytic.endpoint] ??
                  null) != null;
              if (failedSameRange) {
                promises.push(Promise.reject(SKIP_RETRY));
                continue;
              }
              toLoad[module] = toLoad[module] || {};
              toLoad[module][analytic.endpoint] = true;
              switch (analytic.endpoint) {
                case "company_asset_overview":
                case "center_assets_downtime":
                  // both use asset_overview
                  promises.push(
                    assetManagementAnalyticsAPI.getAssetOverview(
                      dateRange.from!,
                      dateRange.to!,
                      activeSiteIds
                    )
                  );
                  break;
                case "highest_maintenance_assets":
                  promises.push(
                    assetManagementAnalyticsAPI.getHighestMaintenanceAssets(
                      dateRange.from!,
                      dateRange.to!,
                      activeSiteIds
                    )
                  );
                  break;
                case "amc_contract_summary":
                case "amc_contract_expiry_90":
                case "amc_contract_expired":
                  promises.push(
                    assetManagementAnalyticsAPI.getAmcContractSummary(
                      dateRange.from!,
                      dateRange.to!,
                      activeSiteIds
                    )
                  );
                  break;
              }
            }
            break;
          case "helpdesk":
            for (const analytic of analytics) {
              const cachedOk =
                (lastFetchedKey as any)?.[module]?.[analytic.endpoint] ===
                cacheKeyFor(module, analytic.endpoint) &&
                (dashboardData as any)?.[module]?.[analytic.endpoint] != null;
              if (cachedOk) {
                promises.push(
                  Promise.resolve(
                    (dashboardData as any)[module][analytic.endpoint]
                  )
                );
                continue;
              }
              const failedSameRange =
                (lastFailedKey as any)?.[module]?.[analytic.endpoint] ===
                cacheKeyFor(module, analytic.endpoint) &&
                ((dashboardErrors as any)?.[module]?.[analytic.endpoint] ??
                  null) != null;
              if (failedSameRange) {
                promises.push(Promise.reject(SKIP_RETRY));
                continue;
              }
              toLoad[module] = toLoad[module] || {};
              toLoad[module][analytic.endpoint] = true;
              switch (analytic.endpoint) {
                case "snapshot":
                  promises.push(
                    helpdeskAnalyticsAPI.getHelpdeskSnapshot(
                      dateRange.from!,
                      dateRange.to!,
                      activeSiteIds
                    )
                  );
                  break;
                case "aging_closure_feedback":
                  promises.push(
                    helpdeskAnalyticsAPI.getAgingClosureFeedbackOverview(
                      dateRange.from!,
                      dateRange.to!,
                      activeSiteIds,
                      ticketTypeFilterValue
                    )
                  );
                  break;
                case "ticket_performance_metrics":
                  promises.push(
                    helpdeskAnalyticsAPI.getTicketPerformanceMetrics(
                      dateRange.from!,
                      dateRange.to!,
                      activeSiteIds,
                      ticketTypeFilterValue
                    )
                  );
                  break;
                case "customer_experience_feedback":
                  promises.push(
                    helpdeskAnalyticsAPI.getCustomerExperienceFeedback(
                      dateRange.from!,
                      dateRange.to!,
                      activeSiteIds,
                      ticketTypeFilterValue
                    )
                  );
                  break;
                case "customer_rating_overview":
                  // Uses the same customer_experience_feedback dataset
                  promises.push(
                    helpdeskAnalyticsAPI.getCustomerExperienceFeedback(
                      dateRange.from!,
                      dateRange.to!,
                      activeSiteIds,
                      ticketTypeFilterValue
                    )
                  );
                  break;
                case "response_tat_performance_quarterly":
                  promises.push(
                    helpdeskAnalyticsAPI.getResponseTATQuarterly(
                      dateRange.from!,
                      dateRange.to!,
                      activeSiteIds,
                      ticketTypeFilterValue
                    )
                  );
                  break;
                case "resolution_tat_performance_quarterly":
                  promises.push(
                    helpdeskAnalyticsAPI.getResolutionTATQuarterly(
                      dateRange.from!,
                      dateRange.to!,
                      activeSiteIds,
                      ticketTypeFilterValue
                    )
                  );
                  break;
                case "chart_ticket_type_wise":
                  promises.push(
                    helpdeskAnalyticsAPI.getTicketTypeWise(
                      dateRange.from!,
                      dateRange.to!,
                      activeSiteIds
                    )
                  );
                  break;
                case "unit_categorywise_proactive":
                  promises.push(
                    ticketAnalyticsAPI.getUnitCategorywiseProactiveData(
                      dateRange.from!,
                      dateRange.to!,
                      activeSiteIds,
                      ticketTypeFilterValue
                    )
                  );
                  break;
                case "common_area_categorywise":
                  promises.push(
                    ticketAnalyticsAPI.getCommonAreaCategorywiseData(
                      dateRange.from!,
                      dateRange.to!,
                      activeSiteIds
                    )
                  );
                  break;
                case "common_area_categorywise_proactive":
                  promises.push(
                    ticketAnalyticsAPI.getCommonAreaCategorywiseProactiveData(
                      dateRange.from!,
                      dateRange.to!,
                      activeSiteIds
                    )
                  );
                  break;
              }
            }
            break;
          case "inventory_management":
            for (const analytic of analytics) {
              const cachedOk =
                (lastFetchedKey as any)?.[module]?.[analytic.endpoint] ===
                dateKey &&
                (dashboardData as any)?.[module]?.[analytic.endpoint] != null;
              if (cachedOk) {
                promises.push(
                  Promise.resolve(
                    (dashboardData as any)[module][analytic.endpoint]
                  )
                );
                continue;
              }
              const failedSameRange =
                (lastFailedKey as any)?.[module]?.[analytic.endpoint] ===
                dateKey &&
                ((dashboardErrors as any)?.[module]?.[analytic.endpoint] ??
                  null) != null;
              if (failedSameRange) {
                promises.push(Promise.reject(SKIP_RETRY));
                continue;
              }
              toLoad[module] = toLoad[module] || {};
              toLoad[module][analytic.endpoint] = true;
              switch (analytic.endpoint) {
                case "inventory_overview_summary":
                case "inventory_overstock_top10":
                  promises.push(
                    inventoryManagementAnalyticsAPI.getInventoryOverstockReport(
                      dateRange.from!,
                      dateRange.to!,
                      activeSiteIds
                    )
                  );
                  break;
                case "top_consumables_center":
                  promises.push(
                    inventoryManagementAnalyticsAPI.getCenterWiseConsumables(
                      dateRange.from!,
                      dateRange.to!,
                      activeSiteIds
                    )
                  );
                  break;
                case "consumable_inventory_value_quarterly":
                  promises.push(
                    inventoryManagementAnalyticsAPI.getConsumableInventoryComparison(
                      dateRange.from!,
                      dateRange.to!,
                      activeSiteIds
                    )
                  );
                  break;
                case "consumption_report_green":
                  promises.push(
                    inventoryAnalyticsAPI.getConsumptionReportGreen(
                      dateRange.from!,
                      dateRange.to!,
                      activeSiteIds
                    )
                  );
                  break;
                case "consumption_report_non_green":
                  promises.push(
                    inventoryAnalyticsAPI.getConsumptionReportNonGreen(
                      dateRange.from!,
                      dateRange.to!,
                      activeSiteIds
                    )
                  );
                  break;
              }
            }
            break;
          case "parking_management":
            for (const analytic of analytics) {
              const cachedOk =
                (lastFetchedKey as any)?.[module]?.[analytic.endpoint] ===
                dateKey &&
                (dashboardData as any)?.[module]?.[analytic.endpoint] != null;
              if (cachedOk) {
                promises.push(
                  Promise.resolve(
                    (dashboardData as any)[module][analytic.endpoint]
                  )
                );
                continue;
              }
              const failedSameRange =
                (lastFailedKey as any)?.[module]?.[analytic.endpoint] ===
                dateKey &&
                ((dashboardErrors as any)?.[module]?.[analytic.endpoint] ??
                  null) != null;
              if (failedSameRange) {
                promises.push(Promise.reject(SKIP_RETRY));
                continue;
              }
              toLoad[module] = toLoad[module] || {};
              toLoad[module][analytic.endpoint] = true;
              switch (analytic.endpoint) {
                case "parking_statistics":
                  promises.push(Promise.resolve(null));
                  break;
                case "parking_allocation_overview":
                  promises.push(
                    parkingManagementAnalyticsAPI.getParkingAllocationOverview(
                      dateRange.from!,
                      dateRange.to!,
                      activeSiteIds
                    )
                  );
                  break;
              }
            }
            break;
          case "amount_management":
            for (const analytic of analytics) {
              toLoad[module] = toLoad[module] || {};
              toLoad[module][analytic.endpoint] = true;
              promises.push(Promise.resolve(null));
            }
            break;
          case "quickgate_management":
            for (const analytic of analytics) {
              toLoad[module] = toLoad[module] || {};
              toLoad[module][analytic.endpoint] = true;
              promises.push(Promise.resolve(null));
            }
            break;
          case "visitor_management":
            for (const analytic of analytics) {
              const cachedOk =
                (lastFetchedKey as any)?.[module]?.[analytic.endpoint] ===
                dateKey &&
                (dashboardData as any)?.[module]?.[analytic.endpoint] != null;
              if (cachedOk) {
                promises.push(
                  Promise.resolve(
                    (dashboardData as any)[module][analytic.endpoint]
                  )
                );
                continue;
              }
              const failedSameRange =
                (lastFailedKey as any)?.[module]?.[analytic.endpoint] ===
                dateKey &&
                ((dashboardErrors as any)?.[module]?.[analytic.endpoint] ??
                  null) != null;
              if (failedSameRange) {
                promises.push(Promise.reject(SKIP_RETRY));
                continue;
              }
              toLoad[module] = toLoad[module] || {};
              toLoad[module][analytic.endpoint] = true;
              switch (analytic.endpoint) {
                case "visitor_trend_analysis":
                  promises.push(
                    visitorManagementAnalyticsAPI.getVisitorTrendAnalysis(
                      dateRange.from!,
                      dateRange.to!,
                      activeSiteIds
                    )
                  );
                  break;
              }
            }
            break;
          case "checklist_management":
            for (const analytic of analytics) {
              const cachedOk =
                (lastFetchedKey as any)?.[module]?.[analytic.endpoint] ===
                dateKey &&
                (dashboardData as any)?.[module]?.[analytic.endpoint] != null;
              if (cachedOk) {
                promises.push(
                  Promise.resolve(
                    (dashboardData as any)[module][analytic.endpoint]
                  )
                );
                continue;
              }
              const failedSameRange =
                (lastFailedKey as any)?.[module]?.[analytic.endpoint] ===
                dateKey &&
                ((dashboardErrors as any)?.[module]?.[analytic.endpoint] ??
                  null) != null;
              if (failedSameRange) {
                promises.push(Promise.reject(SKIP_RETRY));
                continue;
              }
              toLoad[module] = toLoad[module] || {};
              toLoad[module][analytic.endpoint] = true;
              switch (analytic.endpoint) {
                case "cm_progress_quarterly":
                  promises.push(
                    checklistManagementAnalyticsAPI.getChecklistProgressRows(
                      dateRange.from!,
                      dateRange.to!,
                      activeSiteIds
                    )
                  );
                  break;
                case "cm_overdue_centerwise":
                  promises.push(
                    checklistManagementAnalyticsAPI.getTopOverdueChecklistMatrix(
                      dateRange.from!,
                      dateRange.to!,
                      activeSiteIds
                    )
                  );
                  break;
                default:
                  promises.push(Promise.resolve(null));
              }
            }
            break;
          case "surveys":
            for (const analytic of analytics) {
              const cachedOk =
                (lastFetchedKey as any)?.[module]?.[analytic.endpoint] ===
                dateKey &&
                (dashboardData as any)?.[module]?.[analytic.endpoint] != null;
              if (cachedOk) {
                promises.push(
                  Promise.resolve(
                    (dashboardData as any)[module][analytic.endpoint]
                  )
                );
                continue;
              }
              const failedSameRange =
                (lastFailedKey as any)?.[module]?.[analytic.endpoint] ===
                dateKey &&
                ((dashboardErrors as any)?.[module]?.[analytic.endpoint] ??
                  null) != null;
              if (failedSameRange) {
                promises.push(Promise.reject(SKIP_RETRY));
                continue;
              }
              switch (analytic.endpoint) {
                case "survey_summary":
                case "survey_status_distribution":
                case "top_surveys":
                  toLoad[module] = toLoad[module] || {};
                  toLoad[module][analytic.endpoint] = true;
                  promises.push(surveyAnalyticsAPI.getRealSurveyAnalytics(activeSiteIds));
                  break;
                default:
                  promises.push(Promise.resolve(null));
              }
            }
            break;
          case "permit_to_work":
            for (const analytic of analytics) {
              const cachedOk =
                (lastFetchedKey as any)?.[module]?.[analytic.endpoint] ===
                dateKey &&
                (dashboardData as any)?.[module]?.[analytic.endpoint] != null;
              if (cachedOk) {
                promises.push(
                  Promise.resolve(
                    (dashboardData as any)[module][analytic.endpoint]
                  )
                );
                continue;
              }
              const failedSameRange =
                (lastFailedKey as any)?.[module]?.[analytic.endpoint] ===
                dateKey &&
                ((dashboardErrors as any)?.[module]?.[analytic.endpoint] ??
                  null) != null;
              if (failedSameRange) {
                promises.push(Promise.reject(SKIP_RETRY));
                continue;
              }
              toLoad[module] = toLoad[module] || {};
              toLoad[module][analytic.endpoint] = true;
              switch (analytic.endpoint) {
                case "site_wise_permits_report":
                  promises.push(
                    permitToWorkAnalyticsAPI.getSiteWisePermitsReport(
                      dateRange.from,
                      dateRange.to,
                      activeSiteIds
                    )
                  );
                  break;
                case "permits_status_data":
                  promises.push(
                    permitToWorkAnalyticsAPI.getPermitsStatusData(
                      dateRange.from,
                      dateRange.to,
                      activeSiteIds
                    )
                  );
                  break;
                default:
                  promises.push(Promise.resolve(null));
              }
            }
            break;

          case "utility":
            for (const analytic of analytics) {
              const cachedOk =
                (lastFetchedKey as any)?.[module]?.[analytic.endpoint] ===
                dateKey &&
                (dashboardData as any)?.[module]?.[analytic.endpoint] != null;
              if (cachedOk) {
                promises.push(
                  Promise.resolve(
                    (dashboardData as any)[module][analytic.endpoint]
                  )
                );
                continue;
              }
              const failedSameRange =
                (lastFailedKey as any)?.[module]?.[analytic.endpoint] ===
                dateKey &&
                ((dashboardErrors as any)?.[module]?.[analytic.endpoint] ??
                  null) != null;
              if (failedSameRange) {
                promises.push(Promise.reject(SKIP_RETRY));
                continue;
              }
              toLoad[module] = toLoad[module] || {};
              toLoad[module][analytic.endpoint] = true;
              switch (analytic.endpoint) {
                case "energy_kpis":
                  promises.push(
                    utilityAnalyticsAPI.getEnergyKPIs(
                      dateRange.from,
                      dateRange.to,
                      activeSiteIds
                    )
                  );
                  break;
                case "sub_meter_sources":
                  promises.push(
                    utilityAnalyticsAPI.getSubMeterSources(
                      dateRange.from,
                      dateRange.to,
                      activeSiteIds
                    )
                  );
                  break;
                case "site_wise_power":
                  promises.push(
                    utilityAnalyticsAPI.getSiteWisePower(
                      dateRange.from,
                      dateRange.to,
                      activeSiteIds
                    )
                  );
                  break;
                case "water_kpis":
                  promises.push(
                    utilityAnalyticsAPI.getWaterKPIs(
                      dateRange.from,
                      dateRange.to,
                      activeSiteIds
                    )
                  );
                  break;
                case "source_breakdown":
                  promises.push(
                    utilityAnalyticsAPI.getWaterSourceBreakdown(
                      dateRange.from,
                      dateRange.to,
                      activeSiteIds
                    )
                  );
                  break;
                case "site_wise_water":
                  promises.push(
                    utilityAnalyticsAPI.getSiteWiseWater(
                      dateRange.from,
                      dateRange.to,
                      activeSiteIds
                    )
                  );
                  break;
                case "water_time_series":
                  promises.push(
                    utilityAnalyticsAPI.getWaterTimeSeries(
                      dateRange.from,
                      dateRange.to,
                      activeSiteIds
                    )
                  );
                  break;
                case "carbon_emission":
                  // Scope 1 keeps the existing carbon_emission_scopes endpoint; Scope 2 now comes from
                  // card_carbon_emission_scopetwo (falls back to the old scope2 value if that call fails).
                  promises.push(
                    Promise.all([
                      utilityAnalyticsAPI.getCarbonEmissionScopes(
                        dateRange.from,
                        dateRange.to,
                        activeSiteIds
                      ),
                      utilityAnalyticsAPI
                        .getCarbonEmissionScopeTwo(
                          dateRange.from,
                          dateRange.to,
                          activeSiteIds
                        )
                        .catch((err: unknown) => {
                          // No fallback to the old scope2 value: show 0 and log, never wrong data.
                          console.error("[carbon_emission] card_carbon_emission_scopetwo failed", err);
                          return null;
                        }),
                    ]).then(([scopes, scopeTwo]) => {
                      const root = scopes?.data ?? scopes ?? {};
                      const kpi = root?.response ?? root ?? {};
                      // no `data` key on purpose: the card reads data?.data ?? data
                      return {
                        response: {
                          ...kpi,
                          scope2: scopeTwo?.response ?? 0,
                        },
                      };
                    })
                  );
                  break;
                case "energy_intensity":
                  promises.push(
                    utilityAnalyticsAPI.getEnergyIntensity(
                      dateRange.from,
                      dateRange.to,
                      activeSiteIds
                    )
                  );
                  break;
                case "site_wise_ev_consumption":
                  promises.push(
                    utilityAnalyticsAPI.getSiteWiseEvConsumption(
                      dateRange.from,
                      dateRange.to,
                      activeSiteIds
                    )
                  );
                  break;
                case "site_wise_dry_waste_segregation":
                  promises.push(
                    utilityAnalyticsAPI.getSiteWiseDryWasteSegregation(
                      dateRange.from,
                      dateRange.to,
                      activeSiteIds
                    )
                  );
                  break;
                case "card_fuel_consumption":
                  promises.push(
                    utilityAnalyticsAPI.getFuelConsumption(
                      dateRange.from,
                      dateRange.to,
                      activeSiteIds
                    )
                  );
                  break;
                default:
                  promises.push(Promise.resolve(null));
              }
            }
            break;

          case "incident_management":
            for (const analytic of analytics) {
              const cachedOk =
                (lastFetchedKey as any)?.[module]?.[analytic.endpoint] ===
                dateKey &&
                (dashboardData as any)?.[module]?.[analytic.endpoint] != null;
              if (cachedOk) {
                promises.push(
                  Promise.resolve(
                    (dashboardData as any)[module][analytic.endpoint]
                  )
                );
                continue;
              }
              const failedSameRange =
                (lastFailedKey as any)?.[module]?.[analytic.endpoint] ===
                dateKey &&
                ((dashboardErrors as any)?.[module]?.[analytic.endpoint] ??
                  null) != null;
              if (failedSameRange) {
                promises.push(Promise.reject(SKIP_RETRY));
                continue;
              }
              toLoad[module] = toLoad[module] || {};
              toLoad[module][analytic.endpoint] = true;
              switch (analytic.endpoint) {
                case "top_categories":
                  promises.push(
                    incidentAnalyticsAPI.getTopCategories(
                      dateRange.from,
                      dateRange.to,
                      activeSiteIds
                    )
                  );
                  break;
                case "status_summary":
                  promises.push(
                    incidentAnalyticsAPI.getStatusSummary(
                      dateRange.from,
                      dateRange.to,
                      activeSiteIds
                    )
                  );
                  break;
                case "level_wise":
                  promises.push(
                    incidentAnalyticsAPI.getLevelWise(
                      dateRange.from,
                      dateRange.to,
                      activeSiteIds
                    )
                  );
                  break;
                case "rca_data":
                  promises.push(
                    incidentAnalyticsAPI.getRcaData(
                      dateRange.from,
                      dateRange.to,
                      1,
                      activeSiteIds
                    )
                  );
                  break;
                case "safety_metrics":
                  // LTIR / Zero Incident Days come from incident_kpis; merged
                  // under `incident_kpis` so the other tiles are untouched.
                  promises.push(
                    Promise.all([
                      incidentAnalyticsAPI.getSafetyMetrics(
                        dateRange.from,
                        dateRange.to,
                        activeSiteIds
                      ),
                      incidentAnalyticsAPI
                        .getIncidentKpis(dateRange.from, dateRange.to, activeSiteIds)
                        .catch(() => null),
                    ]).then(([safety, kpis]) => ({
                      ...(safety ?? {}),
                      incident_kpis: kpis?.data ?? null,
                    }))
                  );
                  break;
                case "cause_wise_incidents":
                  promises.push(
                    incidentAnalyticsAPI.getCauseWiseIncidents(
                      dateRange.from,
                      dateRange.to,
                      activeSiteIds
                    )
                  );
                  break;
                default:
                  promises.push(Promise.resolve(null));
              }
            }
            break;
          case "escalation_management":
            for (const analytic of analytics) {
              const cachedOk =
                (lastFetchedKey as any)?.[module]?.[analytic.endpoint] ===
                dateKey &&
                (dashboardData as any)?.[module]?.[analytic.endpoint] != null;
              if (cachedOk) {
                promises.push(
                  Promise.resolve(
                    (dashboardData as any)[module][analytic.endpoint]
                  )
                );
                continue;
              }
              const failedSameRange =
                (lastFailedKey as any)?.[module]?.[analytic.endpoint] ===
                dateKey &&
                ((dashboardErrors as any)?.[module]?.[analytic.endpoint] ??
                  null) != null;
              if (failedSameRange) {
                promises.push(Promise.reject(SKIP_RETRY));
                continue;
              }
              toLoad[module] = toLoad[module] || {};
              toLoad[module][analytic.endpoint] = true;
              switch (analytic.endpoint) {
                case "escalation_kpis":
                  promises.push(
                    escalationAnalyticsAPI.getEscalationKpis(
                      dateRange.from,
                      dateRange.to,
                      activeSiteIds
                    )
                  );
                  break;
                case "zone_wise":
                  promises.push(
                    escalationAnalyticsAPI.getZoneWise(
                      dateRange.from,
                      dateRange.to,
                      activeSiteIds
                    )
                  );
                  break;
                case "category_wise":
                  promises.push(
                    escalationAnalyticsAPI.getCategoryWise(
                      dateRange.from,
                      dateRange.to,
                      activeSiteIds
                    )
                  );
                  break;
                case "service_partner_evaluation":
                  promises.push(
                    escalationAnalyticsAPI.getServicePartnerEvaluation(
                      dateRange.from,
                      dateRange.to,
                      activeSiteIds
                    )
                  );
                  break;
                default:
                  promises.push(Promise.resolve(null));
              }
            }
            break;
          case "occupancy_management":
          case "renewable_energy":
            for (const analytic of analytics) {
              toLoad[module] = toLoad[module] || {};
              toLoad[module][analytic.endpoint] = true;
              promises.push(Promise.resolve(null));
            }
            break;
          case "patrolling":
            // Patrolling cards self-fetch via <PatrollingCard /> and bypass
            // dashboardData. Still push one resolved sentinel per analytic so
            // the promise list stays aligned with moduleGroups (the .finally
            // loop below indexes promises per analytic) — otherwise
            // promises[idx] is undefined and throws, surfacing the generic
            // "Failed to fetch dashboard data" toast for a selection that
            // never actually failed.
            for (const analytic of analytics) {
              toLoad[module] = toLoad[module] || {};
              toLoad[module][analytic.endpoint] = true;
              promises.push(Promise.resolve(null));
            }
            break;
        }
      }

      // Determine if there are any real API calls for this run
      const hasRealCalls = Object.values(toLoad).some((mod) =>
        Object.values(mod).some(Boolean)
      );
      setLoading(hasRealCalls);
      if (hasRealCalls) {
        // Flip on per-analytic loading for those endpoints
        setLoadingMap((prev) => {
          const merged: Record<string, Record<string, boolean>> = { ...prev };
          for (const [mod, map] of Object.entries(toLoad)) {
            merged[mod] = { ...(merged[mod] || {}) };
            for (const [ep, flag] of Object.entries(map)) {
              if (flag) merged[mod][ep] = true;
            }
          }
          return merged;
        });
      }

      // Clear each card's loading spinner as soon as ITS OWN promise settles,
      // instead of waiting for all 36+ promises to finish together.
      {
        let _pi = 0;
        for (const [_mod, _anals] of Object.entries(moduleGroups)) {
          for (const _anal of _anals) {
            const _idx = _pi++;
            const _module = _mod;
            const _endpoint = _anal.endpoint;
            (promises[_idx] as Promise<unknown> | undefined)?.finally(() => {
              setLoadingMap((prev) => {
                const merged: Record<string, Record<string, boolean>> = { ...prev };
                merged[_module] = { ...(merged[_module] || {}) };
                merged[_module][_endpoint] = false;
                return merged;
              });
            });
          }
        }
      }

      const results = await Promise.allSettled(promises);

      // Process results and map to dashboard data
      let resultIndex = 0;
      for (const [module, analytics] of Object.entries(moduleGroups)) {
        const moduleData: any = {};
        const moduleErrs: Record<string, string | null> = {};
        const moduleFetched: Record<string, string> = (lastFetchedKey as any)?.[
          module
        ]
          ? { ...(lastFetchedKey as any)[module] }
          : {};
        for (const analytic of analytics) {
          const result = results[resultIndex++];
          if (!result) {
            console.error(`Missing result for ${module}.${analytic.endpoint}`);
            moduleData[analytic.endpoint] = null;
            moduleErrs[analytic.endpoint] = "No result returned from API";
            continue;
          }
          if (result.status === "fulfilled") {
            console.log(
              `Successfully fetched ${module}.${analytic.endpoint}:`,
              result.value
            );
            moduleData[analytic.endpoint] = result.value;
            moduleErrs[analytic.endpoint] = null;
            moduleFetched[analytic.endpoint] = cacheKeyFor(module, analytic.endpoint);
            // on success, clear any previous failed state
            if ((lastFailedKey as any)?.[module]?.[analytic.endpoint]) {
              // defer clearing by not setting failed key for this endpoint
            }
          } else {
            const reason = (result as PromiseRejectedResult).reason;
            if (reason === SKIP_RETRY) {
              // Preserve previous data and error without re-toasting
              moduleData[analytic.endpoint] =
                (dashboardData as any)?.[module]?.[analytic.endpoint] ?? null;
              moduleErrs[analytic.endpoint] =
                (dashboardErrors as any)?.[module]?.[analytic.endpoint] ??
                "Request failed";
              updatedFailedKeys[module as keyof DashboardData] = {
                ...((updatedFailedKeys as any)[module] || {}),
                [analytic.endpoint]: cacheKeyFor(module, analytic.endpoint),
              } as any;
            } else {
              const msg =
                typeof reason === "string"
                  ? reason
                  : reason?.message || reason?.statusText || "Request failed";
              console.error(
                `Failed to fetch ${module}.${analytic.endpoint}:`,
                reason
              );
              toast.error(`Failed to fetch ${analytic.title}`);
              moduleData[analytic.endpoint] = null;
              moduleErrs[analytic.endpoint] = msg;
              updatedFailedKeys[module as keyof DashboardData] = {
                ...((updatedFailedKeys as any)[module] || {}),
                [analytic.endpoint]: cacheKeyFor(module, analytic.endpoint),
              } as any;
            }
          }
        }
        updatedData[module as keyof DashboardData] = moduleData;
        updatedErrors[module as keyof DashboardData] = moduleErrs;
        updatedFetchedKeys[module as keyof DashboardData] = moduleFetched;
      }

      console.log("Updated dashboard data:", updatedData);
      setDashboardData((prev) => ({ ...prev, ...updatedData }));
      setDashboardErrors((prev) => ({ ...prev, ...updatedErrors }));
      setLastFetchedKey((prev) => {
        const merged: any = { ...prev };
        for (const [module, map] of Object.entries(updatedFetchedKeys)) {
          merged[module] = { ...(prev as any)[module], ...map };
        }
        return merged;
      });
      setLastFailedKey((prev) => {
        const merged: any = { ...prev };
        for (const [module, map] of Object.entries(updatedFailedKeys)) {
          merged[module] = { ...(prev as any)[module], ...map };
        }
        return merged;
      });
      if (hasRealCalls) {
        // Clear per-analytic loading states for called endpoints
        setLoadingMap((prev) => {
          const merged: Record<string, Record<string, boolean>> = { ...prev };
          for (const [mod, map] of Object.entries(toLoad)) {
            merged[mod] = { ...(merged[mod] || {}) };
            for (const ep of Object.keys(map)) {
              merged[mod][ep] = false;
            }
          }
          return merged;
        });
      }
      toast.success("Dashboard data updated successfully");
    } catch (error) {
      console.error("Error fetching dashboard data:", error);
      toast.error("Failed to fetch dashboard data");
    } finally {
      setLoading(false);
    }
  };

  // Fetch data when selections, pinned My Dashboard cards, or date range changes
  useEffect(() => {
    if (
      (selectedAnalytics.length > 0 || pinnedAnalytics.length > 0) &&
      dateRange?.from &&
      dateRange?.to
    ) {
      fetchAnalyticsData();
    }
  }, [selectedAnalytics, pinnedAnalytics, dateRange, selectedSite, ticketTypeFilterValue]);

  const handleAnalyticsSelectionChange = (selection: SelectedAnalytic[]) => {
    // On the executive dashboard, "Ticket Type Wise Distribution" tracks the Helpdesk selection:
    // present while any Helpdesk chart is selected, removed when none are.
    const analytics = isExecutiveDashboard ? syncTicketTypeWiseCard(selection) : selection;
    // Once the card (and its dropdown) is gone, drop the chosen type so it doesn't come back stale.
    if (!analytics.some((a) => a.endpoint === TICKET_TYPE_WISE_ANALYTIC.endpoint)) {
      setTicketTypeFilter("all");
    }
    setSelectedAnalytics(expandAssetStats(analytics));
    // Pre-mark every selected analytic as loading so newly added cards show
    // a spinner immediately rather than flashing empty content.
    setLoadingMap((prev) => {
      const merged: Record<string, Record<string, boolean>> = { ...prev };
      analytics.forEach((a) => {
        merged[a.module] = { ...(merged[a.module] || {}), [a.endpoint]: true };
      });
      return merged;
    });
    // Persist selected analytics to localStorage with dashboard-specific key
    localStorage.setItem(`${storagePrefix}DashboardSelectedAnalytics`, JSON.stringify(analytics));
  };

  const handleDateRangeChange = (range: DateRange | undefined) => {
    setDateRange(isExecutiveDashboard ? pinRange(range) : range);
  };

  const handleSiteChange = (value: string) => {
    setSelectedSite(value);
    const siteIds =
      value === "all" ? allowedSites.map((s) => s.id).join(",") : value;
    localStorage.setItem("selecteSiteIdsDashboard", siteIds);
  };

  const handleDragEnd = (event: any) => {
    const { active, over } = event;

    if (active.id !== over.id) {
      setChartOrder((items) => {
        const oldIndex = items.indexOf(active.id);
        const newIndex = items.indexOf(over.id);
        return arrayMove(items, oldIndex, newIndex);
      });
    }
  };

  // Handle grid layout changes — only updates React state, never touches localStorage.
  // localStorage is saved in onDragStop / onResizeStop so we never overwrite on initial render.
  const handleLayoutChange = (newLayout: GridLayout.Layout[]) => {
    setLayouts(newLayout);
  };

  // Persist layout to localStorage — called only by onDragStop and onResizeStop
  const persistLayout = (layout: GridLayout.Layout[]) => {
    console.log(`💾 Persisting ${storagePrefix} dashboard layout after user action:`, layout);
    localStorage.setItem(`${storagePrefix}DashboardGridLayout`, JSON.stringify(layout));
    localStorage.setItem(`${storagePrefix}DashboardSelectedAnalytics`, JSON.stringify(selectedAnalytics));
  };

  // Calculate summary stats
  const getSummaryStats = () => {
    let totalTickets = 0;
    let completedTasks = 0;
    let activeAMCs = 0;
    let lowStockItems = 0;

    // Calculate total tickets from ticket status data
    if (dashboardData.tickets?.ticket_status?.overall) {
      const overall = dashboardData.tickets.ticket_status.overall;
      totalTickets =
        (overall.total_open || 0) +
        (overall.total_closed || 0) +
        (overall.total_wip || 0);
    }

    // Calculate completed tasks from technical checklist
    if (dashboardData.tasks?.technical_checklist?.response) {
      const response = dashboardData.tasks.technical_checklist.response;
      const responseData = response as Record<string, any>;
      completedTasks = Object.values(responseData).reduce(
        (sum: number, item: any) => sum + Number(item?.closed || 0),
        0
      );
    }

    // Get active AMCs
    if (dashboardData.amc?.active_amc) {
      activeAMCs = dashboardData.amc.active_amc;
    }

    // Get low stock items count
    if (dashboardData.inventory?.low_stock?.items) {
      lowStockItems = dashboardData.inventory.low_stock.items.length;
    } else if (dashboardData.inventory?.items_status) {
      // Fallback to items status data
      lowStockItems =
        dashboardData.inventory.items_status.count_of_critical_items || 0;
    }

    // Add asset stats if available
    let totalAssets = 0;
    if (dashboardData.assets?.asset_statistics) {
      totalAssets = dashboardData.assets.asset_statistics.total_assets || 0;
    } else if (dashboardData.assets?.overall_analytics) {
      totalAssets =
        dashboardData.assets.overall_analytics.summary?.total_assets || 0;
    }

    return {
      totalTickets,
      completedTasks,
      activeAMCs,
      lowStockItems,
      totalAssets,
    };
  };

  const summaryStats = getSummaryStats();
  const assetDateRange =
    dateRange?.from && dateRange?.to
      ? { startDate: dateRange.from, endDate: dateRange.to }
      : null;

  const renderAnalyticsCard = (analytic: SelectedAnalytic) => {
    const errorFor = (a: SelectedAnalytic): string | null => {
      const modErrs = (dashboardErrors as any)?.[a.module] as
        | Record<string, string | null>
        | undefined;
      return modErrs ? modErrs[a.endpoint] ?? null : null;
    };

    // Patrolling cards fetch their own data (see PatrollingCard), bypassing dashboardData.
    if (analytic.module === "patrolling") {
      return (
        <SortableChartItem key={analytic.id} id={analytic.id}>
          <PatrollingCard
            endpoint={analytic.endpoint}
            title={analytic.title}
            siteIds={activeSiteIds ? activeSiteIds.split(",").map((s) => s.trim()).filter(Boolean) : []}
            fromDate={dateRange?.from ? formatDate(dateRange.from, "yyyy-MM-dd") : undefined}
            toDate={dateRange?.to ? formatDate(dateRange.to, "yyyy-MM-dd") : undefined}
          />
        </SortableChartItem>
      );
    }

    const errorMessage = errorFor(analytic);
    if (errorMessage) {
      return (
        <AnalyticsCard title={analytic.title} subtitle="Failed to load this analytic">
          <div className="an-empty flex-col gap-2 text-center">
            <AlertCircle className="h-5 w-5" />
            <span>{errorMessage}</span>
          </div>
        </AnalyticsCard>
      );
    }

    const rawData = dashboardData[analytic.module]?.[analytic.endpoint];

    // No payload returned for this analytic (and it's not a self-fetching card):
    // render a standard empty state instead of the card's blank/empty UI.
    const isLoadingAnalytic =
      analytic.module !== "patrolling" &&
      !!loadingMap?.[analytic.module]?.[analytic.endpoint];
    if (
      rawData == null &&
      !isLoadingAnalytic &&
      !analytic.metric && // stat tiles keep their design and show 0 when there is no data
      !SELF_FETCH_ENDPOINTS.has(analytic.endpoint)
    ) {
      return (
        <AnalyticsCard title={analytic.title} className="h-full">
          <div className="an-empty flex-1">No data available for the selected period</div>
        </AnalyticsCard>
      );
    }

    // Transform ticket data to match TicketAnalyticsCard expectations
    const transformTicketData = (data: any, endpoint: string) => {
      if (!data) return null;

      console.log("Raw ticket data for", endpoint, ":", data);

      switch (endpoint) {
        case "tickets_categorywise":
          // Transform API response to expected format
          if (Array.isArray(data)) {
            return data.map((item) => ({
              category: item.category,
              proactive: item.proactive || { Open: 0, Closed: 0 },
              reactive: item.reactive || { Open: 0, Closed: 0 },
              proactive_count:
                (item.proactive?.Open || 0) + (item.proactive?.Closed || 0),
              reactive_count:
                (item.reactive?.Open || 0) + (item.reactive?.Closed || 0),
            }));
          }
          return data;

        case "tickets_proactive_reactive":
          // Return data as-is for proactive/reactive breakdown
          if (data?.proactive_reactive) {
            return {
              proactiveOpen: data.proactive_reactive.proactive.open || 0,
              proactiveClosed: data.proactive_reactive.proactive.closed || 0,
              reactiveOpen: data.proactive_reactive.reactive.open || 0,
              reactiveClosed: data.proactive_reactive.reactive.closed || 0,
              proactiveWIP: data.proactive_reactive.proactive.wip || 0,
              proactiveInfo: data.proactive_reactive.proactive.info,
            };
          }
          return data;
        case "unit_categorywise":
        case "tickets_unit_categorywise":
          // Return unit category-wise data as-is
          return data;

        case "response_tat":
        case "tickets_response_tat":
          // Return Response TAT data as-is
          return data;

        case "resolution_tat":
        case "tickets_resolution_tat":
          // Return Resolution TAT data as-is
          return data;

        case "ticket_status":
          // Transform status data to expected format
          if (data?.overall) {
            return {
              open: data.overall.total_open || 0,
              closed: data.overall.total_closed || 0,
              wip: data.overall.total_wip || 0,
              info: data.overall.info,
              detailedSummary: data.detailed_summary || null,
            };
          }
          return data;

        case "ticket_aging_matrix":
          // Transform aging matrix data
          if (data?.response?.matrix) {
            const flatMatrix: { [key: string]: number } = {};
            Object.entries(data.response.matrix).forEach(
              ([priority, ranges]: [string, any]) => {
                Object.entries(ranges).forEach(
                  ([range, count]: [string, any]) => {
                    const key = `${priority}_${range}`;
                    flatMatrix[key] = count || 0;
                  }
                );
              }
            );
            return flatMatrix;
          }
          return data;

        default:
          return data;
      }
    };

    const data =
      analytic.module === "tickets"
        ? transformTicketData(rawData, analytic.endpoint)
        : rawData;

    switch (analytic.module) {
      case "tickets":
        // Handle individual ticket analytics components based on endpoint
        switch (analytic.endpoint) {
          case "ticket_status": {
            // Ticket Status Overview
            const statusData =
              data &&
                typeof data === "object" &&
                "open" in data &&
                "closed" in data
                ? data
                : { open: 0, closed: 0, wip: 0 };

            return (
              <TicketStatusOverviewCard
                openTickets={statusData.open || 0}
                closedTickets={statusData.closed || 0}
                detailedSummary={statusData.detailedSummary || null}
              />
            );
          }

          case "tickets_proactive_reactive": {
            // Proactive/Reactive tickets breakdown
            // The data has already been transformed by transformTicketData
            // It now has the flat structure: proactiveOpen, proactiveClosed, reactiveOpen, reactiveClosed
            console.log(
              "🔍 tickets_proactive_reactive - Transformed data:",
              data
            );

            const proactiveReactiveData =
              data && typeof data === "object" && "proactiveOpen" in data
                ? data
                : {
                  proactiveOpen: 0,
                  proactiveClosed: 0,
                  reactiveOpen: 0,
                  reactiveClosed: 0,
                };

            console.log("🔍 tickets_proactive_reactive - Final values:", {
              proactiveOpen: proactiveReactiveData.proactiveOpen,
              proactiveClosed: proactiveReactiveData.proactiveClosed,
              reactiveOpen: proactiveReactiveData.reactiveOpen,
              reactiveClosed: proactiveReactiveData.reactiveClosed,
            });

            return (
              <ProactiveReactiveCard
                proactiveOpenTickets={
                  proactiveReactiveData.proactiveOpen || 0
                }
                proactiveClosedTickets={
                  proactiveReactiveData.proactiveClosed || 0
                }
                reactiveOpenTickets={proactiveReactiveData.reactiveOpen || 0}
                reactiveClosedTickets={
                  proactiveReactiveData.reactiveClosed || 0
                }
              />
            );
          }

          case "tickets_categorywise": {
            // Category-wise Proactive/Reactive
            const categoryData = Array.isArray(data) ? data : [];

            return (
              <CategoryWiseProactiveReactiveCard
                data={categoryData}
                dateRange={{
                  startDate: dateRange?.from || new Date(),
                  endDate: dateRange?.to || new Date(),
                }}
              />
            );
          }

          case "tickets_unit_categorywise":
          case "unit_categorywise": {
            // Unit Category-wise tickets
            const unitCategoryData =
              data && typeof data === "object" ? data : null;

            return (
              <UnitCategoryWiseCard
                data={unitCategoryData}
                dateRange={{
                  startDate: dateRange?.from || new Date(),
                  endDate: dateRange?.to || new Date(),
                }}
              />
            );
          }

          case "ticket_aging_matrix": {
            // Ticket Aging Matrix - use rawData, not transformed data
            const agingRawData =
              rawData && typeof rawData === "object" ? rawData : null;

            // Transform API response to expected format - same as TicketDashboard
            const agingMatrixData = agingRawData?.response?.matrix
              ? Object.entries(agingRawData.response.matrix).map(
                ([priority, data]: [string, any]) => ({
                  priority,
                  T1: data.T1 || 0,
                  T2: data.T2 || 0,
                  T3: data.T3 || 0,
                  T4: data.T4 || 0,
                  T5: data.T5 || 0,
                })
              )
              : [
                {
                  priority: "High",
                  T1: 0,
                  T2: 0,
                  T3: 0,
                  T4: 0,
                  T5: 0,
                },
                {
                  priority: "Medium",
                  T1: 0,
                  T2: 0,
                  T3: 0,
                  T4: 0,
                  T5: 0,
                },
                {
                  priority: "Low",
                  T1: 0,
                  T2: 0,
                  T3: 0,
                  T4: 0,
                  T5: 0,
                },
              ];

            return (
              <TicketAgingMatrixCard
                data={
                  agingRawData || {
                    success: 1,
                    message: "Success",
                    response: { matrix: {} },
                    average_days: 0,
                    info: "Aging matrix data",
                  }
                }
                agingMatrixData={agingMatrixData}
                dateRange={{
                  startDate: dateRange?.from || new Date(),
                  endDate: dateRange?.to || new Date(),
                }}
              />
            );
          }

          case "tickets_response_tat":
          case "response_tat":
            // Response TAT
            return (
              <ResponseTATCard
                data={data}
                dateRange={{
                  startDate: dateRange?.from || new Date(),
                  endDate: dateRange?.to || new Date(),
                }}
              />
            );

          case "tickets_resolution_tat":
          case "resolution_tat":
            // Resolution TAT
            return (
              <ResolutionTATCard
                data={data}
                dateRange={{
                  startDate: dateRange?.from || new Date(),
                  endDate: dateRange?.to || new Date(),
                }}
              />
            );

          default:
            // Fallback to simplified TicketAnalyticsCard for other endpoints
            return (
              <TicketAnalyticsCard
                title={analytic.title}
                data={data}
                type={analytic.endpoint as any}
              />
            );
        }
      case "tasks": {
        // Map endpoint names to TaskAnalyticsCard type values
        const getTaskAnalyticsType = (endpoint: string) => {
          switch (endpoint) {
            case "technical_checklist": {
              return "technical";
            }
            case "non_technical_checklist": {
              return "nonTechnical";
            }
            case "top_ten_checklist": {
              return "topTen";
            }
            case "site_wise_checklist": {
              return "siteWise";
            }
            default: {
              return "technical";
            }
          }
        };

        return (
          <TaskAnalyticsCard
            title={analytic.title}
            data={data}
            type={getTaskAnalyticsType(analytic.endpoint)}
            dateRange={
              dateRange
                ? {
                  startDate: dateRange.from!,
                  endDate: dateRange.to!,
                }
                : undefined
            }
          />
        );
      }
      case "amc":
        // Handle individual AMC analytics components
        switch (analytic.endpoint) {
          case "status_overview":
            return (
              <SortableChartItem key={analytic.id} id={analytic.id}>
                <AMCStatusCard
                  data={data}
                  onDownload={async () => {
                    if (dateRange?.from && dateRange?.to) {
                      await amcAnalyticsDownloadAPI.downloadAMCStatusData(
                        dateRange.from,
                        dateRange.to,
                        activeSiteIds
                      );
                    }
                  }}
                />
              </SortableChartItem>
            );
          case "type_distribution":
            return (
              <SortableChartItem key={analytic.id} id={analytic.id}>
                <AMCTypeDistributionCard
                  data={data}
                  onDownload={async () => {
                    if (dateRange?.from && dateRange?.to) {
                      await amcAnalyticsDownloadAPI.downloadAMCTypeDistribution(
                        dateRange.from,
                        dateRange.to,
                        activeSiteIds
                      );
                    }
                  }}
                />
              </SortableChartItem>
            );
          case "unit_resource_wise":
            return (
              <SortableChartItem key={analytic.id} id={analytic.id}>
                <AMCUnitResourceCard
                  data={data}
                  onDownload={async () => {
                    if (dateRange?.from && dateRange?.to) {
                      await amcAnalyticsDownloadAPI.downloadAMCUnitResourceWise(
                        dateRange.from,
                        dateRange.to,
                        activeSiteIds
                      );
                    }
                  }}
                />
              </SortableChartItem>
            );
          case "service_stats":
            return (
              <SortableChartItem key={analytic.id} id={analytic.id}>
                <AMCServiceStatsCard
                  data={data}
                  onDownload={async () => {
                    if (dateRange?.from && dateRange?.to) {
                      await amcAnalyticsDownloadAPI.downloadAMCServiceStats(
                        dateRange.from,
                        dateRange.to,
                        activeSiteIds
                      );
                    }
                  }}
                />
              </SortableChartItem>
            );
          case "expiry_analysis":
            return (
              <SortableChartItem key={analytic.id} id={analytic.id}>
                <AMCExpiryAnalysisCard
                  data={data}
                  onDownload={async () => {
                    if (dateRange?.from && dateRange?.to) {
                      await amcAnalyticsDownloadAPI.downloadAMCExpiryAnalysis(
                        dateRange.from,
                        dateRange.to,
                        activeSiteIds
                      );
                    }
                  }}
                />
              </SortableChartItem>
            );
          case "service_tracking":
            return (
              <SortableChartItem key={analytic.id} id={analytic.id}>
                <AMCServiceTrackingCard
                  data={data}
                  onDownload={async () => {
                    if (dateRange?.from && dateRange?.to) {
                      await amcAnalyticsDownloadAPI.downloadAMCServiceTracking(
                        dateRange.from,
                        dateRange.to,
                        activeSiteIds
                      );
                    }
                  }}
                />
              </SortableChartItem>
            );
          case "coverage_by_location":
            return (
              <SortableChartItem key={analytic.id} id={analytic.id}>
                <AMCCoverageByLocationCard
                  data={data}
                  onDownload={async () => {
                    if (dateRange?.from && dateRange?.to) {
                      await amcAnalyticsDownloadAPI.downloadAMCCoverageByLocation(
                        dateRange.from,
                        dateRange.to,
                        activeSiteIds
                      );
                    }
                  }}
                />
              </SortableChartItem>
            );
          case "vendor_performance":
            return (
              <SortableChartItem key={analytic.id} id={analytic.id}>
                <AMCVendorPerformanceCard
                  data={data}
                  onDownload={async () => {
                    if (dateRange?.from && dateRange?.to) {
                      await amcAnalyticsDownloadAPI.downloadAMCVendorPerformance(
                        dateRange.from,
                        dateRange.to,
                        activeSiteIds
                      );
                    }
                  }}
                />
              </SortableChartItem>
            );
          default:
            // Fallback to old AMCAnalyticsCard for backward compatibility
            return (
              <SortableChartItem key={analytic.id} id={analytic.id}>
                <AMCAnalyticsCard
                  title={analytic.title}
                  data={data}
                  type="statusOverview"
                />
              </SortableChartItem>
            );
        }
      case "inventory": {
        // Map endpoint names to InventoryAnalyticsCard type values
        const getInventoryAnalyticsType = (endpoint: string) => {
          switch (endpoint) {
            case "items_status":
              return "itemsStatus";
            case "category_wise":
              return "categoryWise";
            case "green_consumption":
              return "greenConsumption";
            case "aging_matrix":
              return "consumptionReportGreen";
            case "low_stock":
              return "currentMinimumStockNonGreen";
            case "high_value":
              return "currentMinimumStockGreen";
            default:
              return "itemsStatus";
          }
        };

        return (
          <InventoryAnalyticsCard
            title={analytic.title}
            data={data}
            type={getInventoryAnalyticsType(analytic.endpoint)}
            dateRange={
              dateRange
                ? {
                  startDate: dateRange.from!,
                  endDate: dateRange.to!,
                }
                : undefined
            }
          />
        );
      }
      case "schedule":
        return (
          <ScheduleAnalyticsCard
            title={analytic.title}
            data={data}
            type={analytic.endpoint as any}
          />
        );
      case "assets": {
        const downloadGuard = (
          fn: (from: Date, to: Date) => Promise<void>
        ): (() => Promise<void>) | undefined => {
          if (!assetDateRange) return undefined;
          return () => fn(assetDateRange.startDate, assetDateRange.endDate);
        };

        switch (analytic.endpoint) {
          case "asset_status": {
            if (!assetDateRange) return null;
            const { data: chartData, info } = buildAssetStatusChartData(rawData);
            return (
              <AssetAnalyticsCard
                title={analytic.title}
                data={chartData}
                type="statusDistribution"
                dateRange={assetDateRange}
                info={info}
                onDownload={downloadGuard(
                  assetAnalyticsDownloadAPI.downloadAssetsInUseData
                )}
              />
            );
          }
          case "asset_statistics": {
            const metricDownloads = assetDateRange
              ? {
                total_assets: downloadGuard(
                  assetAnalyticsDownloadAPI.downloadCardTotalAssets
                ),
                assets_in_use: downloadGuard(
                  assetAnalyticsDownloadAPI.downloadCardAssetsInUse
                ),
                assets_in_breakdown: downloadGuard(
                  assetAnalyticsDownloadAPI.downloadCardAssetsInBreakdown
                ),
                critical_assets_breakdown: downloadGuard(
                  assetAnalyticsDownloadAPI.downloadCardCriticalAssetsInBreakdown
                ),
                ppm_assets: downloadGuard(
                  assetAnalyticsDownloadAPI.downloadCardPPMConductAssets
                ),
                amc_assets: downloadGuard(
                  assetAnalyticsDownloadAPI.downloadCardAMCAssets
                ),
              }
              : undefined;

            const onDownloadAll =
              metricDownloads && Object.values(metricDownloads).some(Boolean)
                ? async () => {
                  for (const handler of Object.values(metricDownloads)) {
                    if (handler) {
                      await handler();
                    }
                  }
                }
                : undefined;

            return (
              <AssetStatisticsCard
                data={data}
                onDownload={onDownloadAll}
                metricDownloads={metricDownloads}
                metric={analytic.metric as any}
              />
            );
          }
          case "group_wise": {
            if (!assetDateRange) return null;
            const { data: chartData, info } = buildAssetGroupChartData(rawData);
            return (
              <AssetAnalyticsCard
                title={analytic.title}
                data={chartData}
                type="groupWise"
                dateRange={assetDateRange}
                info={info}
                onDownload={downloadGuard(
                  assetAnalyticsDownloadAPI.downloadGroupWiseAssetsData
                )}
              />
            );
          }
          case "category_wise": {
            if (!assetDateRange) return null;
            const { data: chartData, info } = buildAssetCategoryChartData(rawData);
            return (
              <AssetAnalyticsCard
                title={analytic.title}
                data={chartData}
                type="categoryWise"
                dateRange={assetDateRange}
                info={info}
                onDownload={downloadGuard(
                  assetAnalyticsDownloadAPI.downloadCategoryWiseAssetsData
                )}
              />
            );
          }
          case "asset_distribution": {
            if (!assetDateRange) return null;
            const { data: chartData, info } =
              buildAssetDistributionChartData(rawData);
            return (
              <AssetAnalyticsCard
                title={analytic.title}
                data={chartData}
                type="assetDistributions"
                dateRange={assetDateRange}
                info={info}
                onDownload={downloadGuard(
                  assetAnalyticsDownloadAPI.downloadAssetDistributionsData
                )}
              />
            );
          }
          default:
            return null;
        }
      }
      case "meeting_room":
        switch (analytic.endpoint) {
          case "revenue_generation_overview": {
            const totalRevenue =
              rawData?.total_revenue ??
              rawData?.TotalRevenue ??
              rawData ??
              null;
            return (
              <SortableChartItem key={analytic.id} id={analytic.id}>
                <RevenueGenerationOverviewCard totalRevenue={totalRevenue} />
              </SortableChartItem>
            );
          }
          case "center_performance_overview": {
            const rows = Array.isArray(rawData) ? rawData : [];
            return (
              <SortableChartItem key={analytic.id} id={analytic.id}>
                <CenterPerformanceOverviewCard rows={rows} />
              </SortableChartItem>
            );
          }
          case "center_wise_meeting_room_utilization": {
            return (
              <SortableChartItem key={analytic.id} id={analytic.id}>
                <MeetingRoomUtilizationCard data={rawData} />
              </SortableChartItem>
            );
          }
          case "response_tat_performance_quarterly": {
            const rows = Array.isArray(rawData) ? rawData : [];
            return (
              <SortableChartItem key={analytic.id} id={analytic.id}>
                <ResponseTATQuarterlyCard
                  data={rows}
                  dateRange={
                    dateRange
                      ? { startDate: dateRange.from!, endDate: dateRange.to! }
                      : undefined
                  }
                />
              </SortableChartItem>
            );
          }
          case "resolution_tat_performance_quarterly": {
            const rows = Array.isArray(rawData) ? rawData : [];
            return (
              <SortableChartItem key={analytic.id} id={analytic.id}>
                <ResolutionTATQuarterlyCard
                  data={rows}
                  dateRange={
                    dateRange
                      ? { startDate: dateRange.from!, endDate: dateRange.to! }
                      : undefined
                  }
                />
              </SortableChartItem>
            );
          }
          default:
            return null;
        }
      case "community":
        switch (analytic.endpoint) {
          case "engagement_metrics":
            return (
              <SortableChartItem key={analytic.id} id={analytic.id}>
                <CommunityEngagementMetricsCard data={rawData} />
              </SortableChartItem>
            );
          case "site_wise_adoption_rate":
            return (
              <SortableChartItem key={analytic.id} id={analytic.id}>
                <SiteWiseAdoptionRateCard data={rawData} />
              </SortableChartItem>
            );
          default:
            return null;
        }
      case "asset_management":
        switch (analytic.endpoint) {
          case "company_asset_overview": {
            return (
              <SortableChartItem key={analytic.id} id={analytic.id}>
                <CompanyAssetOverviewCard data={rawData} />
              </SortableChartItem>
            );
          }
          case "center_assets_downtime": {
            return (
              <SortableChartItem key={analytic.id} id={analytic.id}>
                <CenterAssetsDowntimeMetricsCard
                  data={rawData}
                  onDownload={async () => {
                    if (!dateRange?.from || !dateRange?.to) {
                      toast.error('Please select a date range');
                      return;
                    }
                    try {
                      toast.info('Preparing download...');
                      await assetManagementAnalyticsAPI.downloadAssetOverview(dateRange.from, dateRange.to, activeSiteIds);
                      toast.success('Download completed successfully');
                    } catch (error) {
                      console.error('Download failed:', error);
                      toast.error('Failed to download data');
                    }
                  }}
                />
              </SortableChartItem>
            );
          }
          case "highest_maintenance_assets": {
            return (
              <SortableChartItem key={analytic.id} id={analytic.id}>
                <HighestMaintenanceAssetsCard
                  data={rawData}
                  onDownload={async () => {
                    if (!dateRange?.from || !dateRange?.to) {
                      toast.error('Please select a date range');
                      return;
                    }
                    try {
                      toast.info('Preparing download...');
                      await assetManagementAnalyticsAPI.downloadAssetOverview(dateRange.from, dateRange.to, activeSiteIds);
                      toast.success('Download completed successfully');
                    } catch (error) {
                      console.error('Download failed:', error);
                      toast.error('Failed to download data');
                    }
                  }}
                />
              </SortableChartItem>
            );
          }
          case "amc_contract_summary": {
            return (
              <SortableChartItem key={analytic.id} id={analytic.id}>
                <AmcContractSummaryCard
                  data={rawData}
                  onDownload={async () => {
                    if (!dateRange?.from || !dateRange?.to) {
                      toast.error('Please select a date range');
                      return;
                    }
                    try {
                      toast.info('Preparing download...');
                      await assetManagementAnalyticsAPI.downloadAmcOverview(dateRange.from, dateRange.to, activeSiteIds);
                      toast.success('Download completed successfully');
                    } catch (error) {
                      console.error('Download failed:', error);
                      toast.error('Failed to download data');
                    }
                  }}
                />
              </SortableChartItem>
            );
          }
          case "amc_contract_expiry_90": {
            return (
              <SortableChartItem key={analytic.id} id={analytic.id}>
                <AmcExpiringContractsCard
                  data={rawData}
                  onDownload={async () => {
                    if (!dateRange?.from || !dateRange?.to) {
                      toast.error('Please select a date range');
                      return;
                    }
                    try {
                      toast.info('Preparing download...');
                      await assetManagementAnalyticsAPI.downloadAmcOverview(dateRange.from, dateRange.to, activeSiteIds);
                      toast.success('Download completed successfully');
                    } catch (error) {
                      console.error('Download failed:', error);
                      toast.error('Failed to download data');
                    }
                  }}
                />
              </SortableChartItem>
            );
          }
          case "amc_contract_expired": {
            return (
              <SortableChartItem key={analytic.id} id={analytic.id}>
                <AmcExpiredContractsCard data={rawData} />
              </SortableChartItem>
            );
          }
          default:
            return null;
        }
      case "inventory_management":
        switch (analytic.endpoint) {
          case "inventory_overview_summary": {
            return (
              <SortableChartItem key={analytic.id} id={analytic.id}>
                <InventoryOverviewSummaryCard data={rawData} />
              </SortableChartItem>
            );
          }
          case "inventory_overstock_top10": {
            return (
              <SortableChartItem key={analytic.id} id={analytic.id}>
                <OverstockTop10ItemsCard
                  data={rawData}
                  onDownload={async () => {
                    if (!dateRange?.from || !dateRange?.to) {
                      toast.error('Please select a date range');
                      return;
                    }
                    try {
                      toast.info('Preparing download...');
                      await inventoryManagementAnalyticsAPI.downloadInventoryOverstockReport(dateRange.from, dateRange.to, activeSiteIds);
                      toast.success('Download completed successfully');
                    } catch (error) {
                      console.error('Download failed:', error);
                      toast.error('Failed to download data');
                    }
                  }}
                />
              </SortableChartItem>
            );
          }
          case "top_consumables_center":
            return (
              <SortableChartItem key={analytic.id} id={analytic.id}>
                <TopConsumablesCenterOverviewCard
                  data={rawData}
                  onDownload={async () => {
                    if (!dateRange?.from || !dateRange?.to) {
                      toast.error('Please select a date range');
                      return;
                    }
                    try {
                      toast.info('Preparing download...');
                      await inventoryManagementAnalyticsAPI.downloadCenterWiseConsumables(dateRange.from, dateRange.to, activeSiteIds);
                      toast.success('Download completed successfully');
                    } catch (error) {
                      console.error('Download failed:', error);
                      toast.error('Failed to download data');
                    }
                  }}
                />
              </SortableChartItem>
            );
          case "consumable_inventory_value_quarterly":
            return (
              <SortableChartItem
                key={analytic.id}
                id={analytic.id}
                className="lg:col-span-2"
              >
                <ConsumableInventoryQuarterlyComparisonCard
                  data={rawData}
                  dateRange={
                    dateRange
                      ? { startDate: dateRange.from!, endDate: dateRange.to! }
                      : undefined
                  }
                  onDownload={async () => {
                    if (!dateRange?.from || !dateRange?.to) {
                      toast.error("Please select a date range first");
                      return;
                    }
                    toast.loading("Preparing download...");
                    try {
                      await inventoryManagementAnalyticsAPI.downloadConsumableInventoryComparison(
                        dateRange.from,
                        dateRange.to,
                        activeSiteIds
                      );
                      toast.dismiss();
                      toast.success("Download completed successfully");
                    } catch (error) {
                      toast.dismiss();
                      toast.error("Failed to download report");
                      console.error("Download error:", error);
                    }
                  }}
                />
              </SortableChartItem>
            );
          case "consumption_report_green":
            return (
              <SortableChartItem key={analytic.id} id={analytic.id}>
                <InventoryAnalyticsCard
                  title={analytic.title}
                  data={rawData}
                  type="consumptionReportGreen"
                  titleColor="#92400E"
                  dateRange={
                    dateRange
                      ? { startDate: dateRange.from!, endDate: dateRange.to! }
                      : undefined
                  }
                />
              </SortableChartItem>
            );
          case "consumption_report_non_green":
            return (
              <SortableChartItem key={analytic.id} id={analytic.id}>
                <InventoryAnalyticsCard
                  title={analytic.title}
                  data={rawData}
                  type="consumptionReportNonGreen"
                  titleColor="#92400E"
                  dateRange={
                    dateRange
                      ? { startDate: dateRange.from!, endDate: dateRange.to! }
                      : undefined
                  }
                />
              </SortableChartItem>
            );
          default:
            return null;
        }
      case "amount_management":
        switch (analytic.endpoint) {
          case "top_management_total_amount":
            return (
              <SortableChartItem key={analytic.id} id={analytic.id}>
                <AmountOverviewCard
                  siteIds={activeSiteIds}
                  startDate={insightScope.fromDate}
                  endDate={insightScope.toDate}
                />
              </SortableChartItem>
            );
          case "total_outstanding_amount_client_wise":
            return (
              <SortableChartItem key={analytic.id} id={analytic.id}>
                <AmountClientWiseCard
                  siteIds={activeSiteIds}
                  startDate={insightScope.fromDate}
                  endDate={insightScope.toDate}
                />
              </SortableChartItem>
            );
          default:
            return null;
        }
      case "quickgate_management":
        switch (analytic.endpoint) {
          case "visitor_summary":
            return (
              <SortableChartItem key={analytic.id} id={analytic.id}>
                <QuickGateOverviewCard
                  siteIds={activeSiteIds}
                  startDate={insightScope.fromDate}
                  endDate={insightScope.toDate}
                />
              </SortableChartItem>
            );
          case "site_wise_visitors":
            return (
              <SortableChartItem key={analytic.id} id={analytic.id}>
                <SiteWiseVisitorsCard
                  siteIds={activeSiteIds}
                  startDate={insightScope.fromDate}
                  endDate={insightScope.toDate}
                />
              </SortableChartItem>
            );
          case "site_wise_goods_inward":
            return (
              <SortableChartItem key={analytic.id} id={analytic.id}>
                <SiteWiseGoodsInwardCard
                  siteIds={activeSiteIds}
                  startDate={insightScope.fromDate}
                  endDate={insightScope.toDate}
                />
              </SortableChartItem>
            );
          case "delivery_visitor_data":
            return (
              <SortableChartItem key={analytic.id} id={analytic.id}>
                <DeliveryVisitorsCard
                  siteIds={activeSiteIds}
                  startDate={insightScope.fromDate}
                  endDate={insightScope.toDate}
                />
              </SortableChartItem>
            );
          case "goods_staff_overview":
            return (
              <SortableChartItem key={analytic.id} id={analytic.id}>
                <QuickGateGoodsStaffCard
                  siteIds={activeSiteIds}
                  startDate={insightScope.fromDate}
                  endDate={insightScope.toDate}
                />
              </SortableChartItem>
            );
          default:
            return null;
        }
      case "renewable_energy": {
        // The renewable energy API filters by site name; "all" sends no site.
        const renewableSiteName =
          selectedSite === "all"
            ? undefined
            : allowedSites.find((site) => String(site.id) === selectedSite)?.name;
        const renewableProps = {
          siteName: renewableSiteName,
          startDate: insightScope.fromDate,
          endDate: insightScope.toDate,
        };
        switch (analytic.endpoint) {
          case "renewable_energy_breakdown":
            return (
              <SortableChartItem key={analytic.id} id={analytic.id}>
                <RenewableEnergyBreakdownCard {...renewableProps} />
              </SortableChartItem>
            );
          case "renewable_energy_comparison":
            return (
              <SortableChartItem key={analytic.id} id={analytic.id}>
                <RenewableEnergyComparisonCard {...renewableProps} />
              </SortableChartItem>
            );
          case "renewable_energy_breakdown_over_time":
            return (
              <SortableChartItem key={analytic.id} id={analytic.id}>
                <RenewableEnergyOverTimeCard {...renewableProps} />
              </SortableChartItem>
            );
          default:
            return null;
        }
      }
      case "occupancy_management":
        switch (analytic.endpoint) {
          case "occupancy_summary":
            return (
              <SortableChartItem key={analytic.id} id={analytic.id}>
                <OccupancySummaryCard
                  siteIds={activeSiteIds}
                  startDate={insightScope.fromDate}
                  endDate={insightScope.toDate}
                />
              </SortableChartItem>
            );
          default:
            return null;
        }
      case "parking_management":
        switch (analytic.endpoint) {
          case "parking_statistics":
            return (
              <SortableChartItem key={analytic.id} id={analytic.id}>
                <ExecutiveParkingStatsCard
                  siteIds={activeSiteIds}
                  startDate={insightScope.fromDate}
                  endDate={insightScope.toDate}
                />
              </SortableChartItem>
            );
          case "parking_allocation_overview":
            return (
              <SortableChartItem key={analytic.id} id={analytic.id}>
                <ParkingAllocationOverviewCard data={rawData} />
              </SortableChartItem>
            );
          default:
            return null;
        }
      case "visitor_management":
        switch (analytic.endpoint) {
          case "visitor_trend_analysis":
            return (
              <SortableChartItem key={analytic.id} id={analytic.id}>
                <VisitorTrendAnalysisCard
                  data={rawData}
                  dateRange={
                    dateRange
                      ? { startDate: dateRange.from!, endDate: dateRange.to! }
                      : undefined
                  }
                />
              </SortableChartItem>
            );
          default:
            return null;
        }
      case "checklist_management":
        switch (analytic.endpoint) {
          case "cm_progress_quarterly": {
            const rows = Array.isArray(rawData) ? rawData : [];
            return (
              <SortableChartItem key={analytic.id} id={analytic.id}>
                <ChecklistProgressQuarterlyCard
                  rows={rows}
                  dateRange={
                    dateRange
                      ? { startDate: dateRange.from!, endDate: dateRange.to! }
                      : undefined
                  }
                  onDownload={async () => {
                    if (!dateRange?.from || !dateRange?.to) {
                      toast.error('Please select a date range');
                      return;
                    }
                    try {
                      toast.info('Preparing download...');
                      await checklistManagementAnalyticsAPI.downloadSiteWiseChecklist(dateRange.from, dateRange.to, activeSiteIds);
                      toast.success('Download completed successfully');
                    } catch (error) {
                      console.error('Download failed:', error);
                      toast.error('Failed to download data');
                    }
                  }}
                />
              </SortableChartItem>
            );
          }
          case "cm_overdue_centerwise": {
            const matrix = rawData || { categories: [], siteRows: [] };
            return (
              <SortableChartItem key={analytic.id} id={analytic.id}>
                <TopOverdueChecklistsCenterwiseCard
                  title={analytic.title}
                  matrix={matrix}
                  onDownload={async () => {
                    if (!dateRange?.from || !dateRange?.to) {
                      toast.error('Please select a date range');
                      return;
                    }
                    try {
                      toast.info('Preparing download...');
                      await checklistManagementAnalyticsAPI.downloadSiteWiseChecklist(dateRange.from, dateRange.to, activeSiteIds);
                      toast.success('Download completed successfully');
                    } catch (error) {
                      console.error('Download failed:', error);
                      toast.error('Failed to download data');
                    }
                  }}
                />
              </SortableChartItem>
            );
          }
          default:
            return null;
        }
      case "helpdesk":
        switch (analytic.endpoint) {
          case "snapshot":
            return (
              <SortableChartItem key={analytic.id} id={analytic.id}>
                <HelpdeskSnapshotCard data={rawData} />
              </SortableChartItem>
            );
          case "aging_closure_feedback": {
            const agingClosureData =
              rawData?.agingClosure ??
              rawData?.aging_closure ??
              rawData ??
              null;
            const feedbackData = rawData?.feedback ?? null;
            return (
              <SortableChartItem key={analytic.id} id={analytic.id}>
                <TicketAgingClosureFeedbackCard
                  agingClosureData={agingClosureData}
                  feedbackData={feedbackData}
                  onDownload={async () => {
                    if (!dateRange?.from || !dateRange?.to) {
                      toast.error('Please select a date range');
                      return;
                    }
                    try {
                      toast.info('Preparing download...');
                      await helpdeskAnalyticsAPI.downloadTicketAgingClosureEfficiency(dateRange.from, dateRange.to, activeSiteIds);
                      toast.success('Download completed successfully');
                    } catch (error) {
                      console.error('Download failed:', error);
                      toast.error('Failed to download data');
                    }
                  }}
                />
              </SortableChartItem>
            );
          }
          case "ticket_performance_metrics": {
            return (
              <SortableChartItem key={analytic.id} id={analytic.id}>
                <TicketPerformanceMetricsCard
                  data={rawData}
                  onDownload={async () => {
                    if (!dateRange?.from || !dateRange?.to) {
                      toast.error('Please select a date range');
                      return;
                    }
                    try {
                      toast.info('Preparing download...');
                      await helpdeskAnalyticsAPI.downloadTicketPerformanceMetrics(dateRange.from, dateRange.to, activeSiteIds);
                      toast.success('Download completed successfully');
                    } catch (error) {
                      console.error('Download failed:', error);
                      toast.error('Failed to download data');
                    }
                  }}
                />
              </SortableChartItem>
            );
          }
          case "customer_experience_feedback": {
            return (
              <SortableChartItem key={analytic.id} id={analytic.id}>
                <CustomerExperienceFeedbackCard data={rawData} />
              </SortableChartItem>
            );
          }
          case "customer_rating_overview": {
            return (
              <SortableChartItem key={analytic.id} id={analytic.id}>
                <CustomerRatingOverviewCard
                  data={rawData}
                  onDownload={async () => {
                    if (!dateRange?.from || !dateRange?.to) {
                      toast.error('Please select a date range');
                      return;
                    }
                    try {
                      toast.info('Preparing download...');
                      await helpdeskAnalyticsAPI.downloadCustomerExperienceFeedback(dateRange.from, dateRange.to, activeSiteIds);
                      toast.success('Download completed successfully');
                    } catch (error) {
                      console.error('Download failed:', error);
                      toast.error('Failed to download data');
                    }
                  }}
                />
              </SortableChartItem>
            );
          }
          case "response_tat_performance_quarterly": {
            return (
              <SortableChartItem key={analytic.id} id={analytic.id}>
                <HelpdeskAnalyticsCard
                  title={analytic.title}
                  data={rawData}
                  type="response_tat_quarterly"
                  dateRange={
                    dateRange
                      ? {
                        startDate: dateRange.from!,
                        endDate: dateRange.to!,
                      }
                      : undefined
                  }
                  onDownload={async () => {
                    if (!dateRange?.from || !dateRange?.to) {
                      toast.error('Please select a date range');
                      return;
                    }
                    try {
                      toast.info('Preparing download...');
                      await helpdeskAnalyticsAPI.downloadTATPerformanceQuarterly(dateRange.from, dateRange.to, activeSiteIds);
                      toast.success('Download completed successfully');
                    } catch (error) {
                      console.error('Download failed:', error);
                      toast.error('Failed to download data');
                    }
                  }}
                />
              </SortableChartItem>
            );
          }
          case "resolution_tat_performance_quarterly": {
            return (
              <SortableChartItem key={analytic.id} id={analytic.id}>
                <HelpdeskAnalyticsCard
                  title={analytic.title}
                  data={rawData}
                  type="resolution_tat_quarterly"
                  dateRange={
                    dateRange
                      ? {
                        startDate: dateRange.from!,
                        endDate: dateRange.to!,
                      }
                      : undefined
                  }
                  onDownload={async () => {
                    if (!dateRange?.from || !dateRange?.to) {
                      toast.error('Please select a date range');
                      return;
                    }
                    try {
                      toast.info('Preparing download...');
                      await helpdeskAnalyticsAPI.downloadTATPerformanceQuarterly(dateRange.from, dateRange.to, activeSiteIds);
                      toast.success('Download completed successfully');
                    } catch (error) {
                      console.error('Download failed:', error);
                      toast.error('Failed to download data');
                    }
                  }}
                />
              </SortableChartItem>
            );
          }
          case "chart_ticket_type_wise": {
            return (
              <SortableChartItem key={analytic.id} id={analytic.id}>
                <TicketTypeWiseCard
                  title={analytic.title}
                  data={rawData}
                  selectedType={ticketTypeFilter}
                  onTypeChange={setTicketTypeFilter}
                />
              </SortableChartItem>
            );
          }
          case "unit_categorywise_proactive": {
            return (
              <SortableChartItem key={analytic.id} id={analytic.id}>
                <UnitCategoryWiseProactiveCard
                  data={rawData}
                  onDownload={async () => {
                    if (!dateRange?.from || !dateRange?.to) {
                      toast.error('Please select a date range');
                      return;
                    }
                    try {
                      toast.info('Preparing download...');
                      await ticketAnalyticsDownloadAPI.downloadUnitCategorywiseProactiveData(dateRange.from, dateRange.to, activeSiteIds);
                      toast.success('Download completed successfully');
                    } catch (error) {
                      console.error('Download failed:', error);
                      toast.error('Failed to download data');
                    }
                  }}
                />
              </SortableChartItem>
            );
          }
          case "common_area_categorywise": {
            return (
              <SortableChartItem key={analytic.id} id={analytic.id}>
                <CommonAreaCategoryWiseCard
                  data={rawData}
                  onDownload={async () => {
                    if (!dateRange?.from || !dateRange?.to) {
                      toast.error('Please select a date range');
                      return;
                    }
                    try {
                      toast.info('Preparing download...');
                      await ticketAnalyticsDownloadAPI.downloadCommonAreaCategorywiseData(dateRange.from, dateRange.to, activeSiteIds);
                      toast.success('Download completed successfully');
                    } catch (error) {
                      console.error('Download failed:', error);
                      toast.error('Failed to download data');
                    }
                  }}
                />
              </SortableChartItem>
            );
          }
          case "common_area_categorywise_proactive": {
            return (
              <SortableChartItem key={analytic.id} id={analytic.id}>
                <CommonAreaCategoryWiseProactiveCard
                  data={rawData}
                  onDownload={async () => {
                    if (!dateRange?.from || !dateRange?.to) {
                      toast.error('Please select a date range');
                      return;
                    }
                    try {
                      toast.info('Preparing download...');
                      await ticketAnalyticsDownloadAPI.downloadCommonAreaCategorywiseProactiveData(dateRange.from, dateRange.to, activeSiteIds);
                      toast.success('Download completed successfully');
                    } catch (error) {
                      console.error('Download failed:', error);
                      toast.error('Failed to download data');
                    }
                  }}
                />
              </SortableChartItem>
            );
          }
          default:
            return null;
        }
      case "surveys":
        switch (analytic.endpoint) {
          case "survey_summary":
            return (
              <SortableChartItem key={analytic.id} id={analytic.id}>
                <SurveyStatusOverviewCard
                  dateRange={
                    dateRange && dateRange.from && dateRange.to
                      ? {
                        startDate: dateRange.from,
                        endDate: dateRange.to,
                      }
                      : undefined
                  }
                />
              </SortableChartItem>
            );
          case "survey_status_distribution": {
            // Transform raw API data to expected chart format
            const transformStatusData = (apiData: unknown) => {
              if (!apiData) return [];

              // Check if it's already in the expected format
              if (
                Array.isArray(apiData) &&
                apiData.length > 0 &&
                apiData[0].name &&
                apiData[0].value !== undefined
              ) {
                return apiData;
              }

              // Handle getRealSurveyAnalytics response structure: { analytics: { positive_responses, negative_responses, neutral_responses } }
              if (
                typeof apiData === "object" &&
                apiData !== null &&
                "analytics" in apiData
              ) {
                const analytics = (
                  apiData as { analytics: Record<string, unknown> }
                ).analytics;
                const {
                  positive_responses,
                  negative_responses,
                  neutral_responses,
                } = analytics;

                return [
                  {
                    name: "Positive",
                    value: Number(positive_responses) || 0,
                    color: "#22C55E",
                  },
                  {
                    name: "Negative",
                    value: Number(negative_responses) || 0,
                    color: "#EF4444",
                  },
                  {
                    name: "Neutral",
                    value: Number(neutral_responses) || 0,
                    color: "#F59E0B",
                  },
                ];
              }

              return [];
            };

            return (
              <SortableChartItem key={analytic.id} id={analytic.id}>
                <SurveyAnalyticsCard
                  title="Survey Status Distribution"
                  data={transformStatusData(rawData)}
                  type="statusDistribution"
                  dateRange={
                    dateRange && dateRange.from && dateRange.to
                      ? {
                        startDate: dateRange.from,
                        endDate: dateRange.to,
                      }
                      : undefined
                  }
                />
              </SortableChartItem>
            );
          }
          case "top_surveys": {
            // Transform raw API data to expected chart format
            const transformTopSurveys = (apiData: unknown) => {
              if (!apiData) return [];

              // Check if it's already in the expected format
              if (
                Array.isArray(apiData) &&
                apiData.length > 0 &&
                apiData[0].name &&
                apiData[0].value !== undefined
              ) {
                return apiData.slice(0, 3); // Limit to top 3
              }

              // Transform API response to chart format
              const surveyColors = ["#5A4BE0", "#2F6FE0", "#12A150"];

              // Handle getRealSurveyAnalytics response structure: { analytics: { top_surveys: [] } }
              if (
                typeof apiData === "object" &&
                apiData !== null &&
                "analytics" in apiData
              ) {
                const analytics = (
                  apiData as {
                    analytics: {
                      top_surveys?: Array<{
                        survey_name: string;
                        response_count: number;
                      }>;
                    };
                  }
                ).analytics;
                const surveysArray = analytics.top_surveys;

                if (Array.isArray(surveysArray)) {
                  return surveysArray.slice(0, 3).map((survey, index) => ({
                    name: survey.survey_name || `Survey ${index + 1}`,
                    value: Number(survey.response_count) || 0,
                    color: surveyColors[index % surveyColors.length],
                  }));
                }
              }

              // Handle direct array format
              if (Array.isArray(apiData)) {
                return apiData
                  .slice(0, 3)
                  .map((item: Record<string, unknown>, index) => ({
                    name:
                      (item.survey_name as string) ||
                      (item.name as string) ||
                      (item.survey_type as string) ||
                      `Survey ${index + 1}`,
                    value:
                      Number(
                        item.response_count ||
                        item.responses ||
                        item.count ||
                        item.value ||
                        item.survey_count
                      ) || 0,
                    color: surveyColors[index % surveyColors.length],
                  }));
              }

              // Handle direct object format
              if (typeof apiData === "object" && !Array.isArray(apiData)) {
                return Object.entries(apiData as Record<string, unknown>)
                  .slice(0, 3)
                  .map(([key, value], index) => ({
                    name: key
                      .replace(/_/g, " ")
                      .replace(/\b\w/g, (l) => l.toUpperCase()),
                    value: Number(value) || 0,
                    color: surveyColors[index % surveyColors.length],
                  }));
              }

              return [];
            };

            return (
              <SortableChartItem key={analytic.id} id={analytic.id}>
                <SurveyAnalyticsCard
                  title="Top Surveys"
                  data={transformTopSurveys(rawData)}
                  type="surveyDistributions"
                  dateRange={
                    dateRange && dateRange.from && dateRange.to
                      ? {
                        startDate: dateRange.from,
                        endDate: dateRange.to,
                      }
                      : undefined
                  }
                />
              </SortableChartItem>
            );
          }
          default:
            return null;
        }
      case "permit_to_work": {
        const buildPermitSiteWiseData = (raw: any): { name: string; value: number }[] => {
          if (!raw?.response) return [];
          const chartData: { name: string; value: number }[] = [];
          for (const items of Object.values(raw.response)) {
            if (Array.isArray(items)) {
              for (const item of items) {
                if (Array.isArray(item) && item.length >= 2) {
                  chartData.push({ name: String(item[1]), value: Number(item[0]) });
                }
              }
            }
          }
          return chartData;
        };

        const buildPermitStatusData = (raw: any): { name: string; value: number }[] => {
          if (!raw?.response) return [];
          return Object.entries(raw.response)
            .filter(([key, val]) => key !== "Total" && typeof val === "number")
            .map(([key, val]) => ({ name: key, value: val as number }));
        };

        switch (analytic.endpoint) {
          case "site_wise_permits_report":
            return (
              <AssetAnalyticsCard
                title="Permit Site Wise Report"
                type="groupWise"
                data={buildPermitSiteWiseData(rawData)}
                dateRange={assetDateRange || { startDate: new Date(new Date().setFullYear(new Date().getFullYear() - 1)), endDate: new Date() }}
                info={rawData?.info?.info || "Site wise permits distribution"}
                onDownload={async () => {
                  if (!dateRange?.from || !dateRange?.to) return;
                  try {
                    await permitToWorkAnalyticsAPI.downloadSiteWisePermits(dateRange.from, dateRange.to, activeSiteIds);
                    toast.success("Downloaded successfully");
                  } catch {
                    toast.error("Failed to download");
                  }
                }}
              />
            );
          case "permits_status_data":
            return (
              <AssetAnalyticsCard
                title="Permit Status"
                type="categoryWise"
                data={buildPermitStatusData(rawData)}
                dateRange={assetDateRange || { startDate: new Date(new Date().setFullYear(new Date().getFullYear() - 1)), endDate: new Date() }}
                info={rawData?.info?.info || "Distribution of permits by status"}
                onDownload={async () => {
                  if (!dateRange?.from || !dateRange?.to) return;
                  try {
                    await permitToWorkAnalyticsAPI.downloadPermitsStatus(dateRange.from, dateRange.to, activeSiteIds);
                    toast.success("Downloaded successfully");
                  } catch {
                    toast.error("Failed to download");
                  }
                }}
              />
            );
          default:
            return null;
        }
      }

      case "utility":
        switch (analytic.endpoint) {
          case "energy_kpis": {
            const rawData = (dashboardData as any)?.utility?.[analytic.endpoint];
            return (
              <SortableChartItem key={analytic.id} id={analytic.id}>
                <UtilityConsumptionCard data={rawData} />
              </SortableChartItem>
            );
          }
          case "sub_meter_sources": {
            const rawData = (dashboardData as any)?.utility?.[analytic.endpoint];
            const root = rawData?.data ?? rawData ?? {};
            const resp = root?.response ?? root ?? {};
            const PIE_COLORS = ["#A89078", "#D8DCDD", "#6B4C3A", "#8B7355", "#C4A882"];
            let pieSources: { name: string; value: number; color: string }[] | undefined;
            if (resp?.sub_meter_sources && resp.sub_meter_sources.length > 0) {
              pieSources = resp.sub_meter_sources.map((s: any, idx: number) => ({
                name: s.name,
                value: s.value,
                color: s.color || PIE_COLORS[idx % PIE_COLORS.length],
              }));
            } else if (resp?.pie) {
              const pieColors: Record<string, string> = { Solar: "#A89078", Wind: "#D8DCDD", Hydro: "#6B4C3A" };
              pieSources = Object.entries(resp.pie).map(([name, value]) => ({
                name,
                value: Number(value),
                color: pieColors[name] || "#8B7355",
              }));
            }
            const handleSubMeterDownload = async () => {
              if (!dateRange?.from || !dateRange?.to) return;
              const siteId = activeSiteIds;
              const fmt = (d: Date) => {
                const y = d.getFullYear();
                const m = String(d.getMonth() + 1).padStart(2, '0');
                const day = String(d.getDate()).padStart(2, '0');
                return `${y}-${m}-${day}`;
              };
              const fromDate = fmt(dateRange.from);
              const toDate = fmt(dateRange.to);
              try {
                toast.info('Preparing download...');
                const baseUrl = (await import('@/config/apiConfig')).API_CONFIG.BASE_URL;
                const token = (await import('@/config/apiConfig')).API_CONFIG.TOKEN;
                const url = `${baseUrl}/utility_dashboard/energy_download.json?site_id=${siteId}&from_date=${fromDate}&to_date=${toDate}&type=renewable`;
                const res = await fetch(url, {
                  headers: { Authorization: `Bearer ${token}` },
                });
                if (res.ok) {
                  const blob = await res.blob();
                  const downloadUrl = URL.createObjectURL(blob);
                  const a = document.createElement('a');
                  a.href = downloadUrl;
                  a.download = `sub_meter_sources_${fromDate}_to_${toDate}.xlsx`;
                  a.click();
                  URL.revokeObjectURL(downloadUrl);
                  toast.success('Download completed');
                }
              } catch {
                toast.error('Failed to download');
              }
            };
            return (
              <SortableChartItem key={analytic.id} id={analytic.id}>
                <CumulativePowerWidget sources={pieSources} onDownload={handleSubMeterDownload} />
              </SortableChartItem>
            );
          }
          case "site_wise_power": {
            const rawData = (dashboardData as any)?.utility?.[analytic.endpoint];
            const root = rawData?.data ?? rawData ?? {};
            const resp = root?.response ?? root ?? {};
            const chartData = Object.entries(resp).map(([siteName, values]: [string, any]) => ({
              site: siteName,
              mains: values.main || 0,
              dg: values.dg || 0,
              solar: values.solar || 0,
              consumptionPerSqFt: values.consumption_per_sq_feet || 0,
            }));
            const bars = [
              { dataKey: "mains", name: "Mains", fill: "#5A4BE0" },
              { dataKey: "dg", name: "DG", fill: "#2F6FE0" },
              { dataKey: "solar", name: "Solar", fill: "#12A150" },
            ];
            const lines = [
              { dataKey: "consumptionPerSqFt", name: "Consumption / Sq. Ft.", stroke: "#1A1A18", yAxisId: "right" as const },
            ];
            const handleSiteWiseDownload = async () => {
              if (!dateRange?.from || !dateRange?.to) return;
              const siteId = activeSiteIds;
              const fmt = (d: Date) => {
                const y = d.getFullYear();
                const m = String(d.getMonth() + 1).padStart(2, '0');
                const day = String(d.getDate()).padStart(2, '0');
                return `${y}-${m}-${day}`;
              };
              const fromDate = fmt(dateRange.from);
              const toDate = fmt(dateRange.to);
              try {
                toast.info('Preparing download...');
                const baseUrl = (await import('@/config/apiConfig')).API_CONFIG.BASE_URL;
                const token = (await import('@/config/apiConfig')).API_CONFIG.TOKEN;
                const url = `${baseUrl}/utility_dashboard/energy_download.json?site_id=${siteId}&from_date=${fromDate}&to_date=${toDate}&type=sitewise_consumption`;
                const res = await fetch(url, {
                  headers: { Authorization: `Bearer ${token}` },
                });
                if (res.ok) {
                  const blob = await res.blob();
                  const downloadUrl = URL.createObjectURL(blob);
                  const a = document.createElement('a');
                  a.href = downloadUrl;
                  a.download = `site_wise_power_consumption_${fromDate}_to_${toDate}.xlsx`;
                  a.click();
                  URL.revokeObjectURL(downloadUrl);
                  toast.success('Download completed');
                }
              } catch {
                toast.error('Failed to download');
              }
            };
            return (
              <SortableChartItem key={analytic.id} id={analytic.id}>
                <SiteWisePowerConsumptionChart
                  data={chartData}
                  bars={bars}
                  lines={lines}
                  xAxisKey="site"
                  onDownload={handleSiteWiseDownload}
                />
              </SortableChartItem>
            );
          }
          case "water_kpis": {
            const rawData = (dashboardData as any)?.utility?.[analytic.endpoint];
            return (
              <SortableChartItem key={analytic.id} id={analytic.id}>
                <WaterConsumptionCard data={rawData} />
              </SortableChartItem>
            );
          }
          case "source_breakdown": {
            const rawData = (dashboardData as any)?.utility?.[analytic.endpoint];
            const root = rawData?.data ?? rawData ?? {};
            const resp = root?.response ?? root ?? {};
            const wbChartData = Object.entries(resp).map(([sourceName, values]: [string, any]) => ({
              site: sourceName,
              mains: values.domestic || values.total || 0,
              dg: values.flushing || 0,
              renewable: values.irrigation || 0,
              consumptionPerSqFt: values.consumption_per_sq_feet ?? null,
              costPerSqFt: values.cost_per_sq_feet ?? null,
            }));
            const wbBars = [
              { dataKey: "mains", name: "Domestic", fill: "#5A4BE0" },
              { dataKey: "dg", name: "Flushing", fill: "#2F6FE0" },
              { dataKey: "renewable", name: "Irrigation", fill: "#12A150" },
            ];
            const handleSourceDownload = async () => {
              if (!dateRange?.from || !dateRange?.to) return;
              const siteId = activeSiteIds;
              const fmt = (d: Date) => {
                const y = d.getFullYear();
                const m = String(d.getMonth() + 1).padStart(2, '0');
                const day = String(d.getDate()).padStart(2, '0');
                return `${y}-${m}-${day}`;
              };
              const fromDate = fmt(dateRange.from);
              const toDate = fmt(dateRange.to);
              try {
                toast.info('Preparing download...');
                const baseUrl = (await import('@/config/apiConfig')).API_CONFIG.BASE_URL;
                const token = (await import('@/config/apiConfig')).API_CONFIG.TOKEN;
                const url = `${baseUrl}/utility_dashboard/water_download.json?site_id=${siteId}&from_date=${fromDate}&to_date=${toDate}&type=source`;
                const res = await fetch(url, { headers: { Authorization: `Bearer ${token}` } });
                if (res.ok) {
                  const blob = await res.blob();
                  const downloadUrl = URL.createObjectURL(blob);
                  const a = document.createElement('a');
                  a.href = downloadUrl;
                  a.download = `water_source_consumption_${fromDate}_to_${toDate}.xlsx`;
                  a.click();
                  URL.revokeObjectURL(downloadUrl);
                  toast.success('Download completed');
                }
              } catch { toast.error('Failed to download'); }
            };
            return (
              <SortableChartItem key={analytic.id} id={analytic.id}>
                <SiteWisePowerConsumptionChart
                  title="Water Source Consumption"
                  data={wbChartData}
                  bars={wbBars}
                  onDownload={handleSourceDownload}
                />
              </SortableChartItem>
            );
          }
          case "site_wise_water": {
            const rawData = (dashboardData as any)?.utility?.[analytic.endpoint];
            const root = rawData?.data ?? rawData ?? {};
            const resp = root?.response ?? root ?? {};
            const siteWChartData = Object.entries(resp).map(([siteName, values]: [string, any]) => ({
              site: siteName,
              mains: values.domestic || 0,
              dg: values.flushing || 0,
              renewable: values.irrigation || 0,
              consumptionPerSqFt: values.consumption_per_sq_feet ?? null,
              costPerSqFt: values.cost_per_sq_feet ?? null,
            }));
            const siteWBars = [
              { dataKey: "mains", name: "Domestic", fill: "#5A4BE0" },
              { dataKey: "dg", name: "Flushing", fill: "#2F6FE0" },
              { dataKey: "renewable", name: "Irrigation", fill: "#12A150" },
            ];
            const handleSiteWiseWaterDownload = async () => {
              if (!dateRange?.from || !dateRange?.to) return;
              const siteId = activeSiteIds;
              const fmt = (d: Date) => {
                const y = d.getFullYear();
                const m = String(d.getMonth() + 1).padStart(2, '0');
                const day = String(d.getDate()).padStart(2, '0');
                return `${y}-${m}-${day}`;
              };
              const fromDate = fmt(dateRange.from);
              const toDate = fmt(dateRange.to);
              try {
                toast.info('Preparing download...');
                const baseUrl = (await import('@/config/apiConfig')).API_CONFIG.BASE_URL;
                const token = (await import('@/config/apiConfig')).API_CONFIG.TOKEN;
                const url = `${baseUrl}/utility_dashboard/water_download.json?site_id=${siteId}&from_date=${fromDate}&to_date=${toDate}&type=sitewise`;
                const res = await fetch(url, { headers: { Authorization: `Bearer ${token}` } });
                if (res.ok) {
                  const blob = await res.blob();
                  const downloadUrl = URL.createObjectURL(blob);
                  const a = document.createElement('a');
                  a.href = downloadUrl;
                  a.download = `site_wise_water_consumption_${fromDate}_to_${toDate}.xlsx`;
                  a.click();
                  URL.revokeObjectURL(downloadUrl);
                  toast.success('Download completed');
                }
              } catch { toast.error('Failed to download'); }
            };
            return (
              <SortableChartItem key={analytic.id} id={analytic.id}>
                <SiteWisePowerConsumptionChart
                  title="Site Wise Domestic Water Consumption"
                  data={siteWChartData}
                  bars={siteWBars}
                  onDownload={handleSiteWiseWaterDownload}
                />
              </SortableChartItem>
            );
          }
          case "water_time_series": {
            const rawData = (dashboardData as any)?.utility?.[analytic.endpoint];
            const root = rawData?.data ?? rawData ?? {};
            const resp = root?.response ?? root ?? {};
            const tsChartData = Object.entries(resp).map(([monthKey, values]: [string, any]) => ({
              date: monthKey,
              consumption: values.total || 0,
              domestic: values.domestic_KL || 0,
              flushing: values.flushing_KL || 0,
              irrigation: values.irrigation_KL || 0,
              average: values.average || 0,
              peak: values.total || 0,
            }));
            const handleTimeSeriesDownload = async () => {
              if (!dateRange?.from || !dateRange?.to) return;
              const siteId = activeSiteIds;
              const fmt = (d: Date) => {
                const y = d.getFullYear();
                const m = String(d.getMonth() + 1).padStart(2, '0');
                const day = String(d.getDate()).padStart(2, '0');
                return `${y}-${m}-${day}`;
              };
              const fromDate = fmt(dateRange.from);
              const toDate = fmt(dateRange.to);
              try {
                toast.info('Preparing download...');
                const baseUrl = (await import('@/config/apiConfig')).API_CONFIG.BASE_URL;
                const token = (await import('@/config/apiConfig')).API_CONFIG.TOKEN;
                const url = `${baseUrl}/utility_dashboard/water_download.json?site_id=${siteId}&from_date=${fromDate}&to_date=${toDate}&type=timeseries`;
                const res = await fetch(url, { headers: { Authorization: `Bearer ${token}` } });
                if (res.ok) {
                  const blob = await res.blob();
                  const downloadUrl = URL.createObjectURL(blob);
                  const a = document.createElement('a');
                  a.href = downloadUrl;
                  a.download = `water_time_series_${fromDate}_to_${toDate}.xlsx`;
                  a.click();
                  URL.revokeObjectURL(downloadUrl);
                  toast.success('Download completed');
                }
              } catch { toast.error('Failed to download'); }
            };
            return (
              <SortableChartItem key={analytic.id} id={analytic.id}>
                <WaterTimeSeriesChart
                  data={tsChartData}
                  onDownload={handleTimeSeriesDownload}
                />
              </SortableChartItem>
            );
          }
          case "carbon_emission": {
            const rawData = (dashboardData as any)?.utility?.[analytic.endpoint];
            return (
              <SortableChartItem key={analytic.id} id={analytic.id}>
                <CarbonEmissionCard data={rawData} />
              </SortableChartItem>
            );
          }
          case "energy_intensity": {
            const rawData = (dashboardData as any)?.utility?.[analytic.endpoint];
            return (
              <SortableChartItem key={analytic.id} id={analytic.id}>
                <EnergyIntensityCard data={rawData} />
              </SortableChartItem>
            );
          }
          case "card_fuel_consumption": {
            const rawData = (dashboardData as any)?.utility?.[analytic.endpoint];
            return (
              <SortableChartItem key={analytic.id} id={analytic.id}>
                <FuelConsumptionCard data={rawData} />
              </SortableChartItem>
            );
          }
          case "power_consumption_top_management":
            return (
              <SortableChartItem key={analytic.id} id={analytic.id}>
                <PowerConsumptionTopManagementCard
                  siteIds={activeSiteIds}
                  startDate={insightScope.fromDate}
                  endDate={insightScope.toDate}
                />
              </SortableChartItem>
            );
          case "water_consumption_top_management":
            return (
              <SortableChartItem key={analytic.id} id={analytic.id}>
                <WaterConsumptionTopManagementCard
                  siteIds={activeSiteIds}
                  startDate={insightScope.fromDate}
                  endDate={insightScope.toDate}
                />
              </SortableChartItem>
            );
          case "site_wise_ev_consumption": {
            const rawData = (dashboardData as any)?.utility?.[analytic.endpoint];
            const handleEvDownload = async () => {
              if (!dateRange?.from || !dateRange?.to) return;
              const siteId = activeSiteIds;
              const fmt = (d: Date) => {
                const y = d.getFullYear();
                const m = String(d.getMonth() + 1).padStart(2, '0');
                const day = String(d.getDate()).padStart(2, '0');
                return `${y}-${m}-${day}`;
              };
              const fromDate = fmt(dateRange.from);
              const toDate = fmt(dateRange.to);
              try {
                toast.info('Preparing download...');
                const baseUrl = (await import('@/config/apiConfig')).API_CONFIG.BASE_URL;
                const token = (await import('@/config/apiConfig')).API_CONFIG.TOKEN;
                const url = `${baseUrl}/utility_dashboard/energy_download.json?site_id=${siteId}&from_date=${fromDate}&to_date=${toDate}&type=ev_consumption`;
                const res = await fetch(url, { headers: { Authorization: `Bearer ${token}` } });
                if (res.ok) {
                  const blob = await res.blob();
                  const downloadUrl = URL.createObjectURL(blob);
                  const a = document.createElement('a');
                  a.href = downloadUrl;
                  a.download = `site_wise_ev_consumption_${fromDate}_to_${toDate}.xlsx`;
                  a.click();
                  URL.revokeObjectURL(downloadUrl);
                  toast.success('Download completed');
                }
              } catch { toast.error('Failed to download'); }
            };
            return (
              <SortableChartItem key={analytic.id} id={analytic.id}>
                <SiteWiseEvConsumptionCard data={rawData} onDownload={handleEvDownload} />
              </SortableChartItem>
            );
          }
          case "site_wise_dry_waste_segregation": {
            const rawData = (dashboardData as any)?.utility?.[analytic.endpoint];
            const handleWasteDownload = async () => {
              if (!dateRange?.from || !dateRange?.to) return;
              const siteId = activeSiteIds;
              const fmt = (d: Date) => {
                const y = d.getFullYear();
                const m = String(d.getMonth() + 1).padStart(2, '0');
                const day = String(d.getDate()).padStart(2, '0');
                return `${y}-${m}-${day}`;
              };
              const fromDate = fmt(dateRange.from);
              const toDate = fmt(dateRange.to);
              try {
                toast.info('Preparing download...');
                const baseUrl = (await import('@/config/apiConfig')).API_CONFIG.BASE_URL;
                const token = (await import('@/config/apiConfig')).API_CONFIG.TOKEN;
                const url = `${baseUrl}/utility_dashboard/waste_segregation_download.json?site_id=${siteId}&from_date=${fromDate}&to_date=${toDate}`;
                const res = await fetch(url, { headers: { Authorization: `Bearer ${token}` } });
                if (res.ok) {
                  const blob = await res.blob();
                  const downloadUrl = URL.createObjectURL(blob);
                  const a = document.createElement('a');
                  a.href = downloadUrl;
                  a.download = `site_wise_dry_waste_segregation_${fromDate}_to_${toDate}.xlsx`;
                  a.click();
                  URL.revokeObjectURL(downloadUrl);
                  toast.success('Download completed');
                }
              } catch { toast.error('Failed to download'); }
            };
            return (
              <SortableChartItem key={analytic.id} id={analytic.id}>
                <SiteWiseDryWasteSegregationCard data={rawData} onDownload={handleWasteDownload} />
              </SortableChartItem>
            );
          }
          default:
            return null;
        }

      case "incident_management": {
        const PIE_COLORS_INC = ["#A89078", "#D8DCDD", "#6B4C3A", "#C4B8A8", "#9E9E9E"];

        const buildIncidentPieData = (raw: any): { name: string; value: number }[] => {
          if (!raw?.response) return [];
          return Object.entries(raw.response)
            .filter(([, val]) => typeof val === "number" && (val as number) > 0)
            .map(([key, val]) => ({ name: key.replace(/_/g, " ").replace(/\b\w/g, c => c.toUpperCase()), value: val as number }));
        };

        const buildIncidentBarData = (raw: any): { name: string; value: number }[] => {
          if (!raw?.response) return [];
          return Object.entries(raw.response).map(([site, val]) => ({
            name: site,
            value: Number(val),
          }));
        };

        const defaultRange = assetDateRange || {
          startDate: new Date(new Date().setFullYear(new Date().getFullYear() - 1)),
          endDate: new Date(),
        };

        switch (analytic.endpoint) {
          case "top_categories": {
            const pieData = buildIncidentPieData(rawData).map((d, i) => ({
              ...d,
              color: PIE_COLORS_INC[i % PIE_COLORS_INC.length],
            }));
            return (
              <AssetAnalyticsCard
                title="Top 5 Category-wise Incidents"
                type="categoryWise"
                data={pieData}
                dateRange={defaultRange}
                info="Incidents divided by main categories"
                onDownload={async () => {
                  if (!dateRange?.from || !dateRange?.to) return;
                  try {
                    await incidentAnalyticsAPI.downloadTopCategories(dateRange.from, dateRange.to, activeSiteIds);
                    toast.success("Downloaded successfully");
                  } catch {
                    toast.error("Failed to download");
                  }
                }}
              />
            );
          }
          case "status_summary": {
            const STATUS_COLORS: Record<string, string> = {
              open: "#A89078",
              closed: "#C4B8A8",
              other: "#D8DCDD",
              under_investigation: "#6B4C3A",
            };
            const statusData = rawData?.response
              ? Object.entries(rawData.response)
                .filter(([, val]) => typeof val === "number" && (val as number) > 0)
                .map(([key, val]) => ({
                  name: key.replace(/_/g, " ").replace(/\b\w/g, c => c.toUpperCase()),
                  value: val as number,
                  color: STATUS_COLORS[key] || "#9E9E9E",
                }))
              : [];
            return (
              <AssetAnalyticsCard
                title="Incident Status Distribution"
                type="categoryWise"
                data={statusData}
                dateRange={defaultRange}
                info="Open vs Closed vs Under Investigation"
                onDownload={async () => {
                  if (!dateRange?.from || !dateRange?.to) return;
                  try {
                    await incidentAnalyticsAPI.downloadStatusSummary(dateRange.from, dateRange.to, activeSiteIds);
                    toast.success("Downloaded successfully");
                  } catch {
                    toast.error("Failed to download");
                  }
                }}
              />
            );
          }
          case "level_wise":
            return (
              <AssetAnalyticsCard
                title="Level Wise Incidents"
                type="groupWise"
                data={buildIncidentBarData(rawData)}
                dateRange={defaultRange}
                info="Incidents grouped by risk levels"
                onDownload={async () => {
                  if (!dateRange?.from || !dateRange?.to) return;
                  try {
                    await incidentAnalyticsAPI.downloadLevelWise(dateRange.from, dateRange.to, activeSiteIds);
                    toast.success("Downloaded successfully");
                  } catch {
                    toast.error("Failed to download");
                  }
                }}
              />
            );
          case "rca_data": {
            const rcaRows: any[] = rawData?.response || [];
            const RCA_COLS = [
              { key: "site_name", label: "Site" },
              { key: "incident_occurrence_date", label: "Date" },
              { key: "incident_category_name", label: "Category" },
              { key: "incident_level_name", label: "Level" },
              { key: "incident_status_raw", label: "Status" },
              { key: "incident_description", label: "Description" },
              { key: "incident_rca_text", label: "RCA" },
            ];
            const getLevelBadgeClass = (level: string) => {
              if (!level) return "bg-gray-100 text-gray-600";
              if (level.includes("High") || level.includes("Extreme")) return "bg-red-100 text-red-700";
              if (level.includes("Medium") || level.includes("Moderate")) return "bg-yellow-100 text-yellow-700";
              if (level.includes("Low")) return "bg-green-100 text-green-700";
              return "bg-gray-100 text-gray-600";
            };
            const getStatusBadgeClass = (status: string) => {
              if (!status) return "bg-gray-100 text-gray-600";
              const s = status.toLowerCase();
              if (s === "open") return "bg-blue-100 text-blue-700";
              if (s === "closed") return "bg-green-100 text-green-700";
              if (s.includes("observation") || s.includes("investigation")) return "bg-yellow-100 text-yellow-700";
              return "bg-gray-100 text-gray-600";
            };
            const rcaTableRows = rcaRows.slice(0, 20).map((row, idx) => ({ ...row, sr_no: idx + 1 }));
            const rcaCell = (row: any, key: string) => {
              const val = row[key] ?? null;
              if (key === "sr_no") return <span className="text-[rgba(26,26,24,0.48)]">{val}</span>;
              if (!val) return <span className="text-[rgba(26,26,24,0.48)]">-</span>;
              if (key === "incident_level_name") {
                return <span className={`inline-block rounded-full px-2 py-0.5 text-xs font-medium ${getLevelBadgeClass(val)}`}>{val}</span>;
              }
              if (key === "incident_status_raw") {
                return (
                  <span className={`inline-block rounded-full px-2 py-0.5 text-xs font-medium ${getStatusBadgeClass(val)}`}>
                    {val.replace(/_/g, " ").replace(/\b\w/g, (ch: string) => ch.toUpperCase())}
                  </span>
                );
              }
              if (["incident_description", "incident_rca_text"].includes(key)) {
                return <span title={val} className="block max-w-[180px] truncate">{val}</span>;
              }
              return val;
            };
            return (
              <AnalyticsCard
                title="RCA Data"
                subtitle={
                  rcaRows.length > 20
                    ? `Showing first 20 of ${rcaRows.length} records`
                    : `${rcaRows.length} record${rcaRows.length === 1 ? "" : "s"}`
                }
                className="h-full"
              >
                <AnalyticsTable
                  data={rcaTableRows}
                  columns={[{ key: "sr_no", label: "Sr." }, ...RCA_COLS]}
                  storageKey="executive-rca-data-table"
                  renderCell={rcaCell}
                  emptyMessage="No RCA data found."
                  pagination={false}
                />
              </AnalyticsCard>
            );
          }
          case "body_injury_chart": {
            const startDate = dateRange?.from
              ? dateRange.from.toISOString().split("T")[0]
              : undefined;
            const endDate = dateRange?.to
              ? dateRange.to.toISOString().split("T")[0]
              : undefined;
            return (
              <BodyInjuryChartCard
                startDate={startDate}
                endDate={endDate}
                siteIds={activeSiteIds}
              />
            );
          }
          case "safety_metrics":
            return (
              <IncidentSafetyMetricsCard data={rawData} loading={rawData == null} />
            );
          case "cause_wise_incidents": {
            // Unlike top_categories/status_summary, this endpoint's `response` is
            // an array of { name, y } pairs (name can be null for "uncategorized"),
            // not a flat { category: count } object — buildIncidentPieData expects
            // the latter, so it's mapped directly here instead.
            const causeRows: { name: string | null; y: number }[] = Array.isArray(rawData?.response)
              ? rawData.response
              : [];
            const causeData = causeRows
              .filter((row) => typeof row?.y === "number" && row.y > 0)
              .map((row, i) => ({
                name: row.name && row.name.trim() !== "" ? row.name : "Uncategorized",
                value: row.y,
                color: PIE_COLORS_INC[i % PIE_COLORS_INC.length],
              }));
            return (
              <AssetAnalyticsCard
                title="Primary Root Cause Category"
                type="categoryWise"
                data={causeData}
                dateRange={defaultRange}
                info="Incidents grouped by primary root cause category"
                onDownload={async () => {
                  if (!dateRange?.from || !dateRange?.to) return;
                  try {
                    await incidentAnalyticsAPI.downloadCauseWiseIncidents(dateRange.from, dateRange.to, activeSiteIds);
                    toast.success("Downloaded successfully");
                  } catch {
                    toast.error("Failed to download");
                  }
                }}
              />
            );
          }
          default:
            return null;
        }
      }

      case "escalation_management": {
        const ESC_COLORS = ["#5A4BE0", "#2F6FE0", "#12A150", "rgba(90,75,224,.5)", "rgba(47,111,224,.5)", "rgba(18,161,80,.5)", "rgba(26,26,24,.28)"];

        const defaultRange = assetDateRange || {
          startDate: new Date(new Date().setFullYear(new Date().getFullYear() - 1)),
          endDate: new Date(),
        };

        // escalation_kpis/zone_wise/category_wise haven't been hit against a live
        // backend from this environment. Incident's cause_wise_incidents (a sibling
        // "_dashboard" pie/category endpoint, confirmed live) returns `response` as
        // an array of { name, y } pairs rather than a flat { key: count } object, so
        // that shape is tried first here too, falling back to a flat object.
        const buildEscalationRows = (raw: any): { name: string; value: number }[] => {
          const respVal = raw?.response ?? raw;
          if (Array.isArray(respVal)) {
            return respVal
              .filter((row: any) => typeof row?.y === "number" && row.y > 0)
              .map((row: any) => ({
                name: row.name && String(row.name).trim() !== "" ? String(row.name) : "Uncategorized",
                value: row.y,
              }));
          }
          if (respVal && typeof respVal === "object") {
            return Object.entries(respVal)
              .filter(([, v]) => typeof v === "number" && (v as number) > 0)
              .map(([key, v]) => ({
                name: key.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase()),
                value: v as number,
              }));
          }
          return [];
        };

        switch (analytic.endpoint) {
          case "escalation_kpis":
            return <EscalationKpiCard data={rawData} loading={rawData == null} />;
          case "zone_wise":
            return (
              <AssetAnalyticsCard
                title="Zone Escalations"
                type="groupWise"
                data={buildEscalationRows(rawData)}
                dateRange={defaultRange}
                info="Escalations grouped by zone"
                onDownload={async () => {
                  if (!dateRange?.from || !dateRange?.to) return;
                  try {
                    await escalationAnalyticsAPI.downloadZoneWise(dateRange.from, dateRange.to, activeSiteIds);
                    toast.success("Downloaded successfully");
                  } catch {
                    toast.error("Failed to download");
                  }
                }}
              />
            );
          case "category_wise": {
            const categoryData = buildEscalationRows(rawData).map((d, i) => ({
              ...d,
              color: ESC_COLORS[i % ESC_COLORS.length],
            }));
            return (
              <AssetAnalyticsCard
                title="Category Wise Executive Escalations"
                type="categoryWise"
                data={categoryData}
                dateRange={defaultRange}
                info="Executive escalations grouped by category"
                onDownload={async () => {
                  if (!dateRange?.from || !dateRange?.to) return;
                  try {
                    await escalationAnalyticsAPI.downloadCategoryWise(dateRange.from, dateRange.to, activeSiteIds);
                    toast.success("Downloaded successfully");
                  } catch {
                    toast.error("Failed to download");
                  }
                }}
              />
            );
          }
          case "service_partner_evaluation":
            return <ServicePartnerEvaluationCard data={rawData} />;
          default:
            return null;
        }
      }

      default:
        return null;
    }
  };

  // Grid geometry from the ResponsiveGridLayout below: rowHeight 48, vertical margin 12.
  const ROW_H = 48;
  const ROW_GAP = 12;

  const effectiveLayouts = React.useMemo(() => {
    const saved = layouts || [];
    // A selected card with no saved layout (e.g. the derived Ticket Type Wise card appearing for
    // a selection restored from localStorage) would otherwise fall back to react-grid-layout's
    // 1x1 default — give it a full-width slot below the existing cards instead.
    const missing = (selectedAnalytics || []).filter((a) => !saved.some((l) => l.i === a.id));
    let base = saved;
    if (missing.length > 0) {
      // The Ticket Type Wise card leads the grid; anything else missing goes below the existing cards.
      const leading = missing.filter((a) => a.id === TICKET_TYPE_WISE_ID);
      const trailing = missing.filter((a) => a.id !== TICKET_TYPE_WISE_ID);
      const leadH = leading.length ? 8 : 0;
      let nextY = (saved.length > 0 ? Math.max(...saved.map((l) => l.y + l.h)) : 0) + leadH;
      base = [
        ...leading.map((a) => ({ i: a.id, x: 0, y: 0, w: 12, h: 8, minW: 4, minH: 6 })),
        ...saved.map((l) => (leadH ? { ...l, y: l.y + leadH } : l)),
        ...trailing.map((a) => {
          const item = a.metric
            ? { i: a.id, x: (ASSET_STAT_TILES.findIndex((t) => t.key === a.metric) % 3) * 4, y: nextY, w: 4, h: 2, minW: 2, minH: 2 }
            : { i: a.id, x: 0, y: nextY, w: 12, h: 8, minW: 4, minH: 6 };
          nextY += a.metric ? 0 : item.h;
          return item;
        }),
      ];
    }
    if (!Object.keys(insightHeights).length) return base;
    return base.map((item) => {
      const px = insightHeights[item.i];
      if (!px) return item;
      const extraRows = Math.ceil((px + ROW_GAP) / (ROW_H + ROW_GAP));
      return { ...item, h: item.h + extraRows };
    });
  }, [layouts, selectedAnalytics, insightHeights]);

  return (
    <>
      <style>
        {`
          /* Grid Layout Item Styles */
          .react-grid-layout {
            background: transparent;
          }
          
          .react-grid-item {
            overflow: visible !important;
            background: transparent !important;
            border-radius: 0;
            box-shadow: none;
            padding: 0;
            transition: box-shadow 0.3s ease;
          }
          
          /* Resize grip: a small hairline corner tick sitting on the card's own bottom-right corner
             (same as the revamp dashboard). The card fills its grid cell, see below. */
          .react-grid-item > .react-resizable-handle {
            position: absolute;
            width: 12px;
            height: 12px;
            right: 1px;
            bottom: 1px;
            padding: 0;
            cursor: se-resize;
            z-index: 15;
            background: none;
            background-image: none;
          }

          .react-grid-item > .react-resizable-handle::after {
            content: "";
            position: absolute;
            right: 2px;
            bottom: 2px;
            width: 6px;
            height: 6px;
            border-right: 1px solid rgba(26, 26, 24, 0.45);
            border-bottom: 1px solid rgba(26, 26, 24, 0.45);
            opacity: 1;
          }

          .react-grid-item:hover > .react-resizable-handle::after {
            border-right-color: rgba(26, 26, 24, 0.85);
            border-bottom-color: rgba(26, 26, 24, 0.85);
          }

          /* Card wrapper - allows resize to work properly */
          .analytics-card-wrapper {
            height: 100%;
            overflow: hidden;
            border-radius: 16px;
            box-shadow: none;
            background: transparent;
            display: flex;
            flex-direction: column;
          }
          
          /* Make the card fill the whole grid cell so the resize grip sits on the card itself,
             not in empty space below it: wrapper > loader > scroll box > content > card. */
          .analytics-card-wrapper > div > .flex-1 { display: flex; flex-direction: column; min-height: 0; }
          .analytics-card-wrapper .analytics-card-content { display: flex; flex-direction: column; flex: 1 1 auto; min-height: 0; }
          .analytics-card-wrapper .analytics-card-content > * { flex: 1 1 auto; }
          .analytics-card-wrapper .analytics-card-content > .an-card { min-height: 100%; }
          /* Cards sit inside a varying number of wrapper divs (the drag-and-drop wrapper etc.). Every
             element on the path from the content box down to a card becomes a stretching column, so the
             card always fills the cell whatever its nesting. */
          .analytics-card-wrapper .analytics-card-content :is(div):has(.an-card):not(.an-card) {
            display: flex; flex-direction: column; flex: 1 1 auto; min-height: 0;
          }
          .analytics-card-wrapper .analytics-card-content .an-card { flex: 1 1 auto; min-height: 100%; }

          /* Card content - scales with resize */
          .analytics-card-content {
            flex: 1;
            overflow: auto;
            min-height: 0;
          }

          /* Keep each card's own download control to the left of the Add to Dashboard button (top-right) */
          .analytics-card-wrapper svg.lucide-download:not(button svg):not(.tile-download),
          .analytics-card-wrapper button:has(svg.lucide-download) {
            margin-right: 1.75rem;
          }

          /* Placeholder styling for resize */
          .react-grid-placeholder {
            background: #e5e7eb !important;
            opacity: 0.5 !important;
            border-radius: 16px;
            border: 2px dashed #999 !important;
            z-index: 2;
            -webkit-user-select: none;
            -moz-user-select: none;
            -ms-user-select: none;
            -o-user-select: none;
            user-select: none;
          }

          /* Card specific styles */
          [data-lov-name="Card"].bg-card,
          .bg-card {
            height: 100% !important;
            box-shadow: none !important;
            border-radius: 16px;
          }
          
          .bg-card.coverage-card {
            height: 100% !important;
            max-height: none !important;
            box-shadow: none !important;
          }

          [data-lov-name="CardContent"].p-6.pt-0,
          .bg-card .p-6.pt-0 {
            height: auto !important;
            overflow-y: auto !important;
          }
          
          .tracking-tight {
            color: #1A1A18;
            font-weight: 600;
          }
          
          .bg-card svg,
          .cursor-grab svg {
            color: #000000 !important;
          }

          .bg-card button {
            border: none !important;
          }

          .bg-card button svg {
            color: #000000 !important;
          }

          h1, h2, h3, h4, h5, h6 {
            color: #000000 !important;
          }
        `}
      </style>
      <div className="flex min-h-screen bg-[#FDFDFB]">
        {/* Sidebar */}

        {/* Main Content */}
        <div className="flex-1">
          {/* Header Section */}
          <div className="bg-white border-b border-analytics-border">
            <DashboardHeader />
          </div>

          {/* Page Title Section */}

          {/* Filter Controls Section */}
          <div className="px-6 pb-2 pt-5">
            <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
              <h1 className="text-[20px] font-semibold leading-tight text-[#1A1A18]">
                {location.pathname === "/dashboard-executive"
                  ? "Executive Dashboard View"
                  : "Dashboard View"}
              </h1>
              <div className="flex flex-wrap items-center gap-3 md:justify-end">
                <Select
                  value={selectedSite}
                  onValueChange={handleSiteChange}
                  disabled={sitesLoading}
                >
                  <SelectTrigger className="h-10 w-[200px] rounded-xl border border-[rgba(26,26,24,0.09)] bg-white px-4 text-[13px] font-medium text-[#1A1A18] hover:bg-[#F7F6F2]">
                    <SelectValue placeholder="Select Site" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Sites</SelectItem>
                    {allowedSites.map((site) => (
                      <SelectItem key={site.id} value={String(site.id)}>
                        {site.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <ExecutiveDateRangeFilter
                  dateRange={dateRange}
                  onDateRangeChange={handleDateRangeChange}
                />
                <UnifiedAnalyticsSelector
                  selectedAnalytics={collapseAssetStats(selectedAnalytics)}
                  onSelectionChange={handleAnalyticsSelectionChange}
                />
              </div>
            </div>
          </div>

          {/* Build Dashboard / My Dashboard */}
          <Tabs value={dashboardTab} onValueChange={(v) => setDashboardTab(v as "build" | "my-dashboard")}>
            <div className="px-6 pt-3">
              <TabsList className="inline-flex h-auto w-fit gap-0.5 rounded-xl border-0 bg-[rgba(26,26,24,0.055)] p-[3px]">
                <TabsTrigger
                  value="my-dashboard"
                  className="flex items-center gap-2 rounded-[10px] border-none px-4 py-2 text-[13px] font-medium data-[state=active]:bg-white data-[state=active]:font-semibold data-[state=active]:text-[#1A1A18] data-[state=active]:shadow-[0_1px_2px_rgba(26,26,24,0.12)] data-[state=inactive]:bg-transparent data-[state=inactive]:text-[rgba(26,26,24,0.55)]"
                >
                  <LayoutDashboard className="h-4 w-4" />
                  My Dashboard
                  {myDashboardCards.length > 0 && (
                    <span className="ml-1 rounded-full bg-[rgba(26,26,24,0.08)] px-1.5 py-0.5 text-xs text-[#1A1A18]">
                      {myDashboardCards.length}
                    </span>
                  )}
                </TabsTrigger>
                <TabsTrigger
                  value="build"
                  className="flex items-center gap-2 rounded-[10px] border-none px-4 py-2 text-[13px] font-medium data-[state=active]:bg-white data-[state=active]:font-semibold data-[state=active]:text-[#1A1A18] data-[state=active]:shadow-[0_1px_2px_rgba(26,26,24,0.12)] data-[state=inactive]:bg-transparent data-[state=inactive]:text-[rgba(26,26,24,0.55)]"
                >
                  Dashboard
                </TabsTrigger>
              </TabsList>
            </div>

            {/* Summary Stats */}
            <TabsContent value="build" className="mt-0">
              <div className="p-6">
                {/* Asset Summary Stats Row */}
                {summaryStats.totalAssets > 0 && (
                  <AnalyticsKpiGrid>
                    <AnalyticsKpiCard
                      label="Total Assets"
                      value={summaryStats.totalAssets}
                      icon={<Package className="h-[18px] w-[18px]" />}
                    />
                  </AnalyticsKpiGrid>
                )}

                <div className="grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1fr)_auto]">
                  {/* Main Content Area */}
                  <div className="min-w-0">
                    {selectedAnalytics.length === 0 ? (
                      <div className="an-card items-center p-8 text-center">
                        <div className="flex flex-col items-center gap-4">
                          <BarChart3 className="h-12 w-12 text-[rgba(26,26,24,0.28)]" />
                          <div>
                            <h3 className="mb-2 text-[14px] font-semibold text-[#1A1A18]">
                              No Analytics Selected
                            </h3>
                            <p className="mb-4 text-[12px] text-[rgba(26,26,24,0.48)]">
                              Select analytics from different modules to start viewing
                              your dashboard
                            </p>
                            <Button
                              onClick={() => {
                                const selector = document.querySelector(
                                  "[data-analytics-selector]"
                                ) as HTMLButtonElement;
                                selector?.click();
                              }}
                              variant="ghost"
                              className="h-10 rounded-xl bg-[#1A1A18] px-4 text-[13px] font-medium text-white hover:bg-[#1A1A18]/90 hover:text-white"
                            >
                              Select Analytics
                            </Button>
                          </div>
                        </div>
                      </div>
                    ) : (
                      <div className="relative w-full">
                        <ResponsiveGridLayout
                          className="layout"
                          layouts={{ lg: effectiveLayouts }}
                          onLayoutChange={(layout) => handleLayoutChange(layout)}
                          onDragStop={(layout) => persistLayout(layout)}
                          onResizeStop={(layout) => persistLayout(layout)}
                          breakpoints={{ lg: 1200, md: 996, sm: 768, xs: 480, xxs: 0 }}
                          cols={{ lg: 12, md: 12, sm: 12, xs: 12, xxs: 12 }}
                          rowHeight={48}
                          margin={[12, 12]}
                          resizeHandles={["se"]}
                          containerPadding={[0, 0]}
                          compactType="vertical"
                          isDraggable={true}
                          isResizable={true}
                        >
                          {/* Analytics Cards */}
                          {chartOrder.map((chartId) => {
                            const analytic = selectedAnalytics.find(
                              (a) => a.id === chartId
                            );
                            if (!analytic) return null;

                            const perCardLoading =
                              analytic.module !== "patrolling" &&
                              !!loadingMap?.[analytic.module]?.[analytic.endpoint];
                            const layoutItem = effectiveLayouts.find(
                              (l) => l.i === analytic.id
                            );

                            return (
                              <div key={analytic.id} className="analytics-card-wrapper relative overflow-visible">
                                <AddToDashboardButton
                                  chartId={`${myDashboardChartPrefix}${analytic.id}`}
                                  moduleKey={analytic.module}
                                  subTab={analytic.endpoint}
                                  label={analytic.title}
                                  height={String(layoutItem?.h ?? 8)}
                                  width={String(layoutItem?.w ?? 12)}
                                  position={`${layoutItem?.x ?? 0},${layoutItem?.y ?? 0}`}
                                  className="top-3 right-3 h-8 w-8 rounded-lg border-transparent bg-transparent text-[rgba(26,26,24,0.48)] shadow-none hover:border-transparent hover:bg-[#F5F4F0] hover:text-[#1A1A18]"
                                />
                                <SectionLoader loading={perCardLoading} className="flex-1">
                                  <div className="analytics-card-content">
                                    {renderAnalyticsCard(analytic)}
                                  </div>
                                </SectionLoader>
                                {/* Mounted AFTER the chart on purpose: the collapsible
                                    findings panel renders in normal flow below it, while
                                    its toggle is absolutely positioned onto the heading
                                    row beside the "+". `endpoint` IS the chart_code the
                                    backend catalogue is keyed on — `id` is a chartId and
                                    matches nothing. */}
                                {/* AI Insights disabled for now — re-enable by uncommenting this block and the import.
                                <ChartAiInsights
                                  chartCode={analytic.endpoint}
                                  chartId={analytic.id}
                                  siteIds={insightScope.siteIds}
                                  fromDate={insightScope.fromDate}
                                  toDate={insightScope.toDate}
                                  onHeightChange={handleInsightHeight}
                                />
                                */}
                              </div>
                            );
                          })}
                        </ResponsiveGridLayout>
                      </div>
                    )}

                  </div>

                  {/* Recent Updates Sidebar - Always Visible */}
                  <div className="flex-shrink-0 self-stretch xl:justify-self-end">
                    <RecentUpdatedSidebar />
                  </div>
                </div>
              </div>
            </TabsContent>

            <TabsContent value="my-dashboard" className="mt-0">
              <div className="p-6">
                <div className="flex items-center justify-between mb-4">
                  <p className="text-[12px] text-[rgba(26,26,24,0.48)]">
                    Cards you've added from Build Dashboard, in one place.
                  </p>
                  <Button
                    onClick={handleSaveMyDashboard}
                    disabled={isSavingMyDashboard || myDashboardCards.length === 0}
                    className="flex h-10 items-center gap-2 rounded-xl bg-[#1A1A18] px-4 text-[13px] font-medium text-white hover:bg-[#1A1A18]/90"
                  >
                    {isSavingMyDashboard ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <Save className="w-4 h-4" />
                    )}
                    Save Dashboard
                  </Button>
                </div>

                <div className="grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1fr)_auto]">
                  <div className="min-w-0">
                    {myDashboardCards.length === 0 ? (
                      <div className="an-card items-center p-8 text-center">
                        <div className="flex flex-col items-center gap-4">
                          <LayoutDashboard className="h-12 w-12 text-[rgba(26,26,24,0.28)]" />
                          <div>
                            <h3 className="mb-2 text-[14px] font-semibold text-[#1A1A18]">
                              No cards on My Dashboard yet
                            </h3>
                            <p className="mb-4 text-[12px] text-[rgba(26,26,24,0.48)]">
                              Click the + on any card in Build Dashboard to pin it here.
                            </p>
                            <Button
                              onClick={() => setDashboardTab("build")}
                              variant="ghost"
                              className="h-10 rounded-xl bg-[#1A1A18] px-4 text-[13px] font-medium text-white hover:bg-[#1A1A18]/90 hover:text-white"
                            >
                              Go to Build Dashboard
                            </Button>
                          </div>
                        </div>
                      </div>
                    ) : (
                      <div className="relative w-full">
                        <ResponsiveGridLayout
                          className="layout"
                          layouts={{ lg: myDashboardLayout }}
                          onDragStop={handleMyDashboardLayoutPersist}
                          onResizeStop={handleMyDashboardLayoutPersist}
                          breakpoints={{ lg: 1200, md: 996, sm: 768, xs: 480, xxs: 0 }}
                          cols={{ lg: 12, md: 12, sm: 12, xs: 12, xxs: 12 }}
                          rowHeight={48}
                          margin={[12, 12]}
                          resizeHandles={["se"]}
                          containerPadding={[0, 0]}
                          compactType="vertical"
                          isDraggable={true}
                          isResizable={true}
                        >
                          {myDashboardCards.map((card) => {
                            const analytic = pinnedAnalytics.find(
                              (a) => a.id === card.chartId
                            );
                            if (!analytic) return null;

                            const perCardLoading =
                              analytic.module !== "patrolling" &&
                              !!loadingMap?.[analytic.module]?.[analytic.endpoint];

                            return (
                              <div key={card.chartId} className="analytics-card-wrapper relative overflow-visible">
                                <AddToDashboardButton
                                  chartId={card.chartId}
                                  moduleKey={card.moduleKey}
                                  subTab={card.subTab}
                                  label={card.label}
                                  height={card.height}
                                  width={card.width}
                                  position={card.position}
                                  className="top-3 right-3 h-8 w-8 rounded-lg border-transparent bg-transparent text-[rgba(26,26,24,0.48)] shadow-none hover:border-transparent hover:bg-[#F5F4F0] hover:text-[#1A1A18]"
                                />
                                <SectionLoader loading={perCardLoading} className="flex-1">
                                  <div className="analytics-card-content">
                                    {renderAnalyticsCard(analytic)}
                                  </div>
                                </SectionLoader>
                                {/* Mounted AFTER the chart on purpose: the collapsible
                                    findings panel renders in normal flow below it, while
                                    its toggle is absolutely positioned onto the heading
                                    row beside the "+". `endpoint` IS the chart_code the
                                    backend catalogue is keyed on — `id` is a chartId and
                                    matches nothing. */}
                                {/* AI Insights disabled for now — re-enable by uncommenting this block and the import.
                                <ChartAiInsights
                                  chartCode={analytic.endpoint}
                                  chartId={analytic.id}
                                  siteIds={insightScope.siteIds}
                                  fromDate={insightScope.fromDate}
                                  toDate={insightScope.toDate}
                                  onHeightChange={handleInsightHeight}
                                />
                                */}
                              </div>
                            );
                          })}
                        </ResponsiveGridLayout>
                      </div>
                    )}
                  </div>

                  <div className="flex-shrink-0 self-stretch xl:justify-self-end">
                    <RecentUpdatedSidebar />
                  </div>
                </div>
              </div>
            </TabsContent>
          </Tabs>
        </div>
      </div>

      {/* AI Assistant Widget */}
      {location.pathname === "/dashboard" || location.pathname === "/dashboard-executive" ? (
        <DashboardAIAssistant />
      ) : (
        <AIAssistantWidget />
      )}

      {/* Natural-language querying of the data behind this dashboard.
          Bottom-LEFT so it does not collide with DashboardAIAssistant (bottom-right).
          Executive dashboard only — it is scoped to the ED schema reference files. */}
      {isExecutiveDashboard && (
        <AiAssistantChat
          siteIds={
            activeSiteIds
              ? activeSiteIds.split(",").map((s) => s.trim()).filter(Boolean)
              : []
          }
          fromDate={dateRange?.from ? formatDate(dateRange.from, "yyyy-MM-dd") : undefined}
          toDate={dateRange?.to ? formatDate(dateRange.to, "yyyy-MM-dd") : undefined}
        />
      )}
    </>
  );
};
