import { isValidElement, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import GridLayout, { Responsive, WidthProvider } from "react-grid-layout";
import { useAutoFitGrid, fromFine, FINE_ROW_HEIGHT } from "@/hooks/useAutoFitGrid";
import {
  RefreshCw,
  Wrench,
  HardHat,
  Wallet,
  Users,
  Zap,
  Lock,
  Star,
  Store,
  Database,
  SlidersHorizontal,
  Home,
  LogOut,
  Calculator,
  ChevronDown,
  ChevronsUpDown,
  RotateCcw,
  Lightbulb,
  X,
  Loader2,
  AlertTriangle,
  Search,
  LayoutDashboard,
  Building2,
  Save,
  type LucideIcon,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { PeriodCalendarPopover, type PeriodMode } from "@/components/dashboard/PeriodCalendarPopover";
import "@/styles/veda-dashboard.css";
import {
  PieChartCard,
  BarChartCard,
  ComboBarLineChartCard,
  StatHeroCard,
  FilterPillBar,
  DataTableCard,
  TableBadge,
  TrendLabel,
  TicketHeatmapCard,
  StatListCard,
  GaugeChartCard,
  HighlightStatCard,
  AreaTrendChartCard,
  MultiAreaTrendChartCard,
  StatusSummaryCard,
  ProgressListCard,
  MultiLineTrendChartCard,
  type DataTableColumn,
  type TableBadgeTone,
} from "@/components/charts";
import type { AttendanceDepartmentRow, SurveyOverviewQuestion, SurveyCsatPeriod, SurveyCsatBreakdownRow, SurveyTrendPoint } from "@/services/fmDashboardAPI";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ResponseHeatmapCard } from "@/components/charts/ResponseHeatmapCard";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { toast } from "@/components/ui/sonner";
import { VEDA_PALETTE, VEDA_COLORS, VEDA_CSS_VARS, VEDA_PIE_PROPS, getVedaColor } from "@/styles/vedaTheme";
import { SafetyPanel } from "@/components/dashboard/SafetyPanel";
import { FinancePanel } from "@/components/dashboard/FinancePanel";
import { CrmPanel } from "@/components/dashboard/CrmPanel";
import { TransitioningPanel } from "@/components/dashboard/TransitioningPanel";
import { OverviewPanel } from "@/components/dashboard/OverviewPanel";
import { UtilityPanel } from "@/components/dashboard/UtilityPanel";
import { SecurityPanel } from "@/components/dashboard/SecurityPanel";
import { VasPanel } from "@/components/dashboard/VasPanel";
import { AddToDashboardButton } from "@/components/dashboard/AddToDashboardButton";
import { useMyDashboardStore } from "@/stores/myDashboardStore";
import { formatChartLabel } from "@/utils/formatChartLabel";
import { getUser, clearAuth, logoutUser } from "@/utils/auth";
import { permissionService } from "@/services/permissionService";
import { useNavigate } from "react-router-dom";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  fetchDashboardLayouts,
  createDashboardLayout,
  updateDashboardLayout,
  deleteDashboardLayout,
} from "@/services/dashboardLayoutAPI";
import { fetchAllowedSites } from "@/services/sitesAPI";
import {
  useTicketsDashboardData,
  useAssetsDashboardData,
  useAuditDashboardData,
  useAmcDashboardData,
  useChecklistsDashboardData,
  useInventoryDashboardData,
  useWasteDashboardData,
  useAttendanceDashboardData,
  useSurveyDashboardData,
  useVendorDashboardData,
  usePermitsDashboardData,
  useIncidentsDashboardData,
  useCrmDashboardData,
  useFinanceDashboardData,
  useSecurityDashboardData,
  useUtilityDashboardData,
  useVasDashboardData,
} from "@/hooks/useFmDashboardData";

const ResponsiveGridLayout = WidthProvider(Responsive);
const TICKETS_GRID_STORAGE_KEY = "revampTicketsGridLayout-v3";

const DEFAULT_TICKETS_LAYOUT: GridLayout.Layout[] = [
  { i: "hero-sla", x: 0, y: 0, w: 4, h: 3, minW: 3, minH: 3 },
  { i: "hero-customer", x: 4, y: 0, w: 4, h: 3, minW: 3, minH: 3 },
  { i: "hero-internal", x: 8, y: 0, w: 4, h: 3, minW: 3, minH: 3 },
  { i: "ticket-pool", x: 0, y: 3, w: 12, h: 7, minW: 4, minH: 4 },
  { i: "category-bar", x: 0, y: 10, w: 12, h: 7, minW: 4, minH: 4 },
  { i: "category-table", x: 0, y: 17, w: 12, h: 7, minW: 4, minH: 4 },
  { i: "reply-resolution", x: 0, y: 24, w: 6, h: 7, minW: 3, minH: 4 },
  { i: "sla-breach", x: 6, y: 24, w: 6, h: 7, minW: 3, minH: 4 },
  { i: "resolved-age", x: 0, y: 31, w: 6, h: 6, minW: 3, minH: 3 },
  { i: "unresolved-age", x: 6, y: 31, w: 6, h: 6, minW: 3, minH: 3 },
  { i: "ticket-heatmap", x: 0, y: 37, w: 12, h: 8, minW: 6, minH: 5 },
  { i: "tech-workload", x: 0, y: 45, w: 12, h: 6, minW: 6, minH: 4 },
  { i: "golden-open", x: 0, y: 51, w: 3, h: 3, minW: 2, minH: 3 },
  { i: "redflag-open", x: 3, y: 51, w: 3, h: 3, minW: 2, minH: 3 },
  { i: "golden-age", x: 6, y: 51, w: 3, h: 3, minW: 2, minH: 3 },
  { i: "sitewide-age", x: 9, y: 51, w: 3, h: 3, minW: 2, minH: 3 },
  { i: "golden-redflag-chart", x: 0, y: 54, w: 12, h: 6, minW: 6, minH: 4 },
  { i: "golden-aged-table", x: 0, y: 60, w: 12, h: 5, minW: 6, minH: 4 },
  { i: "godrej-distress", x: 0, y: 65, w: 12, h: 4, minW: 6, minH: 3 },
  { i: "by-user", x: 0, y: 69, w: 4, h: 5, minW: 3, minH: 4 },
  { i: "by-dept", x: 4, y: 69, w: 4, h: 5, minW: 3, minH: 4 },
  { i: "by-tenant", x: 8, y: 69, w: 4, h: 5, minW: 3, minH: 4 },
  { i: "location-volume", x: 0, y: 74, w: 12, h: 5, minW: 6, minH: 4 },
  { i: "csat", x: 0, y: 79, w: 6, h: 3, minW: 3, minH: 3 },
  { i: "escalation", x: 6, y: 79, w: 6, h: 3, minW: 3, minH: 3 },
  { i: "source-origin", x: 0, y: 82, w: 12, h: 5, minW: 6, minH: 4 },
  { i: "repeat-complaints", x: 0, y: 87, w: 12, h: 5, minW: 6, minH: 4 },
  { i: "asset-linked-tickets", x: 0, y: 92, w: 12, h: 4, minW: 6, minH: 3 },
  { i: "smart-insights", x: 0, y: 96, w: 12, h: 7, minW: 6, minH: 5 },
  { i: "peak-hours", x: 0, y: 103, w: 12, h: 5, minW: 6, minH: 4 },

  // Maintenance › Assets
  { i: "assets-section-label", x: 0, y: 108, w: 12, h: 1, minW: 6, minH: 1 },
  { i: "asset-hero-total", x: 0, y: 109, w: 2, h: 3, minW: 2, minH: 3 },
  { i: "asset-hero-good", x: 2, y: 109, w: 2, h: 3, minW: 2, minH: 3 },
  { i: "asset-hero-fair", x: 4, y: 109, w: 2, h: 3, minW: 2, minH: 3 },
  { i: "asset-hero-bad", x: 6, y: 109, w: 2, h: 3, minW: 2, minH: 3 },
  { i: "asset-hero-health", x: 8, y: 109, w: 2, h: 3, minW: 2, minH: 3 },
  { i: "asset-hero-replacement", x: 10, y: 109, w: 2, h: 3, minW: 2, minH: 3 },
  { i: "asset-health-card", x: 0, y: 112, w: 12, h: 7, minW: 6, minH: 5 },
  { i: "asset-breakdown-gauge", x: 0, y: 119, w: 12, h: 6, minW: 6, minH: 4 },
  // { i: "asset-value-risk", x: 6, y: 119, w: 6, h: 6, minW: 3, minH: 4 },
  { i: "asset-critical-noncritical", x: 0, y: 125, w: 6, h: 6, minW: 3, minH: 4 },
  { i: "asset-repeat-breakdowns", x: 6, y: 125, w: 6, h: 6, minW: 3, minH: 4 },
  // { i: "asset-breakdown-allocation", x: 0, y: 131, w: 6, h: 6, minW: 3, minH: 4 },
  { i: "asset-category-breakdown", x: 0, y: 131, w: 12, h: 6, minW: 6, minH: 4 },
  { i: "asset-lifecycle", x: 0, y: 137, w: 12, h: 7, minW: 6, minH: 5 },
  { i: "asset-amc-pair", x: 0, y: 144, w: 12, h: 5, minW: 6, minH: 4 },
  { i: "asset-mttr-pair", x: 0, y: 149, w: 12, h: 5, minW: 6, minH: 4 },
  { i: "asset-repair-cost-ratio", x: 0, y: 154, w: 6, h: 6, minW: 3, minH: 4 },
  { i: "asset-cost-by-category", x: 6, y: 154, w: 6, h: 6, minW: 3, minH: 4 },
  { i: "asset-high-maintenance", x: 0, y: 160, w: 6, h: 6, minW: 3, minH: 4 },
  { i: "asset-ownership-cost", x: 6, y: 160, w: 6, h: 6, minW: 3, minH: 4 },

  // Maintenance › Audit
  { i: "audit-section-label", x: 0, y: 166, w: 12, h: 1, minW: 6, minH: 1 },
  { i: "audit-open-observations", x: 0, y: 167, w: 2, h: 3, minW: 2, minH: 3 },
  { i: "audit-score", x: 2, y: 167, w: 2, h: 3, minW: 2, minH: 3 },
  { i: "audit-asset-completion-pct", x: 4, y: 167, w: 2, h: 3, minW: 2, minH: 3 },
  { i: "audit-missing-assets", x: 6, y: 167, w: 2, h: 3, minW: 2, minH: 3 },
  { i: "audit-missing-docs", x: 8, y: 167, w: 2, h: 3, minW: 2, minH: 3 },
  { i: "audit-qr-compliance", x: 10, y: 167, w: 2, h: 3, minW: 2, minH: 3 },
  { i: "audit-unauthorized-movement", x: 0, y: 176, w: 12, h: 5, minW: 6, minH: 4 },
  { i: "audit-status-overview", x: 0, y: 181, w: 12, h: 7, minW: 6, minH: 5 },
  { i: "audit-kpi-table", x: 0, y: 188, w: 12, h: 8, minW: 6, minH: 6 },
  { i: "audit-red-flags", x: 0, y: 196, w: 12, h: 10, minW: 6, minH: 6 },
  { i: "audit-insights", x: 0, y: 206, w: 12, h: 9, minW: 6, minH: 6 },
  { i: "audit-status-repository", x: 0, y: 215, w: 12, h: 7, minW: 6, minH: 5 },
  { i: "audit-completion-bar", x: 0, y: 222, w: 12, h: 6, minW: 6, minH: 4 },
  // { i: "audit-stalled", x: 0, y: 228, w: 12, h: 5, minW: 6, minH: 4 },
  { i: "audit-execution-concentration", x: 0, y: 228, w: 12, h: 4, minW: 6, minH: 3 },

  // Maintenance › AMC
  { i: "amc-section-label", x: 0, y: 237, w: 12, h: 1, minW: 6, minH: 1 },
  { i: "amc-health-card", x: 0, y: 238, w: 12, h: 7, minW: 6, minH: 5 },
  { i: "amc-discrepancy-banner", x: 0, y: 245, w: 12, h: 2, minW: 6, minH: 2 },
  { i: "amc-expiry-timeline", x: 0, y: 247, w: 12, h: 6, minW: 6, minH: 4 },
  { i: "amc-expiry-banner", x: 0, y: 253, w: 12, h: 2, minW: 6, minH: 2 },
  { i: "amc-urgency-criticality", x: 0, y: 255, w: 12, h: 6, minW: 6, minH: 4 },
  { i: "amc-vendor-concentration", x: 0, y: 261, w: 12, h: 6, minW: 6, minH: 4 },
  // { i: "amc-cost-at-risk", x: 0, y: 267, w: 12, h: 4, minW: 6, minH: 3 },
  { i: "amc-service-asset-split", x: 0, y: 271, w: 12, h: 6, minW: 6, minH: 4 },
  { i: "amc-critical-pending-pair", x: 0, y: 277, w: 12, h: 5, minW: 6, minH: 4 },
  { i: "amc-coverage-by-category", x: 0, y: 282, w: 12, h: 6, minW: 6, minH: 4 },
  { i: "amc-cost-trend", x: 0, y: 288, w: 12, h: 6, minW: 6, minH: 4 },

  // Maintenance › Checklists
  { i: "checklist-section-label", x: 0, y: 294, w: 12, h: 1, minW: 6, minH: 1 },
  { i: "checklist-inhouse-card", x: 0, y: 295, w: 6, h: 7, minW: 4, minH: 5 },
  { i: "checklist-oem-card", x: 6, y: 295, w: 6, h: 7, minW: 4, minH: 5 },
  { i: "checklist-type-breakdown", x: 0, y: 302, w: 12, h: 6, minW: 6, minH: 4 },
  { i: "checklist-skipped-items", x: 0, y: 308, w: 12, h: 5, minW: 6, minH: 4 },
  { i: "checklist-kpi-pair", x: 0, y: 313, w: 12, h: 4, minW: 6, minH: 3 },
  { i: "checklist-top10-completed", x: 0, y: 317, w: 12, h: 6, minW: 6, minH: 4 },
  { i: "checklist-sitewise-compliance", x: 0, y: 323, w: 12, h: 5, minW: 6, minH: 4 },
  { i: "checklist-monthly-trend", x: 0, y: 328, w: 12, h: 6, minW: 6, minH: 4 },
  // Hidden Checklist cards retained here for easy restoration:
  // { i: "checklist-red-flags", x: 0, y: 334, w: 12, h: 6, minW: 6, minH: 4 },
  // { i: "checklist-smart-insights", x: 0, y: 340, w: 12, h: 6, minW: 6, minH: 4 },
  // { i: "checklist-tenant-mismatch", x: 0, y: 346, w: 12, h: 4, minW: 6, minH: 3 },

  // Maintenance › Inventory
  { i: "inventory-section-label", x: 0, y: 334, w: 12, h: 1, minW: 6, minH: 1 },
  { i: "inventory-kpi-row", x: 0, y: 351, w: 12, h: 4, minW: 6, minH: 3 },
  { i: "inventory-urgent-restock", x: 0, y: 355, w: 12, h: 4, minW: 6, minH: 3 },
  { i: "inventory-type-breakdown", x: 0, y: 359, w: 12, h: 6, minW: 6, minH: 4 },
  { i: "inventory-health-score", x: 0, y: 365, w: 12, h: 3, minW: 6, minH: 3 },
  { i: "inventory-consumption-trend", x: 0, y: 368, w: 12, h: 6, minW: 6, minH: 4 },
  { i: "inventory-category-consumption", x: 0, y: 374, w: 12, h: 6, minW: 6, minH: 4 },

  // Maintenance › Waste
  { i: "waste-section-label", x: 0, y: 393, w: 12, h: 1, minW: 6, minH: 1 },
  { i: "waste-kpi-row", x: 0, y: 394, w: 12, h: 4, minW: 6, minH: 3 },
  { i: "waste-breakdown", x: 0, y: 403, w: 6, h: 8, minW: 4, minH: 6 },
  { i: "waste-sustainability", x: 6, y: 403, w: 6, h: 8, minW: 4, minH: 6 },
  { i: "waste-weekly-trend-stale", x: 0, y: 411, w: 12, h: 4, minW: 6, minH: 3 },
  { i: "waste-records-table", x: 0, y: 415, w: 12, h: 8, minW: 6, minH: 6 },
  { i: "waste-handoff-banner", x: 0, y: 423, w: 12, h: 2, minW: 6, minH: 2 },

  // Maintenance › Attendance
  { i: "attendance-section-label", x: 0, y: 426, w: 12, h: 1, minW: 6, minH: 1 },
  { i: "attendance-card", x: 0, y: 427, w: 12, h: 6, minW: 6, minH: 4 },
  { i: "attendance-trend", x: 0, y: 433, w: 12, h: 5, minW: 6, minH: 4 },
  { i: "attendance-department-wise", x: 0, y: 438, w: 12, h: 5, minW: 6, minH: 4 },
  { i: "attendance-staffing-breach", x: 0, y: 443, w: 12, h: 6, minW: 6, minH: 4 },
  { i: "attendance-repeat-lateness", x: 0, y: 449, w: 12, h: 5, minW: 6, minH: 4 },

  // Maintenance › Survey
  { i: "survey-section-label", x: 0, y: 454, w: 12, h: 1, minW: 6, minH: 1 },
  { i: "survey-kpi-row", x: 0, y: 455, w: 12, h: 4, minW: 6, minH: 3 },
  { i: "survey-satisfaction-scale", x: 0, y: 459, w: 12, h: 4, minW: 6, minH: 3 },
  { i: "survey-response-by-category", x: 0, y: 463, w: 12, h: 6, minW: 6, minH: 4 },
  { i: "survey-weekly-csat-trend", x: 0, y: 469, w: 12, h: 5, minW: 6, minH: 4 },
  { i: "survey-weekly-breakdown-table", x: 0, y: 474, w: 12, h: 6, minW: 6, minH: 4 },
  { i: "survey-hourly-response", x: 0, y: 480, w: 12, h: 17, minW: 6, minH: 4 },

  // Maintenance › Vendor
  { i: "vendor-section-label", x: 0, y: 485, w: 12, h: 1, minW: 6, minH: 1 },
  { i: "vendor-kpi-row", x: 0, y: 486, w: 12, h: 11, minW: 6, minH: 6 },
  // { i: "vendor-repeat-requests", x: 0, y: 494, w: 12, h: 5, minW: 6, minH: 4 },
  { i: "vendor-response-time", x: 0, y: 497, w: 6, h: 7, minW: 4, minH: 5 },
  { i: "vendor-amc-status-table", x: 6, y: 497, w: 6, h: 7, minW: 4, minH: 5 },
  // { i: "vendor-health", x: 0, y: 506, w: 12, h: 6, minW: 6, minH: 4 },
  { i: "vendor-response-trend", x: 0, y: 504, w: 12, h: 6, minW: 6, minH: 4 },
  // { i: "vendor-expired-kyc", x: 0, y: 518, w: 12, h: 5, minW: 6, minH: 4 },
  { i: "vendor-data-hygiene-banner", x: 0, y: 510, w: 12, h: 2, minW: 6, minH: 2 },
  // { i: "vendor-missed-visits", x: 0, y: 525, w: 6, h: 7, minW: 4, minH: 5 },
  // { i: "vendor-contract-performance", x: 0, y: 532, w: 12, h: 8, minW: 6, minH: 5 },
  { i: "vendor-workflow-bottlenecks", x: 0, y: 512, w: 12, h: 7, minW: 6, minH: 5 },
];

const MAINTENANCE_LAYOUT_BY_KEY = new Map(DEFAULT_TICKETS_LAYOUT.map((l) => [l.i, l]));
// Safety's card keys aren't module-prefixed like Finance's ("fin-") and CRM's ("crm-") are —
// these are every prefix used across sohiItems/incidentsItems/permitsItems/emergencyItems in
// SafetyPanel.tsx. Kept in sync manually since that item list isn't reachable from this file.
const SAFETY_KEY_PREFIXES = ["sohi-", "inc-", "permit-", "emergency-"];

/**
 * Classifies a persisted `chart_code` (e.g. "fm-sla-breach", or a legacy unprefixed
 * "category-table") back into which module/panel it belongs to and its default layout, purely
 * from the key itself — used to rebuild My Dashboard cards fetched from /dashboard_layouts that
 * were never added locally in this browser (e.g. saved from another device/session). Returns
 * null for a key that doesn't match any known module, rather than guessing.
 */
function classifyChartCode(
  chartCode: string
): { moduleKey: string; key: string; defaultLayout?: GridLayout.Layout } | null {
  const key = chartCode.replace(/^fm-/, "");
  const maintenanceLayout = MAINTENANCE_LAYOUT_BY_KEY.get(key);
  if (maintenanceLayout) return { moduleKey: "maintenance", key, defaultLayout: maintenanceLayout };
  if (key.startsWith("fin-")) return { moduleKey: "finance", key };
  if (key.startsWith("crm-")) return { moduleKey: "crm", key };
  if (key.startsWith("tr-")) return { moduleKey: "transitioning", key };
  if (key.startsWith("ut-")) return { moduleKey: "utility", key };
  if (key.startsWith("sec-")) return { moduleKey: "security", key };
  if (key.startsWith("vas-")) return { moduleKey: "vas", key };
  if (SAFETY_KEY_PREFIXES.some((prefix) => key.startsWith(prefix))) return { moduleKey: "safety", key };
  return null;
}

function loadStoredLayout(): GridLayout.Layout[] | null {
  try {
    const raw = localStorage.getItem(TICKETS_GRID_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

// A saved layout can predate cards added later, or can have captured a
// transiently-collapsed size (e.g. react-grid-layout's w:1,h:1 fallback for an
// item missing from `layouts` at drag/resize time, persisted by mistake).
// Reconcile against the current default: use the stored position/size only
// when it isn't smaller than the card's own minW/minH, so a corrupted or
// stale entry self-heals back to its intended default instead of persisting.
function reconcileLayout(stored: GridLayout.Layout[] | null): GridLayout.Layout[] {
  if (!stored) return DEFAULT_TICKETS_LAYOUT;
  const storedById = new Map(stored.map((item) => [item.i, item]));
  return DEFAULT_TICKETS_LAYOUT.map((defaultItem) => {
    const storedItem = storedById.get(defaultItem.i);
    if (!storedItem) return defaultItem;
    const minW = defaultItem.minW ?? 1;
    const minH = defaultItem.minH ?? 1;
    if (storedItem.w < minW || storedItem.h < minH) {
      // Take the card's default size but keep its saved position. Using the default y here would
      // mix coded coordinates with the saved (compacted) ones, and the grid orders cards by y — so a
      // resized card would jump to the wrong place (e.g. below the Vendor section).
      return { ...defaultItem, x: storedItem.x, y: storedItem.y };
    }
    return storedItem;
  });
}

// The response-timing heat map needs ~17 rows; with no responses the card is just a short empty state,
// so it shrinks to fit instead of leaving a big blank card.
const SURVEY_TIMING_EMPTY_H = 6;
function sizeSurveyTimingCard(layout: GridLayout.Layout[], hasData: boolean): GridLayout.Layout[] {
  return layout.map((item) => {
    if (item.i !== "survey-hourly-response") return item;
    if (!hasData) return { ...item, h: SURVEY_TIMING_EMPTY_H };
    // Data arrived: undo the shrunk empty-state height (it may have been saved with the layout).
    return item.h <= SURVEY_TIMING_EMPTY_H ? { ...item, h: 17 } : item;
  });
}

type ChipTone = "red" | "amber" | "green" | "grey";

interface ModuleChip {
  label: string;
  tone: ChipTone;
}

interface ModuleStat {
  label: string;
  value: string;
  tone: ChipTone;
}

interface ModuleDefinition {
  key: string;
  label: string;
  icon: LucideIcon;
  summary: string;
  subTabs: string[];
  stats: ModuleStat[];
  chips: ModuleChip[];
}

const CHIP_TONE_CLASSES: Record<ChipTone, string> = {
  red: "bg-brand-light text-brand border border-brand",
  amber: "bg-brand-warning-light text-[#8A5A00] border border-brand-warning",
  green: "bg-brand-success-bg text-brand-success border border-brand-success",
  grey: "bg-brand-muted text-brand-text-light border border-brand-border",
};

const STAT_TONE_CLASSES: Record<ChipTone, string> = {
  red: "text-brand",
  amber: "text-[#8A5A00]",
  green: "text-brand-success",
  grey: "text-brand-text",
};

const MY_DASHBOARD_MODULE_KEY = "my-dashboard";

const MODULES: ModuleDefinition[] = [
  {
    key: MY_DASHBOARD_MODULE_KEY,
    label: "My Dashboard",
    icon: LayoutDashboard,
    summary: "Cards you've added from Maintenance, Safety, Finance and CRM, in one place.",
    subTabs: [],
    stats: [],
    chips: [],
  },
  {
    key: "overview",
    label: "Overview",
    icon: Building2,
    summary: "Portfolio command center — module snapshot, attention queue and site health trend.",
    subTabs: ["Overview", "Modules", "Health"],
    stats: [],
    chips: [],
  },
  {
    key: "transitioning",
    label: "Transitioning",
    icon: RefreshCw,
    summary: "Transition and snag data will appear here when the connected source data is available.",
    subTabs: ["HOTO", "Snagging", "Insights", "Fitout"],
    stats: [],
    chips: [],
  },
  {
    key: "maintenance",
    label: "Maintenance",
    icon: Wrench,
    summary: "Maintenance analytics and operational KPIs from the selected sites and date range.",
    subTabs: [
      "Tickets",
      "Assets",
      "Audit",
      "AMC",
      "Checklists",
      "Inventory",
      "Waste",
      "Attendance",
      "Survey",
      "Vendor",
    ],
    stats: [],
    chips: [],
  },
  {
    key: "safety",
    label: "Safety",
    icon: HardHat,
    summary: "Safety metrics will render here once valid source data is loaded.",
    subTabs: ["SOHI", "Incidents", "Permits", "Emergency"],
    stats: [],
    chips: [],
  },
  {
    key: "finance",
    label: "Finance",
    icon: Wallet,
    summary: "Financial portfolio metrics will be shown from the live finance datasets.",
    subTabs: ["Overview", "Procurement", "Invoices", "KPIs", "GDN", "Wallet"],
    stats: [],
    chips: [],
  },
  {
    key: "crm",
    label: "CRM",
    icon: Users,
    summary: "CRM and tenant engagement widgets will populate from live CRM data.",
    subTabs: ["Overview", "My Pipeline", "Calendar", "My Tasks", "Campaigns"],
    stats: [],
    chips: [],
  },
  {
    key: "utility",
    label: "Utility",
    icon: Zap,
    summary: "Utility data will appear when the utility source feeds are available.",
    subTabs: [
      "Energy",
      "Water",
      "STP",
      "Daily Readings",
      "Utility Request",
      "Utility Consumption",
      "EV Consumption",
      "Solar Generator",
    ],
    stats: [],
    chips: [],
  },
  {
    key: "security",
    label: "Security",
    icon: Lock,
    summary: "Security metrics will render from the live patrol, visitor and access data.",
    subTabs: ["Gate Passes", "Patrol", "Visitors", "Vehicles", "Staff"],
    stats: [],
    chips: [],
  },
  {
    key: "vas",
    label: "Value Added Services",
    icon: Star,
    summary: "Service and amenity metrics will populate from the VAS sources.",
    subTabs: ["F&B", "OSR", "Parking", "Booking", "Space Management", "Mailroom"],
    stats: [],
    chips: [],
  },
  // {
  //   key: "marketplace",
  //   label: "Market Place",
  //   icon: Store,
  //   summary: "Redemption marketplace listings, vendor payouts and catalogue health.",
  //   subTabs: ["Listings", "Vendors", "Payouts", "Catalogue"],
  //   stats: [
  //     { label: "Active Listings", value: "12", tone: "green" },
  //     { label: "Vendor Payouts Pending", value: "3", tone: "amber" },
  //   ],
  //   chips: [
  //     { label: "99.5K pts Unredeemed", tone: "amber" },
  //     { label: "3 Vendor Payouts Pending", tone: "amber" },
  //     { label: "12 Active Listings", tone: "green" },
  //   ],
  // },
  // {
  //   key: "master",
  //   label: "Master",
  //   icon: Database,
  //   summary: "Master-data completeness across sites, entities and duplicate records.",
  //   subTabs: ["Locations", "Assets Master", "Vendors Master", "Categories"],
  //   stats: [
  //     { label: "Master Entities", value: "48", tone: "grey" },
  //     { label: "Duplicate Records Flagged", value: "2", tone: "amber" },
  //   ],
  //   chips: [
  //     { label: "48 Master Data Entities", tone: "grey" },
  //     { label: "6 Pending Approvals", tone: "amber" },
  //     { label: "2 Duplicate Records Flagged", tone: "amber" },
  //   ],
  // },
  // {
  //   key: "settings",
  //   label: "Settings",
  //   icon: SettingsIcon,
  //   summary: "Role configuration, permission conflicts and integration health.",
  //   subTabs: ["Roles", "Permissions", "Integrations", "Notifications"],
  //   stats: [
  //     { label: "Roles Configured", value: "14", tone: "grey" },
  //     { label: "Permission Conflicts", value: "3", tone: "amber" },
  //   ],
  //   chips: [
  //     { label: "14 Roles Configured", tone: "grey" },
  //     { label: "3 Permission Conflicts", tone: "amber" },
  //     { label: "Integration Health: OK", tone: "green" },
  //   ],
  // },
  // {
  //   key: "accounting",
  //   label: "Accounting",
  //   icon: Calculator,
  //   summary: "Ledger reconciliation, tax setup and bill-approval throughput.",
  //   subTabs: ["Ledger", "Tax Setup", "Bills", "Reconciliation"],
  //   stats: [
  //     { label: "Unreconciled Entries", value: "27", tone: "amber" },
  //     { label: "Bills Pending Approval", value: "9", tone: "amber" },
  //   ],
  //   chips: [
  //     { label: "27 Unreconciled Entries", tone: "amber" },
  //     { label: "9 Bills Pending Approval", tone: "amber" },
  //     { label: "Tax Setup: Up to Date", tone: "green" },
  //   ],
  // },
];

// Maintenance › Ticket analytics — wired to the live /fm_dashboard/tickets/*
// endpoints (src/services/fmDashboardAPI.ts). Only fixed lookups/labels
// live here now; all figures are computed from the API response at render time.
interface CategoryRow {
  category: string;
  total: number;
  tatBreach: number;
  tatTone: TableBadgeTone;
  trendDisplay: string;
  trendTone: "red" | "green" | "neutral";
  ageing: string;
  ageingHighlight?: boolean;
}

const AGE_TIER_COLORS = [
  VEDA_PALETTE[3],
  VEDA_PALETTE[2],
  VEDA_PALETTE[2],
  VEDA_PALETTE[0],
  VEDA_PALETTE[3],
];

// Axis labels only — the heatmap's cell values always come from the API.
const HEATMAP_DAYS_FALLBACK = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const HEATMAP_HOURS_FALLBACK = Array.from({ length: 24 }, (_, i) => i);

const MONTH_NAMES = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/** "2025-10" -> "Oct '25" */
function formatMonthLabel(month?: string | null): string {
  if (!month) return "";
  const [year, mon] = String(month).split("-");
  const idx = Number(mon) - 1;
  const name = MONTH_NAMES[idx] ?? mon;
  return `${name} '${(year ?? "").slice(2)}`;
}

function tatBreachTone(percent: number): TableBadgeTone {
  if (percent >= 50) return "red";
  if (percent >= 20) return "amber";
  return "green";
}

function vsLastMonthDisplay(percent: number | null): { display: string; tone: "red" | "green" | "neutral" } {
  if (percent === null || percent === undefined) return { display: "–", tone: "neutral" };
  if (percent > 0) return { display: `↑ +${percent}%`, tone: "red" };
  if (percent < 0) return { display: `↓ ${percent}%`, tone: "green" };
  return { display: "· 0%", tone: "neutral" };
}

// Fixed, known source set the API always returns — colors keyed by name so
// they stay correct regardless of the order the backend returns them in.
const SOURCE_COLOR_MAP: Record<string, string> = {
  "Manual/Direct": VEDA_COLORS.purple,
  Asset: VEDA_COLORS.purple,
  Checklist: VEDA_COLORS.blue,
  Survey: VEDA_COLORS.mint,
  Patrolling: VEDA_COLORS.purple,
};

/** Small placeholder for a widget whose backing field the ticket dashboard API doesn't provide (yet) or returned empty. */
function EmptyStateCard({
  title,
  subtitle,
  headerExtra,
  message,
  className,
}: {
  title: string;
  subtitle?: string;
  headerExtra?: ReactNode;
  message: string;
  className?: string;
}) {
  return (
    <Card className={cn("border-brand-border", className)}>
      <CardHeader className="pb-2">
        <CardTitle className="text-brand-body-3 font-semibold text-brand-text">{title}</CardTitle>
        {subtitle && <p className="text-brand-body-5 text-brand-text-light">{subtitle}</p>}
        {headerExtra && <div className="pt-2">{headerExtra}</div>}
      </CardHeader>
      <CardContent>
        <div className="flex h-32 items-center justify-center text-center text-brand-body-5 text-brand-text-light">
          {message}
        </div>
      </CardContent>
    </Card>
  );
}

const SURVEY_OPTION_EMOJI: Record<string, string> = {
  amazing: "😍",
  excellent: "😍",
  great: "😍",
  good: "🙂",
  average: "😐",
  okay: "😐",
  neutral: "😐",
  bad: "🙁",
  poor: "🙁",
  terrible: "😡",
  worst: "😡",
};

function surveyOptionEmoji(option: string, index: number, total: number, type: string): string {
  const named = SURVEY_OPTION_EMOJI[option.trim().toLowerCase()];
  if (named) return named;
  // Unknown label: fall back to its position on the scale (best → worst)
  const scale = ["😍", "🙂", "😐", "🙁", "😡"];
  if (total <= 1) return type === "p" ? "🙂" : "🙁";
  return scale[Math.round((index / (total - 1)) * (scale.length - 1))];
}

/** Per-question 5-point response scale: an emoji, label, count and share bar for each answer option. */
function SurveyResponseScaleCard({
  questions,
  className,
}: {
  questions: SurveyOverviewQuestion[];
  className?: string;
}) {
  return (
    <Card className={cn("border-brand-border", className)}>
      <CardHeader className="pb-2">
        <CardTitle className="text-brand-body-3 font-semibold text-brand-text">Per-question response scale</CardTitle>
        <p className="text-brand-body-5 text-brand-text-light">5-point response scale, not just positive/negative</p>
      </CardHeader>
      <CardContent className="space-y-5">
        {questions.map((q) => (
          <div key={q.number}>
            <p className="mb-3 text-brand-body-4 font-medium text-brand-text">
              Q{q.number}. {q.text}
            </p>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
              {q.options.map((o, i) => (
                <div
                  key={`${q.number}-${o.option}`}
                  className="flex flex-col items-center rounded-xl bg-white/60 px-2 py-3 text-center"
                >
                  <span className="text-3xl leading-none" aria-hidden="true">
                    {surveyOptionEmoji(o.option, i, q.options.length, o.option_type)}
                  </span>
                  <span className="mt-2 text-brand-body-5 font-medium text-brand-text">{o.option}</span>
                  <span className="text-brand-body-4 font-semibold text-brand-text">{o.count}</span>
                  <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-black/5">
                    <div
                      className={cn("h-full rounded-full", o.option_type === "p" ? "bg-brand-success" : "bg-brand-error")}
                      style={{ width: `${Math.min(100, Math.max(0, o.percent))}%` }}
                    />
                  </div>
                  <span className="mt-1 text-brand-caption text-brand-text-light">{o.percent}%</span>
                </div>
              ))}
            </div>
          </div>
        ))}
      </CardContent>
    </Card>
  );
}

interface DashboardApiTableRow extends Record<string, unknown> {
  __rowKey: string;
}

function isDashboardRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function extractDashboardRecords(value: unknown): Record<string, unknown>[] {
  if (Array.isArray(value)) {
    return value.flatMap((item) => (isDashboardRecord(item) ? [item] : item == null ? [] : [{ value: item }]));
  }
  if (!isDashboardRecord(value)) return [];

  const nestedKeys = ["records", "rows", "data", "items", "results", "kpis", "weekly_breakdown", "by_week"];
  for (const key of nestedKeys) {
    const nested = value[key];
    if (Array.isArray(nested) || isDashboardRecord(nested)) {
      const rows = extractDashboardRecords(nested);
      if (rows.length) return rows;
    }
  }

  const nestedArray = Object.values(value).find(Array.isArray);
  return nestedArray ? extractDashboardRecords(nestedArray) : [value];
}

function toDashboardApiTableRows(payload: unknown): DashboardApiTableRow[] {
  return extractDashboardRecords(payload).map((row, index) => {
    const rowId = row.id ?? row.record_id ?? row.week ?? row.week_start ?? row.date ?? row.name ?? row.category ?? index;
    return { ...row, __rowKey: `${String(rowId)}-${index}` };
  });
}

function dashboardApiTableColumns(rows: DashboardApiTableRow[]): DataTableColumn<DashboardApiTableRow>[] {
  const keys = [...new Set(rows.flatMap((row) => Object.keys(row).filter((key) => key !== "__rowKey")))].slice(0, 8);
  const columnKeys = keys.length ? keys : ["value"];

  return columnKeys.map((key) => ({
    key,
    header: key.replace(/_/g, " ").replace(/\b\w/g, (letter) => letter.toUpperCase()),
    render: (row) => {
      const value = row[key];
      const display =
        value == null
          ? "—"
          : typeof value === "object"
            ? JSON.stringify(value)
            : String(value);
      return <span className="text-brand-text">{display || "—"}</span>;
    },
  }));
}

function renderWasteRecordValue(row: DashboardApiTableRow, aliases: string[]) {
  const normalizedAliases = new Set(aliases.map((alias) => alias.toLowerCase().replace(/[^a-z0-9]/g, "")));
  const value = Object.entries(row).find(([key]) => normalizedAliases.has(key.toLowerCase().replace(/[^a-z0-9]/g, "")))?.[1];
  const display = value == null ? "—" : typeof value === "object" ? JSON.stringify(value) : String(value);

  return <span className="text-brand-text">{display || "—"}</span>;
}

const WASTE_RECORD_TABLE_COLUMNS: DataTableColumn<DashboardApiTableRow>[] = [
  { key: "category", header: "Category", render: (row) => renderWasteRecordValue(row, ["category", "waste_category"]) },
  { key: "sub-category", header: "Sub Category", render: (row) => renderWasteRecordValue(row, ["sub_category", "subcategory", "waste_sub_category"]) },
  { key: "customer-type", header: "Customer Type", render: (row) => renderWasteRecordValue(row, ["customer_type", "customer_type_name"]) },
  { key: "customer-area", header: "Customer Area", render: (row) => renderWasteRecordValue(row, ["customer_area", "customer_area_name"]) },
  { key: "generated-kg", header: "Generated Kg", align: "right", render: (row) => renderWasteRecordValue(row, ["generated_kg", "total_generated_kg"]) },
  { key: "recycle-kg", header: "Recycle kg", align: "right", render: (row) => renderWasteRecordValue(row, ["recycled_kg", "recycle_kg", "total_recycled_kg"]) },
  { key: "vendor", header: "Vendor", render: (row) => renderWasteRecordValue(row, ["vendor", "vendor_name", "supplier_name"]) },
  { key: "last-update-at", header: "Last Update at", render: (row) => renderWasteRecordValue(row, ["last_updated_at", "last_update_at", "updated_at"]) },
  { key: "status", header: "Status", render: (row) => renderWasteRecordValue(row, ["status", "waste_status"]) },
];

/**
 * Filters the Maintenance grid's ~130 hand-authored `<div key chart_code>` children down to just
 * the ones the user has saved to My Dashboard, without touching (or duplicating) that JSX —
 * this is the single point where the "My Dashboard" preview and the real Maintenance tab diverge.
 */
function filterGridChildren(
  children: ReactNode,
  enabled: boolean,
  visibleKeys: Set<string>,
  activeSubTab?: string
): ReactNode {
  // `children` is a single <>...</> Fragment wrapping ~130 sibling <div> grid items.
  // react-grid-layout requires each of those divs as a direct child of the grid (matched to
  // its layout entry by `key`), so unwrap the Fragment's own children back into a flat array
  // rather than rendering the Fragment element itself as one opaque child (which breaks the
  // grid entirely) — and deliberately avoid React.Children.toArray/.map, which would silently
  // rewrite each div's key with a scoping prefix and break react-grid-layout's key-based match.
  const items: ReactNode[] =
    isValidElement(children) && Array.isArray((children.props as { children?: ReactNode }).children)
      ? ((children.props as { children: ReactNode[] }).children)
      : [];

  if (!enabled) {
    // Real Maintenance tab: show only the cards of the selected sub-tab (Tickets / Assets / ...).
    // Each card carries an <AddToDashboardButton subTab="..."/>; a card without one inherits the
    // previous card's sub-tab, since sections are authored back-to-back.
    if (!activeSubTab) return items;
    const subTabOf = (node: ReactNode): string | undefined => {
      if (!isValidElement(node)) return undefined;
      const props = node.props as { subTab?: string; chartId?: string; children?: ReactNode };
      if (props.chartId && typeof props.subTab === "string") return props.subTab;
      const kids = props.children;
      if (Array.isArray(kids)) {
        for (const k of kids) {
          const found = subTabOf(k as ReactNode);
          if (found) return found;
        }
      } else if (kids) {
        return subTabOf(kids);
      }
      return undefined;
    };
    let currentSubTab: string | undefined;
    const tagged = items.map((child) => {
      const own = subTabOf(child);
      if (own) currentSubTab = own;
      return { child, subTab: currentSubTab };
    });
    // If the sub-tab can't be matched at all, fall back to showing everything rather than blank.
    if (!tagged.some((t) => t.subTab === activeSubTab)) return items;
    return tagged.filter((t) => t.subTab === activeSubTab).map((t) => t.child);
  }

  return items.filter((child) => {
    if (!isValidElement(child)) return false;
    const chartCode = (child.props as { chart_code?: string }).chart_code;
    return chartCode ? visibleKeys.has(chartCode) : false;
  });
}

/**
 * Same user-id lookup already used above for `fetchAllowedSites` — this page's actual runtime
 * only ever populates the flat "userId"/"user_id" localStorage keys, not the "user" JSON blob
 * `getUser()` (from src/utils/auth.ts) reads, so `getUser()?.id` silently resolves to undefined
 * here even when logged in. Returns null (not NaN) when nothing usable is stored.
 */
function getRevampUserId(): number | null {
  const raw = localStorage.getItem("userId") ?? localStorage.getItem("user_id") ?? getUser()?.id;
  const id = Number(raw);
  return raw && !Number.isNaN(id) ? id : null;
}

// --- Header controls: Select Period / Filters / Search popovers ---
// Defined at module scope (not nested inside the page component) so their
// identity is stable across parent re-renders — otherwise every loading/error
// state change on the page would remount them and wipe out in-progress input.

function formatApiDate(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

function formatDisplayDate(d: Date): string {
  return `${String(d.getDate()).padStart(2, "0")}/${String(d.getMonth() + 1).padStart(2, "0")}/${d.getFullYear()}`;
}

function getDefaultDashboardDateRange(): { from: Date; to: Date } {
  const to = new Date();
  const from = new Date();
  from.setFullYear(from.getFullYear() - 1);
  return { from, to };
}

/** Compact label for the period button — derived purely from the applied {from, to}, so it stays correct regardless of which tab (Day/Month/Range) was used to set it. */
function periodButtonLabel({ from, to }: { from: Date; to: Date }): string {
  const sameDay = from.toDateString() === to.toDateString();
  if (sameDay) {
    return from.toLocaleDateString("en-US", { day: "numeric", month: "short", year: "numeric" });
  }
  const isFirstOfMonth = from.getDate() === 1;
  const lastDayOfFromMonth = new Date(from.getFullYear(), from.getMonth() + 1, 0);
  const isLastOfMonth = to.toDateString() === lastDayOfFromMonth.toDateString();
  const sameMonth = from.getFullYear() === to.getFullYear() && from.getMonth() === to.getMonth();
  if (isFirstOfMonth && isLastOfMonth && sameMonth) {
    return from.toLocaleDateString("en-US", { month: "short", year: "numeric" });
  }
  return `${formatDisplayDate(from)} - ${formatDisplayDate(to)}`;
}

/**
 * Closes a header popover when the user clicks anywhere outside it (or presses Escape).
 * `ref` should wrap both the trigger button and the popover, so clicking the trigger still toggles.
 * Option lists from Radix selects are portalled to <body>, so clicks inside those count as "inside".
 */
function useDismissOnOutsideClick(ref: React.RefObject<HTMLElement>, active: boolean, onDismiss: () => void) {
  useEffect(() => {
    if (!active) return;
    const onPointerDown = (e: PointerEvent) => {
      const target = e.target as Element | null;
      if (!target || ref.current?.contains(target)) return;
      if (target.closest?.('[data-radix-popper-content-wrapper], [role="listbox"]')) return;
      onDismiss();
    };
    const onKeyDown = (e: KeyboardEvent) => {
      // Escape closes an open dropdown list first; only dismiss the popover when none is open.
      if (e.key === "Escape" && !document.querySelector('[role="listbox"]')) onDismiss();
    };
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [ref, active, onDismiss]);
}

/**
 * Logged-in user for the top-bar avatar. Reads the stored user object, falling back to the flat
 * firstname / lastname / email keys some login paths write instead.
 */
function getHeaderUser(): { name: string; initials: string } {
  let user: { firstname?: string; lastname?: string; email?: string } | null = null;
  try {
    user = getUser();
  } catch {
    user = null;
  }
  const first = (user?.firstname ?? localStorage.getItem("firstname") ?? "").trim();
  const last = (user?.lastname ?? localStorage.getItem("lastname") ?? "").trim();
  const email = (user?.email ?? localStorage.getItem("email") ?? "").trim();
  const name = `${first} ${last}`.trim() || email || "User";
  const initials =
    (first[0] ?? "") + (last[0] ?? "") ||
    name.replace(/[^A-Za-z0-9 ]/g, "").split(/\s+/).map((w) => w[0]).join("").slice(0, 2);
  return { name, initials: (initials || "U").toUpperCase() };
}

/** Name shown beside the logo in the top bar. */
const BRAND_NAME = "Dashboard View";

/** Which Day / Month / Range tab the applied {from, to} corresponds to, so the top-bar control can highlight it. */
function periodModeOf({ from, to }: { from: Date; to: Date }): PeriodMode {
  if (from.toDateString() === to.toDateString()) return "day";
  const sameMonth = from.getFullYear() === to.getFullYear() && from.getMonth() === to.getMonth();
  const endOfMonth = new Date(from.getFullYear(), from.getMonth() + 1, 0);
  const reachesMonthEnd = to.toDateString() === endOfMonth.toDateString() || to.toDateString() === new Date().toDateString();
  if (sameMonth && from.getDate() === 1 && reachesMonthEnd) return "month";
  return "range";
}

interface SiteOption {
  id: number;
  name: string;
}

// The dropdown list is portalled to <body> (outside the page's theme variables), so it's styled with
// literal values: white card, soft shadow, rounded rows with a light-grey hover.
const FILTER_SELECT_CONTENT_CLASS =
  "z-[60] max-h-72 rounded-xl border border-black/10 bg-white p-1 shadow-[0_12px_28px_rgba(26,26,24,0.16)]";
const FILTER_SELECT_ITEM_CLASS =
  "rounded-lg py-2 text-[13.5px] text-[#1a1a18] focus:bg-[#f5f4f0] focus:text-[#1a1a18] data-[state=checked]:font-semibold";

interface FiltersPopoverProps {
  buildingOptions: string[];
  categoryOptions: string[];
  initialBuilding: string;
  initialCategory: string;
  onApply: (building: string, category: string) => void;
  onClose: () => void;
}

function FiltersPopover({
  buildingOptions,
  categoryOptions,
  initialBuilding,
  initialCategory,
  onApply,
  onClose,
}: FiltersPopoverProps) {
  const [building, setBuilding] = useState(initialBuilding);
  const [category, setCategory] = useState(initialCategory);

  return (
    <div className="pc-pop pc-filters">
      <div className="pc-head">
        <div className="pc-title pc-title-left">Filters</div>
      </div>

      <label className="pc-label" htmlFor="revamp-filter-building">Building / Wing</label>
      <Select value={building} onValueChange={setBuilding}>
        <SelectTrigger id="revamp-filter-building" className="pc-select">
          <SelectValue placeholder="All Buildings" />
        </SelectTrigger>
        <SelectContent className={FILTER_SELECT_CONTENT_CLASS}>
          <SelectItem value="all" className={FILTER_SELECT_ITEM_CLASS}>All Buildings</SelectItem>
          {buildingOptions.map((b) => (
            <SelectItem key={b} value={b} className={FILTER_SELECT_ITEM_CLASS}>
              {b}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      {buildingOptions.length === 0 && (
        <p className="pc-note">No building-level data loaded for this period yet.</p>
      )}

      <label className="pc-label" htmlFor="revamp-filter-category">Category</label>
      <Select value={category} onValueChange={setCategory}>
        <SelectTrigger id="revamp-filter-category" className="pc-select">
          <SelectValue placeholder="All Categories" />
        </SelectTrigger>
        <SelectContent className={FILTER_SELECT_CONTENT_CLASS}>
          <SelectItem value="all" className={FILTER_SELECT_ITEM_CLASS}>All Categories</SelectItem>
          {categoryOptions.map((c) => (
            <SelectItem key={c} value={c} className={FILTER_SELECT_ITEM_CLASS}>
              {c}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>

      <div className="pc-actions">
        <button
          type="button"
          onClick={() => {
            onApply(building, category);
            onClose();
          }}
          className="pc-primary"
        >
          Apply
        </button>
        <button
          type="button"
          onClick={() => {
            setBuilding("all");
            setCategory("all");
            onApply("all", "all");
            onClose();
          }}
          className="pc-ghost"
        >
          Clear
        </button>
      </div>
    </div>
  );
}

interface HeaderSearchResult {
  moduleKey: string;
  moduleLabel: string;
  subTab: string;
}

const CATEGORY_TABLE_COLUMNS: DataTableColumn<CategoryRow>[] = [
  { key: "category", header: "Category", render: (row) => <span className="font-semibold text-brand-text">{row.category}</span> },
  { key: "total", header: "Total", render: (row) => row.total },
  {
    key: "tatBreach",
    header: "TAT Breach",
    render: (row) => <TableBadge tone={row.tatTone}>{row.tatBreach}%</TableBadge>,
  },
  {
    key: "trend",
    header: "vs Last Month",
    render: (row) => (
      <span
        className={cn(
          "text-brand-body-5 font-medium",
          row.trendTone === "red" && "text-brand",
          row.trendTone === "green" && "text-brand-success",
          row.trendTone === "neutral" && "text-brand-text-light"
        )}
      >
        {row.trendDisplay}
      </span>
    ),
  },
  {
    key: "ageing",
    header: "Avg Ageing",
    render: (row) => (
      <span className={cn(row.ageingHighlight ? "text-brand font-bold" : "text-brand-text")}>{row.ageing}</span>
    ),
  },
];

// Maintenance › Assets analytics — sourced from the "mn-assets" section
// (Asset Management Dashboard through Asset Ownership Cost Analysis) in
// fm_matrix_phase10 (29).html.
const BRAND_HEX = {
  green: VEDA_COLORS.olive,
  ok: VEDA_COLORS.growth,
  warn: VEDA_COLORS.warning,
  err: VEDA_COLORS.danger,
  blue: VEDA_COLORS.blue,
  orange: VEDA_COLORS.purple,
  teal: VEDA_COLORS.mint,
  dark: VEDA_COLORS.ink,
};

// Maintenance › Assets and Audit analytics — wired to the live
// /fm_dashboard/assets/* and /fm_dashboard/audits/* endpoints. Only fixed
// column/row shape definitions live here now; figures are computed at render time.
interface AuditKpiRow {
  kpi: string;
  formula: string;
  value: string;
  tone: TableBadgeTone;
}

const AUDIT_KPI_COLUMNS: DataTableColumn<AuditKpiRow>[] = [
  { key: "kpi", header: "KPI", render: (row) => <span className="text-brand-text">{row.kpi}</span> },
  { key: "formula", header: "Formula", render: (row) => <span className="text-brand-body-5 text-brand-text-light">{row.formula}</span> },
  { key: "value", header: "Value", render: (row) => <TableBadge tone={row.tone}>{row.value}</TableBadge> },
];

function auditScoreTone(percent: number): TableBadgeTone {
  if (percent >= 70) return "green";
  if (percent >= 40) return "amber";
  return "red";
}

// Maintenance › AMC analytics — sourced from the "mn-amc" section in
// fm_matrix_phase10 (29).html.
// Maintenance › AMC, Checklists, and Inventory analytics — wired to the live
// /fm_dashboard/amc/*, /fm_dashboard/checklists/*, /fm_dashboard/inventory/* endpoints.
// Only fixed column definitions live here now; figures are computed at render time.
// Maintenance › Waste analytics — wired to the live /fm_dashboard/waste/* endpoints.
// Only the fixed column shape lives here now; row data is computed at render time
// from waste_breakdown.by_category (the API has no per-record log, only aggregates).
interface WasteCategoryTableRow {
  category: string;
  generatedKg: number;
  recycledKg: number;
  recycledPercent: number;
}

const WASTE_CATEGORY_TABLE_COLUMNS: DataTableColumn<WasteCategoryTableRow>[] = [
  { key: "category", header: "Category", render: (row) => <span className="font-semibold text-brand-text">{row.category}</span> },
  { key: "generated", header: "Generated (KG)", align: "center", render: (row) => <span className="text-brand-text">{row.generatedKg.toLocaleString()}</span> },
  { key: "recycled", header: "Recycled (KG)", align: "center", render: (row) => <span className="text-brand-text">{row.recycledKg.toLocaleString()}</span> },
  {
    key: "rate",
    header: "Recycled %",
    align: "center",
    render: (row) => (
      <TableBadge tone={row.recycledPercent >= 50 ? "green" : row.recycledPercent > 0 ? "amber" : "red"}>{row.recycledPercent}%</TableBadge>
    ),
  },
];

// Maintenance › Attendance, Survey, and Vendor analytics — wired to the live
// /fm_dashboard/attendance/*, /fm_dashboard/survey/*, /fm_dashboard/vendor/* endpoints.
// Only fixed column/row shape definitions live here now; figures are computed at render time.
const SURVEY_CSAT_PERIOD_LABEL: Record<SurveyCsatPeriod, string> = {
  weekly: "Week",
  monthly: "Month",
  yearly: "Year",
};

function SurveyPeriodTabs({
  value,
  onChange,
}: {
  value: SurveyCsatPeriod;
  onChange: (period: SurveyCsatPeriod) => void;
}) {
  return (
    <Tabs value={value} onValueChange={(v) => onChange(v as SurveyCsatPeriod)}>
      <TabsList className="h-8">
        <TabsTrigger value="weekly" className="px-3 text-xs">Weekly</TabsTrigger>
        <TabsTrigger value="monthly" className="px-3 text-xs">Monthly</TabsTrigger>
        <TabsTrigger value="yearly" className="px-3 text-xs">Yearly</TabsTrigger>
      </TabsList>
    </Tabs>
  );
}

function surveyCsatRowLabel(row: SurveyCsatBreakdownRow): string {
  const label = row.week ?? row.month ?? row.year ?? row.period ?? row.label;
  return label != null ? String(label) : "–";
}

function buildSurveyCsatColumns(period: SurveyCsatPeriod): DataTableColumn<SurveyCsatBreakdownRow>[] {
  return [
    {
      key: "period",
      header: SURVEY_CSAT_PERIOD_LABEL[period],
      render: (row) => <span className="font-semibold text-brand-text">{surveyCsatRowLabel(row)}</span>,
    },
    {
      key: "csat",
      header: "Avg CSAT",
      align: "center",
      render: (row) => <span className="text-brand-text">{row.avg_csat != null ? row.avg_csat.toFixed(2) : "–"}</span>,
    },
    {
      key: "change",
      header: "Change",
      align: "center",
      render: (row) =>
        row.change_percent == null ? (
          <span className="text-brand-text-light">–</span>
        ) : (
          <TrendLabel delta={`${row.change_percent > 0 ? "+" : ""}${row.change_percent}%`} good={row.change_percent >= 0} />
        ),
    },
    {
      key: "positive",
      header: "Positive",
      align: "center",
      render: (row) => (
        <TableBadge tone="green">
          {row.positive_count} ({row.positive_percent}%)
        </TableBadge>
      ),
    },
    {
      key: "negative",
      header: "Negative",
      align: "center",
      render: (row) => (
        <TableBadge tone="red">
          {row.negative_count} ({row.negative_percent}%)
        </TableBadge>
      ),
    },
    { key: "total", header: "Total", align: "center", render: (row) => <span className="text-brand-text">{row.total}</span> },
  ];
}

const attendancePercent = (part: number, total: number) => (total > 0 ? Math.round((part / total) * 1000) / 10 : 0);

const ATTENDANCE_DEPARTMENT_COLUMNS: DataTableColumn<AttendanceDepartmentRow>[] = [
  { key: "department", header: "Department", render: (row) => <span className="font-semibold text-brand-text">{row.department_name}</span> },
  {
    key: "present",
    header: "Present",
    align: "center",
    render: (row) => <TableBadge tone="green">{row.present}</TableBadge>,
  },
  {
    key: "absent",
    header: "Absent",
    align: "center",
    render: (row) => (
      <TableBadge tone={row.absent > 0 ? "red" : "grey"}>
        {row.absent} ({attendancePercent(row.absent, row.total_working_days)}%)
      </TableBadge>
    ),
  },
  { key: "leave", header: "Leave", align: "center", render: (row) => <TableBadge tone="amber">{row.leave}</TableBadge> },
  {
    key: "total",
    header: "Working days",
    align: "center",
    render: (row) => <span className="text-brand-text">{row.total_working_days}</span>,
  },
  {
    key: "rate",
    header: "Present %",
    align: "center",
    render: (row) => <span className="text-brand-text">{attendancePercent(row.present, row.total_working_days)}%</span>,
  },
];

interface VendorContractTableRow {
  vendorId: number;
  vendorName: string;
  totalContracts: number;
  liveContracts: number;
  completedVisits: number;
  missedVisits: number;
}

const VENDOR_CONTRACT_TABLE_COLUMNS: DataTableColumn<VendorContractTableRow>[] = [
  { key: "vendor", header: "Vendor", render: (row) => <span className="font-semibold text-brand-text">{row.vendorName}</span> },
  { key: "contracts", header: "Contracts", align: "center", render: (row) => <span className="text-brand-text">{row.totalContracts}</span> },
  { key: "live", header: "Live", align: "center", render: (row) => <span className="text-brand-text">{row.liveContracts}</span> },
  { key: "completed", header: "Visits Done", align: "center", render: (row) => <span className="text-brand-text">{row.completedVisits}</span> },
  {
    key: "missed",
    header: "Missed Visits",
    align: "center",
    render: (row) => (
      <TableBadge tone={row.missedVisits === 0 ? "green" : row.missedVisits >= 20 ? "red" : "amber"}>{row.missedVisits}</TableBadge>
    ),
  },
];

const INSIGHT_ITEM_TONE_STYLES = {
  err: { bg: "rgba(218,119,86,0.16)", color: "#5A4BE0" },
  warn: { bg: "rgba(237,196,136,0.22)", color: "#7A4F00" },
  ok: { bg: "rgba(16,140,114,0.12)", color: "#12A150" },
} as const;

const INSIGHT_CATEGORY_TONE_STYLES = {
  err: { bg: "rgba(218,119,86,0.16)", color: "#5A4BE0" },
  warn: { bg: "rgba(237,196,136,0.22)", color: "#7A4F00" },
  terra: { bg: "rgba(218,119,86,0.16)", color: "#A34A30" },
  purple: { bg: "rgba(206,203,246,0.3)", color: "#4B4780" },
  info: { bg: "rgba(107,155,204,0.18)", color: "#3A6A9A" },
  sage: { bg: "rgba(121,140,94,0.16)", color: "#798C5E" },
  ok: { bg: "rgba(16,140,114,0.12)", color: "#12A150" },
} as const;

type InsightTone = keyof typeof INSIGHT_CATEGORY_TONE_STYLES;

interface InsightItem {
  priority: "P1" | "P2" | "P3";
  priorityTone: keyof typeof INSIGHT_ITEM_TONE_STYLES;
  label: string;
  age: string;
  isNew?: boolean;
  module: string;
  subTab: string;
}

interface InsightCategory {
  key: string;
  title: string;
  count: number;
  summary: string;
  tone: InsightTone;
  items: InsightItem[];
}

const INSIGHT_CATEGORIES: InsightCategory[] = [];

const INSIGHT_GLOW_TOTAL = INSIGHT_CATEGORIES.slice(0, 5).reduce((sum, cat) => sum + cat.count, 0);

// Per-module insight datasets — sourced from irInsightDatasets in fm_matrix_phase10 (29).html.
// Each module's Insights rail is grounded in that module's own tickets/assets/rows (not the
// generic cross-module list above), matching the reference's tab-aware "GLOBAL INSIGHTS RAIL".
const INSIGHT_CATEGORY_ORDER = [
  "critical",
  "attention",
  "op-backlog",
  "data-quality",
  "predictions",
  "recommendations",
  "positive",
  "anomalies",
  "escalations",
  "recently-changed",
] as const;

interface ModuleInsightHealth {
  critical: number;
  dueWeek: number;
  escalated: number;
  badge: string;
  badgeTone: InsightTone;
}

interface ModuleInsightDataset {
  title: string;
  subtitle: string;
  health: ModuleInsightHealth;
  items: Partial<Record<(typeof INSIGHT_CATEGORY_ORDER)[number], InsightItem[]>>;
}

const MODULE_INSIGHT_DATASETS: Record<string, ModuleInsightDataset> = {
  maintenance: { title: "Maintenance Intelligence", subtitle: "No live insights yet", health: { critical: 0, dueWeek: 0, escalated: 0, badge: "NO DATA", badgeTone: "purple" }, items: {} },
  safety: { title: "Safety Intelligence", subtitle: "No live insights yet", health: { critical: 0, dueWeek: 0, escalated: 0, badge: "NO DATA", badgeTone: "purple" }, items: {} },
  finance: { title: "Financial Intelligence", subtitle: "No live insights yet", health: { critical: 0, dueWeek: 0, escalated: 0, badge: "NO DATA", badgeTone: "purple" }, items: {} },
  utility: { title: "Utility Intelligence", subtitle: "No live insights yet", health: { critical: 0, dueWeek: 0, escalated: 0, badge: "NO DATA", badgeTone: "purple" }, items: {} },
  crm: { title: "Tenant Intelligence", subtitle: "No live insights yet", health: { critical: 0, dueWeek: 0, escalated: 0, badge: "NO DATA", badgeTone: "purple" }, items: {} },
  security: { title: "Security Intelligence", subtitle: "No live insights yet", health: { critical: 0, dueWeek: 0, escalated: 0, badge: "NO DATA", badgeTone: "purple" }, items: {} },
  vas: { title: "VAS Intelligence", subtitle: "No live insights yet", health: { critical: 0, dueWeek: 0, escalated: 0, badge: "NO DATA", badgeTone: "purple" }, items: {} },
  transitioning: { title: "Transition Intelligence", subtitle: "No live insights yet", health: { critical: 0, dueWeek: 0, escalated: 0, badge: "NO DATA", badgeTone: "purple" }, items: {} },
};

const DEFAULT_INSIGHT_HEALTH: ModuleInsightHealth = { critical: 5, dueWeek: 12, escalated: 2, badge: "HIGH RISK", badgeTone: "err" };

interface InsightRailData {
  title: string;
  subtitle: string;
  health: ModuleInsightHealth;
  categories: InsightCategory[];
}

// Mirrors updateInsightsForTab() in fm_matrix_phase10 (29).html: modules with a dedicated
// dataset show only their own non-empty categories; everything else falls back to the
// generic cross-module list (the reference's "management" / useExisting tab).
function getInsightRailData(moduleKey: string): InsightRailData {
  const dataset = MODULE_INSIGHT_DATASETS[moduleKey];
  if (!dataset) {
    return { title: "Insights", subtitle: "Portfolio Intelligence", health: DEFAULT_INSIGHT_HEALTH, categories: INSIGHT_CATEGORIES };
  }
  const categories: InsightCategory[] = INSIGHT_CATEGORY_ORDER.flatMap((key) => {
    const items = dataset.items[key];
    if (!items || items.length === 0) return [];
    const reference = INSIGHT_CATEGORIES.find((c) => c.key === key);
    return [
      {
        key,
        title: reference?.title ?? key,
        tone: reference?.tone ?? "warn",
        count: items.length,
        summary: `${items.length} item${items.length === 1 ? "" : "s"}`,
        items,
      },
    ];
  });
  return { title: dataset.title, subtitle: dataset.subtitle, health: dataset.health, categories };
}

interface InsightsRailProps {
  collapsed: boolean;
  onToggle: () => void;
  data: InsightRailData;
  activeCategory: string;
  onCategoryChange: (key: string) => void;
  onNavigate: (module: string, subTab: string) => void;
}

function InsightsRail({ collapsed, onToggle, data, activeCategory, onCategoryChange, onNavigate }: InsightsRailProps) {
  if (collapsed) {
    return (
      <button
        type="button"
        onClick={onToggle}
        title="Expand Insights panel"
        aria-label="Expand Insights panel"
        className="sticky top-4 flex w-[68px] flex-col items-center gap-2 rounded-lg border border-brand-border bg-white px-2 py-4 transition-shadow hover:shadow-md"
        style={{ boxShadow: "0 0 20px 2px rgba(218,119,86,0.4)" }}
      >
        <span
          className="flex h-9 w-9 items-center justify-center rounded-full"
          style={{ background: "rgba(218,119,86,0.15)", color: "#5A4BE0" }}
        >
          <Lightbulb className="h-4 w-4" />
        </span>
        <span className="text-brand-body-5 font-semibold text-brand-text">Insights</span>
        <span className="animate-pulse rounded-full px-2 py-0.5 text-[10px] font-bold text-white" style={{ background: "#5A4BE0" }}>
          {INSIGHT_GLOW_TOTAL}
        </span>
      </button>
    );
  }

  return (
    <div className="sticky top-4 flex w-[300px] max-h-[calc(100vh-230px)] flex-shrink-0 flex-col overflow-y-auto rounded-lg border border-brand-border bg-white">
      <div className="flex items-center justify-between border-b border-brand-border px-4 py-3">
        <div>
          <div className="flex items-center gap-1.5 text-brand-body-3 font-bold text-brand-text">
            <Lightbulb className="h-4 w-4 text-brand" />
            {data.title}
          </div>
          <div className="text-brand-body-5 text-brand-text-light">{data.subtitle}</div>
        </div>
        <button
          type="button"
          onClick={onToggle}
          title="Collapse insights rail"
          aria-label="Collapse insights rail"
          className="rounded p-1 text-brand-text-light transition-colors hover:text-brand-text"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <div className="pb-2">
        {data.categories.map((cat) => {
          const isOpen = activeCategory === cat.key;
          const tone = INSIGHT_CATEGORY_TONE_STYLES[cat.tone];
          return (
            <div key={cat.key} className="mb-1 px-1">
              <button
                type="button"
                onClick={() => onCategoryChange(isOpen ? "" : cat.key)}
                className="flex w-full items-center gap-2 rounded-md px-2 py-1.5 transition-colors hover:bg-brand-light"
              >
                <span className="flex-1 text-left text-brand-body-4 font-semibold text-brand-text">{cat.title}</span>
                <span className="rounded-full px-2 py-0.5 text-[10px] font-bold" style={{ background: tone.bg, color: tone.color }}>
                  {cat.count}
                </span>
                <ChevronDown className={cn("h-3.5 w-3.5 text-brand-text-light transition-transform", isOpen && "rotate-180")} />
              </button>
              {isOpen && (
                <div className="pl-2 pr-1">
                  <div className="mb-1 text-[10px]" style={{ color: "#798C5E" }}>{cat.summary}</div>
                  {cat.items.length === 0 ? (
                    <div className="px-1 py-1.5 text-[10px] italic" style={{ color: "#798C5E" }}>
                      No recent structural changes detected.
                    </div>
                  ) : (
                    cat.items.map((item, idx) => {
                      const p = INSIGHT_ITEM_TONE_STYLES[item.priorityTone];
                      return (
                        <button
                          key={idx}
                          type="button"
                          onClick={() => onNavigate(item.module, item.subTab)}
                          className="flex w-full items-center justify-between gap-2 rounded px-1.5 py-1 text-left transition-colors hover:bg-brand-light"
                        >
                          <span className="text-brand-body-5 leading-snug text-brand-text">
                            <span className="mr-1 rounded px-1 py-px text-[9px] font-bold" style={{ background: p.bg, color: p.color }}>
                              {item.priority}
                            </span>
                            {item.label}
                          </span>
                          <span className="flex flex-shrink-0 items-center gap-1.5">
                            {item.isNew && (
                              <span className="rounded px-1 py-px text-[8px] font-bold" style={{ background: "rgba(16,140,114,0.12)", color: "#12A150" }}>
                                <span className="mr-0.5 inline-block h-1 w-1 animate-pulse rounded-full bg-current" />
                                NEW
                              </span>
                            )}
                            <span className="text-[9px]" style={{ color: "#888780" }}>{item.age}</span>
                            <span className="text-[10px]" style={{ color: "#798C5E" }}>→</span>
                          </span>
                        </button>
                      );
                    })
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

export default function RevampDashboardPage() {
  // "My Dashboard" is pinned first in MODULES so its tab renders first, but the page should land on
  // Maintenance by default, not an (often empty) My Dashboard. Its first sub-tab (Tickets) opens with it.
  const [activeModule, setActiveModule] = useState<string>("maintenance");
  const current = MODULES.find((m) => m.key === activeModule) ?? MODULES[0];
  const [activeSubTab, setActiveSubTab] = useState<string>(current.subTabs[0]);
  const [goldenActive, setGoldenActive] = useState(false);
  const [redFlagActive, setRedFlagActive] = useState(false);
  // The Insights panel starts collapsed on every load; the user expands it on demand.
  const [railCollapsed, setRailCollapsed] = useState(true);
  const [activeInsightCategory, setActiveInsightCategory] = useState("");
  const insightRailData = useMemo(() => getInsightRailData(activeModule), [activeModule]);
  useEffect(() => {
    setActiveInsightCategory(insightRailData.categories[0]?.key ?? "");
  }, [insightRailData]);
  const tabsRef = useRef<HTMLDivElement>(null);
  const isMyDashboardModule = activeModule === MY_DASHBOARD_MODULE_KEY;
  const myDashboardCards = useMyDashboardStore((s) => s.cards);
  const myDashboardLastSavedAt = useMyDashboardStore((s) => s.lastSavedAt);
  const markMyDashboardSaved = useMyDashboardStore((s) => s.markSaved);
  const setMyDashboardServerId = useMyDashboardStore((s) => s.setServerId);
  const addMyDashboardCard = useMyDashboardStore((s) => s.addCard);
  const updateMyDashboardCardLayout = useMyDashboardStore((s) => s.updateCardLayout);
  const [isSavingDashboard, setIsSavingDashboard] = useState(false);
  const savedMaintenanceKeys = useMemo(
    () => new Set(myDashboardCards.filter((c) => c.moduleKey === "maintenance").map((c) => c.chartId)),
    [myDashboardCards]
  );
  const savedSafetyKeys = useMemo(
    () => new Set(myDashboardCards.filter((c) => c.moduleKey === "safety").map((c) => c.chartId)),
    [myDashboardCards]
  );
  const savedFinanceKeys = useMemo(
    () => new Set(myDashboardCards.filter((c) => c.moduleKey === "finance").map((c) => c.chartId)),
    [myDashboardCards]
  );
  const savedCrmKeys = useMemo(
    () => new Set(myDashboardCards.filter((c) => c.moduleKey === "crm").map((c) => c.chartId)),
    [myDashboardCards]
  );
  const savedTransitioningKeys = useMemo(
    () => new Set(myDashboardCards.filter((c) => c.moduleKey === "transitioning").map((c) => c.chartId)),
    [myDashboardCards]
  );
  const savedOverviewKeys = useMemo(
    () => new Set(myDashboardCards.filter((c) => c.moduleKey === "overview").map((c) => c.chartId)),
    [myDashboardCards]
  );
  const savedUtilityKeys = useMemo(
    () => new Set(myDashboardCards.filter((c) => c.moduleKey === "utility").map((c) => c.chartId)),
    [myDashboardCards]
  );
  const savedSecurityKeys = useMemo(
    () => new Set(myDashboardCards.filter((c) => c.moduleKey === "security").map((c) => c.chartId)),
    [myDashboardCards]
  );
  const savedVasKeys = useMemo(
    () => new Set(myDashboardCards.filter((c) => c.moduleKey === "vas").map((c) => c.chartId)),
    [myDashboardCards]
  );

  // Fetch this user's persisted /dashboard_layouts as soon as My Dashboard opens — not just
  // after "Save Dashboard" — and rebuild any card that was saved from another browser/session
  // (so it isn't just sitting server-side invisibly), classifying its module from the chart_code
  // itself since the backend row doesn't store moduleKey/subTab. Cards that already exist locally
  // just get their serverId attached, so a later Save PATCHes instead of duplicating them.
  useEffect(() => {
    if (!isMyDashboardModule) return;
    const userId = getRevampUserId();
    if (!userId) return;
    let cancelled = false;
    fetchDashboardLayouts(userId)
      .then((rows) => {
        if (cancelled) return;
        const localChartIds = new Set(myDashboardCards.map((c) => c.chartId));
        // API returns newest-first, so the first row seen for a given chart_code is the one to
        // keep — a legacy duplicate row (e.g. an old un-prefixed "category-table" alongside the
        // current "fm-category-table") should be skipped entirely, not overwrite its serverId.
        const seenThisRun = new Set<string>();
        rows.forEach((row) => {
          if (!row.chart_code) return;
          const canonicalChartId = row.chart_code.startsWith("fm-") ? row.chart_code : `fm-${row.chart_code}`;
          if (seenThisRun.has(canonicalChartId)) return;
          seenThisRun.add(canonicalChartId);

          if (localChartIds.has(canonicalChartId)) {
            setMyDashboardServerId(canonicalChartId, row.id);
            return;
          }
          if (localChartIds.has(row.chart_code)) {
            setMyDashboardServerId(row.chart_code, row.id);
            return;
          }

          const classified = classifyChartCode(row.chart_code);
          if (!classified) {
            console.warn(`My Dashboard: chart_code "${row.chart_code}" doesn't match any known module — skipping.`);
            return;
          }
          addMyDashboardCard({
            chartId: canonicalChartId,
            label: formatChartLabel(classified.key),
            moduleKey: classified.moduleKey,
            subTab: "",
            height: row.height ?? (classified.defaultLayout ? String(classified.defaultLayout.h) : ""),
            width: row.width ?? (classified.defaultLayout ? String(classified.defaultLayout.w) : ""),
            position:
              row.position ??
              (classified.defaultLayout ? `${classified.defaultLayout.x},${classified.defaultLayout.y}` : ""),
          });
          setMyDashboardServerId(canonicalChartId, row.id);
        });
      })
      .catch((error) => {
        console.error("Error fetching dashboard layouts:", error);
      });
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isMyDashboardModule]);

  // My Dashboard has no sub-tabs of its own — it's a single composite view stacking whichever
  // of Maintenance/Safety/Finance/CRM the user has actually saved cards from (see the block
  // right after this ternary chain), so it piggybacks on isTicketsView to reuse the Maintenance
  // grid JSX below without duplicating it, and is handled separately for Safety/Finance/CRM.
  const isTicketsView =
    (activeModule === "maintenance" &&
      (activeSubTab === "Tickets" ||
        activeSubTab === "Assets" ||
        activeSubTab === "Audit" ||
        activeSubTab === "AMC" ||
        activeSubTab === "Checklists" ||
        activeSubTab === "Inventory" ||
        activeSubTab === "Waste" ||
        activeSubTab === "Attendance" ||
        activeSubTab === "Survey" ||
        activeSubTab === "Vendor")) ||
    isMyDashboardModule;
  const isSafetyView = activeModule === "safety";
  const isFinanceView = activeModule === "finance";
  const isCrmView = activeModule === "crm";
  const isTransitioningView = activeModule === "transitioning";
  const isOverviewView = activeModule === "overview";
  const isUtilityView = activeModule === "utility";
  const isSecurityView = activeModule === "security";
  const isVasView = activeModule === "vas";

  const maintenanceSectionRefs = useRef<Record<string, HTMLDivElement | null>>({});
  const registerMaintenanceSectionRef = (key: string) => (el: HTMLDivElement | null) => {
    maintenanceSectionRefs.current[key] = el;
  };
  const navRef = useRef<HTMLDivElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!isTicketsView) return;
    const el = maintenanceSectionRefs.current[activeSubTab];
    const container = scrollRef.current;
    if (!el || !container) return;
    const top = el.getBoundingClientRect().top - container.getBoundingClientRect().top - 12;
    container.scrollTo({ top: Math.max(0, top), behavior: "smooth" });
  }, [activeSubTab, isTicketsView]);

  const [ticketsLayout, setTicketsLayout] = useState<GridLayout.Layout[]>(() =>
    reconcileLayout(loadStoredLayout())
  );

  const persistTicketsLayout = (layout: GridLayout.Layout[]) => {
    setTicketsLayout(layout);
    localStorage.setItem(TICKETS_GRID_STORAGE_KEY, JSON.stringify(layout));
  };

  const ticketsGridRootRef = useRef<HTMLDivElement | null>(null);
  const { applyFit: applyTicketsFit, markManual: markTicketsManual, clearManual: clearTicketsManual } = useAutoFitGrid(
    ticketsGridRootRef,
    { storageKey: TICKETS_GRID_STORAGE_KEY, equalGroups: [["audit-open-observations", "audit-score", "audit-asset-completion-pct", "audit-missing-assets", "audit-missing-docs", "audit-qr-compliance"], ["asset-hero-total", "asset-hero-good", "asset-hero-fair", "asset-hero-bad", "asset-hero-health", "asset-hero-replacement"], ["hero-sla", "hero-customer", "hero-internal"], ["csat", "escalation"], ["by-user", "by-dept", "by-tenant"]], resetKey: `${activeModule}-${activeSubTab}` }
  );

  const resetTicketsLayout = () => {
    clearTicketsManual();
    localStorage.removeItem(TICKETS_GRID_STORAGE_KEY);
    setTicketsLayout(DEFAULT_TICKETS_LAYOUT);
  };

  // My Dashboard's own layout for the Maintenance cards it's showing — positioned from each
  // card's saved height/width/position, falling back to the grid's coded default — completely
  // separate from `ticketsLayout`/TICKETS_GRID_STORAGE_KEY so rearranging cards here never
  // touches the real Maintenance tab's own saved layout.
  const myDashboardMaintenanceLayout: GridLayout.Layout[] = useMemo(() => {
    if (!isMyDashboardModule) return [];
    return myDashboardCards
      .filter((c) => c.moduleKey === "maintenance")
      .map((c) => {
        const key = c.chartId.replace(/^fm-/, "");
        const fallback = MAINTENANCE_LAYOUT_BY_KEY.get(key);
        const [x, y] = c.position.split(",").map(Number);
        return {
          i: key,
          x: Number.isFinite(x) ? x : (fallback?.x ?? 0),
          y: Number.isFinite(y) ? y : (fallback?.y ?? 0),
          w: Number(c.width) || fallback?.w || 6,
          h: Number(c.height) || fallback?.h || 3,
          minW: fallback?.minW,
          minH: fallback?.minH,
        };
      });
  }, [isMyDashboardModule, myDashboardCards]);

  const handleMyDashboardMaintenanceLayoutChange = (nextLayout: GridLayout.Layout[]) => {
    nextLayout.forEach((item) => {
      const chartId = `fm-${item.i}`;
      const card = myDashboardCards.find((c) => c.chartId === chartId);
      if (!card) return;
      const height = String(item.h);
      const width = String(item.w);
      const position = `${item.x},${item.y}`;
      if (height === card.height && width === card.width && position === card.position) return;
      updateMyDashboardCardLayout(chartId, { height, width, position });
      if (card.serverId) {
        updateDashboardLayout(card.serverId, { chart_code: chartId, height, width, position }).catch((error) => {
          console.error(`Failed to save layout for ${chartId}:`, error);
        });
      }
    });
  };

  // --- Tickets section: dynamic site scope, date range, and live API data ---
  const [allowedSites, setAllowedSites] = useState<SiteOption[]>([]);
  const [sitesLoading, setSitesLoading] = useState(true);
  const [sitesError, setSitesError] = useState<string | null>(null);

  useEffect(() => {
    const userId = localStorage.getItem("userId") ?? localStorage.getItem("user_id") ?? "";
    if (!userId) {
      setSitesLoading(false);
      setSitesError("No logged-in user found — cannot resolve allowed sites.");
      return;
    }
    let cancelled = false;
    setSitesLoading(true);
    fetchAllowedSites(userId)
      .then((res) => {
        if (cancelled) return;
        const sites = (res.sites ?? [])
          .filter((s) => typeof s.id === "number")
          .map((s) => ({ id: s.id as number, name: s.name ?? `Site ${s.id}` }));
        setAllowedSites(sites);
        if (sites.length === 0) setSitesError("No sites are allowed for this user.");
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        setSitesError(err instanceof Error ? err.message : "Failed to load allowed sites.");
      })
      .finally(() => {
        if (!cancelled) setSitesLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const [dashboardDateRange, setDashboardDateRange] = useState<{ from: Date; to: Date }>(getDefaultDashboardDateRange);
  const [periodPopupOpen, setPeriodPopupOpen] = useState(false);
  const [periodPopupMode, setPeriodPopupMode] = useState<PeriodMode>("range");
  const navigate = useNavigate();
  const headerUser = useMemo(getHeaderUser, []);
  const periodWrapRef = useRef<HTMLDivElement>(null);
  const filtersWrapRef = useRef<HTMLDivElement>(null);
  const [filtersPopupOpen, setFiltersPopupOpen] = useState(false);
  useDismissOnOutsideClick(periodWrapRef, periodPopupOpen, () => setPeriodPopupOpen(false));
  useDismissOnOutsideClick(filtersWrapRef, filtersPopupOpen, () => setFiltersPopupOpen(false));
  const [searchPopupOpen, setSearchPopupOpen] = useState(false);
  const [appliedBuilding, setAppliedBuilding] = useState("all");
  const [appliedCategory, setAppliedCategory] = useState("all");
  const [appliedSite, setAppliedSite] = useState(() => {
    const stored = localStorage.getItem("selecteSiteIdsDashboard");
    return stored && !stored.includes(",") ? stored : "all";
  });
  const [headerSearchQuery, setHeaderSearchQuery] = useState("");

  useEffect(() => {
    if (sitesLoading || allowedSites.length === 0) return;
    const stored = localStorage.getItem("selecteSiteIdsDashboard");
    const validStoredSite =
      typeof stored === "string" &&
      !stored.includes(",") &&
      allowedSites.some((site) => String(site.id) === stored)
        ? stored
        : "all";
    setAppliedSite(validStoredSite);
  }, [allowedSites, sitesLoading]);

  const handleSiteChange = (site: string) => {
    setAppliedSite(site);
    const siteIds =
      site === "all" ? allowedSites.map((allowedSite) => allowedSite.id).join(",") : site;
    localStorage.setItem("selecteSiteIdsDashboard", siteIds);
  };

  // The Site filter narrows the `site_id` query sent to every /fm_dashboard endpoint (server-side),
  // so each module re-fetches for just that site instead of filtering rows client-side.
  const dashboardSiteIds = useMemo(
    () => (appliedSite === "all" ? allowedSites.map((st) => st.id) : allowedSites.filter((st) => String(st.id) === appliedSite).map((st) => st.id)),
    [allowedSites, appliedSite]
  );

  const dashboardFromDate = useMemo(() => formatApiDate(dashboardDateRange.from), [dashboardDateRange.from]);
  const dashboardToDate = useMemo(() => formatApiDate(dashboardDateRange.to), [dashboardDateRange.to]);

  const {
    data: ticketsApiData,
    loading: ticketsLoading,
    error: ticketsError,
  } = useTicketsDashboardData({
    siteIds: dashboardSiteIds,
    fromDate: dashboardFromDate,
    toDate: dashboardToDate,
    enabled: isTicketsView && !sitesLoading && dashboardSiteIds.length > 0,
  });

  const {
    data: assetsApiData,
    loading: assetsLoading,
    error: assetsError,
  } = useAssetsDashboardData({
    siteIds: dashboardSiteIds,
    fromDate: dashboardFromDate,
    toDate: dashboardToDate,
    enabled: isTicketsView && !sitesLoading && dashboardSiteIds.length > 0,
  });

  const {
    data: auditApiData,
    loading: auditLoading,
    error: auditError,
  } = useAuditDashboardData({
    siteIds: dashboardSiteIds,
    fromDate: dashboardFromDate,
    toDate: dashboardToDate,
    enabled: isTicketsView && !sitesLoading && dashboardSiteIds.length > 0,
  });

  const {
    data: amcApiData,
    loading: amcLoading,
    error: amcError,
  } = useAmcDashboardData({
    siteIds: dashboardSiteIds,
    fromDate: dashboardFromDate,
    toDate: dashboardToDate,
    enabled: isTicketsView && !sitesLoading && dashboardSiteIds.length > 0,
  });

  const {
    data: checklistsApiData,
    loading: checklistsLoading,
    error: checklistsError,
  } = useChecklistsDashboardData({
    siteIds: dashboardSiteIds,
    fromDate: dashboardFromDate,
    toDate: dashboardToDate,
    enabled: isTicketsView && !sitesLoading && dashboardSiteIds.length > 0,
  });

  const {
    data: inventoryApiData,
    loading: inventoryLoading,
    error: inventoryError,
  } = useInventoryDashboardData({
    siteIds: dashboardSiteIds,
    fromDate: dashboardFromDate,
    toDate: dashboardToDate,
    enabled: isTicketsView && !sitesLoading && dashboardSiteIds.length > 0,
  });

  const {
    data: wasteApiData,
    loading: wasteLoading,
    error: wasteError,
  } = useWasteDashboardData({
    siteIds: dashboardSiteIds,
    fromDate: dashboardFromDate,
    toDate: dashboardToDate,
    enabled: isTicketsView && !sitesLoading && dashboardSiteIds.length > 0,
  });

  const {
    data: attendanceApiData,
    loading: attendanceLoading,
    error: attendanceError,
  } = useAttendanceDashboardData({
    siteIds: dashboardSiteIds,
    fromDate: dashboardFromDate,
    toDate: dashboardToDate,
    enabled: isTicketsView && !sitesLoading && dashboardSiteIds.length > 0,
  });

  const [selectedSurveyId, setSelectedSurveyId] = useState<string>("all");
  const [surveyCsatPeriod, setSurveyCsatPeriod] = useState<SurveyCsatPeriod>("weekly");
  const [surveyTrendPeriod, setSurveyTrendPeriod] = useState<SurveyCsatPeriod>("weekly");
  const [surveyTimingPeriod, setSurveyTimingPeriod] = useState<SurveyCsatPeriod>("weekly");
  const {
    data: surveyApiData,
    surveyTitles,
    csatBreakdown: surveyCsatRows,
    csatLoading: surveyCsatLoading,
    trend: surveyTrendRows,
    trendLoading: surveyTrendLoading,
    timing: surveyTiming,
    timingLoading: surveyTimingLoading,
    loading: surveyLoading,
    error: surveyError,
  } = useSurveyDashboardData({
    surveyId: selectedSurveyId === "all" ? null : selectedSurveyId,
    csatPeriod: surveyCsatPeriod,
    trendPeriod: surveyTrendPeriod,
    timingPeriod: surveyTimingPeriod,
    siteIds: dashboardSiteIds,
    fromDate: dashboardFromDate,
    toDate: dashboardToDate,
    enabled: isTicketsView && !sitesLoading && dashboardSiteIds.length > 0,
  });

  const {
    data: vendorApiData,
    loading: vendorLoading,
    error: vendorError,
  } = useVendorDashboardData({
    siteIds: dashboardSiteIds,
    fromDate: dashboardFromDate,
    toDate: dashboardToDate,
    enabled: isTicketsView && !sitesLoading && dashboardSiteIds.length > 0,
  });

  const {
    data: permitsApiData,
    loading: permitsLoading,
    error: permitsError,
  } = usePermitsDashboardData({
    siteIds: dashboardSiteIds,
    fromDate: dashboardFromDate,
    toDate: dashboardToDate,
    enabled: (isSafetyView || (isMyDashboardModule && savedSafetyKeys.size > 0)) && !sitesLoading && dashboardSiteIds.length > 0,
  });

  const {
    data: incidentsApiData,
    loading: incidentsLoading,
    error: incidentsError,
  } = useIncidentsDashboardData({
    siteIds: dashboardSiteIds,
    fromDate: dashboardFromDate,
    toDate: dashboardToDate,
    enabled: (isSafetyView || (isMyDashboardModule && savedSafetyKeys.size > 0)) && !sitesLoading && dashboardSiteIds.length > 0,
  });

  const {
    data: crmApiData,
    loading: crmLoading,
    error: crmError,
  } = useCrmDashboardData({
    siteIds: dashboardSiteIds,
    fromDate: dashboardFromDate,
    toDate: dashboardToDate,
    enabled: (isCrmView || (isMyDashboardModule && savedCrmKeys.size > 0)) && !sitesLoading && dashboardSiteIds.length > 0,
  });

  // Debug: log when CRM view changes
  useEffect(() => {
    console.log("[RevampDashboard] CRM state:", {
      isCrmView,
      isMyDashboardModule,
      savedCrmKeys_size: savedCrmKeys.size,
      sitesLoading,
      dashboardSiteIds_length: dashboardSiteIds.length,
      crmEnabled: (isCrmView || (isMyDashboardModule && savedCrmKeys.size > 0)) && !sitesLoading && dashboardSiteIds.length > 0,
      crmLoading,
      crmError,
      dashboardFromDate,
      dashboardToDate,
    });
  }, [isCrmView, isMyDashboardModule, savedCrmKeys.size, sitesLoading, dashboardSiteIds.length, crmLoading, crmError, dashboardFromDate, dashboardToDate]);

  const {
    data: financeApiData,
    loading: financeLoading,
    error: financeError,
  } = useFinanceDashboardData({
    siteIds: dashboardSiteIds,
    fromDate: dashboardFromDate,
    toDate: dashboardToDate,
    enabled: (isFinanceView || (isMyDashboardModule && savedFinanceKeys.size > 0)) && !sitesLoading && dashboardSiteIds.length > 0,
  });

  const {
    data: securityApiData,
    errors: securityErrors,
    loading: securityLoading,
    error: securityError,
  } = useSecurityDashboardData({
    siteIds: dashboardSiteIds,
    fromDate: dashboardFromDate,
    toDate: dashboardToDate,
    enabled: (isSecurityView || (isMyDashboardModule && savedSecurityKeys.size > 0)) && !sitesLoading && dashboardSiteIds.length > 0,
  });

  const {
    data: utilityApiData,
    errors: utilityErrors,
    loading: utilityLoading,
    error: utilityError,
  } = useUtilityDashboardData({
    siteIds: dashboardSiteIds,
    fromDate: dashboardFromDate,
    toDate: dashboardToDate,
    enabled: (isUtilityView || (isMyDashboardModule && savedUtilityKeys.size > 0)) && !sitesLoading && dashboardSiteIds.length > 0,
  });

  const {
    data: vasApiData,
    errors: vasErrors,
    loading: vasLoading,
    error: vasError,
  } = useVasDashboardData({
    siteIds: dashboardSiteIds,
    fromDate: dashboardFromDate,
    toDate: dashboardToDate,
    enabled: (isVasView || (isMyDashboardModule && savedVasKeys.size > 0)) && !sitesLoading && dashboardSiteIds.length > 0,
  });

  // Which section(s) failed to load — each one gets its own toast naming the
  // card/API that failed, instead of one generic banner above the grid.
  const failedSections = useMemo(
    () =>
      [
        { label: "Allowed Sites", error: sitesError },
        { label: "Tickets", error: ticketsError },
        { label: "Assets", error: assetsError },
        { label: "Audit", error: auditError },
        { label: "AMC", error: amcError },
        { label: "Checklists", error: checklistsError },
        { label: "Inventory", error: inventoryError },
        { label: "Waste", error: wasteError },
        { label: "Attendance", error: attendanceError },
        { label: "Survey", error: surveyError },
        { label: "Vendor", error: vendorError },
        { label: "Permits", error: permitsError },
        { label: "Incidents", error: incidentsError },
        { label: "CRM", error: crmError },
        { label: "Finance", error: financeError },
        { label: "Security", error: securityError },
        { label: "Utility", error: utilityError },
        { label: "Value Added Services", error: vasError },
      ].filter((s): s is { label: string; error: string } => s.error !== null),
    [
      sitesError,
      ticketsError,
      assetsError,
      auditError,
      amcError,
      checklistsError,
      inventoryError,
      wasteError,
      attendanceError,
      surveyError,
      vendorError,
      permitsError,
      incidentsError,
      crmError,
      financeError,
      securityError,
      utilityError,
      vasError,
    ]
  );
  const shownFailedSectionLabelsRef = useRef<Set<string>>(new Set());

  useEffect(() => {
    failedSections.forEach((section) => {
      if (!shownFailedSectionLabelsRef.current.has(section.label)) {
        const raw = section.error;
        const short = /<\s*(!doctype|html)/i.test(raw)
          ? "Server returned an error page"
          : raw.length > 120
            ? `${raw.slice(0, 120)}…`
            : raw;
        toast.error(`${section.label} failed to load`, { description: short });
      }
    });
    shownFailedSectionLabelsRef.current = new Set(failedSections.map((s) => s.label));
  }, [failedSections]);

  const ticketsOverview = ticketsApiData.overview;
  const ticketsTrends = ticketsApiData.trends;
  const ticketsBreakdown = ticketsApiData.breakdown;
  const ticketsWorkforce = ticketsApiData.workforce;
  const ticketsQuality = ticketsApiData.quality;
  const ticketKpis = ticketsOverview?.kpis ?? null;

  const poolCompositionData = useMemo(() => {
    const pc = ticketsOverview?.pool_composition;
    if (!pc) return [];
    return [
      { name: "Pending", value: pc.pending },
      { name: "In Progress", value: pc.in_progress },
      { name: "On Hold", value: pc.on_hold },
      { name: "Closed", value: pc.closed },
    ];
  }, [ticketsOverview]);
  const poolTotal = ticketsOverview?.pool_composition.total ?? 0;

  // Tickets category names come back padded ("ELECTRICAL SYSTEM "), so compare trimmed.
  const matchesCategoryFilter = (name: string) => appliedCategory === "all" || (name ?? "").trim() === appliedCategory.trim();

  // tickets_category_comparison is the dedicated per-category status source; the older
  // tickets_breakdown.by_category stays as a fallback if that endpoint returned nothing.
  const categoryStackData = useMemo(() => {
    const comparison = ticketsApiData.categoryComparison;
    const rows = comparison.length
      ? comparison.map((c) => ({
          category: (c.name ?? "").trim().replace(/\s+/g, " ") || `Category ${c.category_type_id}`,
          pending: c.status_count.pending,
          inProgress: c.status_count.in_progress,
          onHold: c.status_count.on_hold,
          closed: c.status_count.closed,
        }))
      : (ticketsBreakdown?.by_category ?? []).map((c) => ({
          category: (c.name ?? "").trim().replace(/\s+/g, " ") || `Category ${c.category_type_id}`,
          pending: c.status_breakdown.pending,
          inProgress: c.status_breakdown.in_progress,
          onHold: c.status_breakdown.on_hold,
          closed: c.status_breakdown.closed,
        }));
    return rows.filter((r) => matchesCategoryFilter(r.category));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ticketsApiData.categoryComparison, ticketsBreakdown, appliedCategory]);

  const categoryTableData: CategoryRow[] = useMemo(
    () =>
      (ticketsBreakdown?.by_category ?? []).filter((c) => matchesCategoryFilter(c.name)).map((c) => {
        const trend = vsLastMonthDisplay(c.vs_last_month_percent);
        const ageingDays = Math.round(parseFloat(c.avg_ageing_days) || 0);
        return {
          category: (c.name ?? "").trim(),
          total: c.total,
          tatBreach: c.tat_breach_percent,
          tatTone: tatBreachTone(c.tat_breach_percent),
          trendDisplay: trend.display,
          trendTone: trend.tone,
          ageing: `${ageingDays}d`,
          ageingHighlight: ageingDays >= 60,
        };
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [ticketsBreakdown, appliedCategory]
  );

  const ticketsByTenantRows = useMemo(() => {
    const tenants = ticketsApiData.byTenant
      .slice()
      .sort((a, b) => b.ticket_count - a.ticket_count)
      .map((tenant) => ({
        ...tenant,
        label: (tenant.name ?? "").trim().replace(/\s+/g, " ") || `Tenant ${tenant.entity_id}`,
      }));
    const labelCounts = new Map<string, number>();
    tenants.forEach(({ label }) => {
      const key = label.toLowerCase();
      labelCounts.set(key, (labelCounts.get(key) ?? 0) + 1);
    });

    return tenants.map(({ entity_id, label, ticket_count }) => ({
      label: (labelCounts.get(label.toLowerCase()) ?? 0) > 1 ? `${label} (#${entity_id})` : label,
      value: ticket_count.toLocaleString(),
    }));
  }, [ticketsApiData.byTenant]);
  const ticketsCsat = ticketsApiData.csat;
  const ticketsApproachingEscalation = ticketsApiData.approachingEscalation;

  const replyResolutionData = useMemo(
    () =>
      (ticketsTrends?.first_reply_vs_resolution.data ?? []).map((d) => ({
        month: formatMonthLabel(d.month),
        replyHrs: Number(d.avg_reply_hrs) || 0,
        resolutionDays: d.avg_resolution_days == null ? 0 : Number(d.avg_resolution_days) || 0,
      })),
    [ticketsTrends]
  );

  const slaBreach = ticketsTrends?.sla_breach ?? null;
  const slaBreachChartData = useMemo(
    () => (slaBreach?.data ?? []).map((d) => ({ month: formatMonthLabel(d.month), breaches: d.breach_count })),
    [slaBreach]
  );

  const resolvedAgeTierData = ticketsTrends?.resolved_by_age_tier ?? [];
  const unresolvedAgeTierData = ticketsTrends?.unresolved_by_age_tier ?? [];

  const heatmapDays = ticketsTrends?.volume_heatmap.days ?? HEATMAP_DAYS_FALLBACK;
  const heatmapHours = ticketsTrends?.volume_heatmap.hours ?? HEATMAP_HOURS_FALLBACK;
  const heatmapData = ticketsTrends?.volume_heatmap.data ?? [];

  const techWorkload = ticketsWorkforce?.technician_workload ?? null;
  const techWorkloadData = useMemo(
    () =>
      (techWorkload?.data ?? [])
        .slice()
        .sort((a, b) => b.open_ticket_count - a.open_ticket_count)
        .map((t) => ({ tech: (t.name ?? "").trim().replace(/\s+/g, " "), count: t.open_ticket_count })),
    [techWorkload]
  );

  const goldenRedFlag = ticketsWorkforce?.golden_red_flag_by_person ?? null;
  const goldenRedFlagData = useMemo(
    () =>
      (goldenRedFlag?.data ?? []).map((p, i) => ({
        person: p.name ?? p.user_name ?? `User ${i + 1}`,
        golden: Number(p.golden_avg_age_days ?? p.golden ?? 0),
        redFlag: Number(p.red_flag_avg_age_days ?? p.red_flag ?? 0),
      })),
    [goldenRedFlag]
  );
  const siteWideAvgAgeDays = ticketKpis?.site_wide_avg_age_days ?? goldenRedFlag?.site_wide_avg_age_days ?? "0";
  const goldenAgedRows = useMemo(
    () =>
      goldenRedFlagData
        .filter((p) => p.golden > Number(siteWideAvgAgeDays))
        .map((p) => ({ label: p.person, badge: { tone: "red" as TableBadgeTone, label: `${p.golden}d` } })),
    [goldenRedFlagData, siteWideAvgAgeDays]
  );

  const byUserRows = useMemo(
    () =>
      (ticketsBreakdown?.by_user ?? [])
        .slice()
        .sort((a, b) => b.ticket_count - a.ticket_count)
        .slice(0, 6)
        .map((u) => ({ label: u.name, value: String(u.ticket_count) })),
    [ticketsBreakdown]
  );
  const byDeptRows = useMemo(
    () =>
      (ticketsBreakdown?.by_department ?? [])
        .slice()
        .sort((a, b) => b.ticket_count - a.ticket_count)
        .slice(0, 6)
        .map((d) => ({ label: d.name, value: String(d.ticket_count) })),
    [ticketsBreakdown]
  );

  const locationVolumeData = useMemo(
    () => {
      const locations = (ticketsBreakdown?.by_location ?? [])
        .slice()
        .sort((a, b) => b.ticket_count - a.ticket_count)
        .map((location) => ({
          ...location,
          label: (location.name ?? "").trim().replace(/\s+/g, " ") || `Location ${location.tower_id}`,
        }));
      const labelCounts = new Map<string, number>();
      locations.forEach(({ label }) => {
        const key = label.toLowerCase();
        labelCounts.set(key, (labelCounts.get(key) ?? 0) + 1);
      });

      return locations.map(({ tower_id, label, ticket_count }) => ({
        location: (labelCounts.get(label.toLowerCase()) ?? 0) > 1 ? `${label} (#${tower_id})` : label,
        tickets: ticket_count,
      }));
    },
    [ticketsBreakdown]
  );

  const sourceOriginData = useMemo(
    () => (ticketsBreakdown?.by_source ?? []).map((s) => ({ source: s.source, tickets: s.ticket_count })),
    [ticketsBreakdown]
  );
  const sourceOriginColors = useMemo(
    () => sourceOriginData.map((s, i) => SOURCE_COLOR_MAP[s.source] ?? getVedaColor(i)),
    [sourceOriginData]
  );

  const repeatComplaintsData = useMemo(
    () =>
      (ticketsQuality?.repeat_complaints ?? []).map((r, i) => ({
        issue: r.issue ?? r.description ?? r.tenant ?? `Repeat complaint ${i + 1}`,
        count: Number(r.count ?? r.ticket_count ?? 0),
      })),
    [ticketsQuality]
  );

  const assetLinked = ticketsQuality?.asset_linked_tickets ?? null;
  const assetLinkedData = useMemo(
    () => (assetLinked?.assets ?? []).map((a) => ({ asset: a.name, count: a.ticket_count })),
    [assetLinked]
  );

  const peakHours = useMemo(() => ticketsTrends?.peak_hours ?? [], [ticketsTrends]);
  const peakHoursData = useMemo(
    () => peakHours.map((h) => ({ hour: `${String(h.hour).padStart(2, "0")}:00`, count: h.ticket_count })),
    [peakHours]
  );
  const busiestHour = useMemo(
    () =>
      peakHours.length
        ? peakHours.reduce((max, h) => (h.ticket_count > max.ticket_count ? h : max), peakHours[0])
        : null,
    [peakHours]
  );

  const smartInsightRows = useMemo(() => {
    const rows: { label: string; value: string }[] = [];
    rows.push({
      label: "Repeat Complaints",
      value: repeatComplaintsData[0]
        ? `${repeatComplaintsData[0].issue} (${repeatComplaintsData[0].count}x)`
        : "No repeat complaints in this period",
    });
    if (slaBreach) {
      rows.push({
        label: "SLA Breaches",
        value: `${slaBreach.percent_of_all_tickets}% breach rate · ${slaBreach.total_breaches} of ${slaBreach.total_tickets} tickets`,
      });
    }
    rows.push({
      label: "Frequent Asset-Related Tickets",
      value: assetLinkedData[0]
        ? `${assetLinkedData[0].asset}: ${assetLinkedData[0].count} tickets`
        : "No repeat asset-linked tickets",
    });
    if (ticketKpis) {
      rows.push({
        label: "Golden Tickets",
        value: `${ticketKpis.golden_open} open · avg age ${ticketKpis.golden_avg_age_days}d vs site-wide ${ticketKpis.site_wide_avg_age_days}d`,
      });
    }
    rows.push({
      label: "Technician Workload",
      value: techWorkloadData[0]
        ? `${techWorkloadData[0].tech} carrying the most: ${techWorkloadData[0].count} open`
        : "No open tickets currently assigned",
    });
    rows.push({
      label: "Peak Complaint Hour",
      value: busiestHour
        ? `${String(busiestHour.hour).padStart(2, "0")}:00 · ${busiestHour.ticket_count} tickets`
        : "Not enough data yet",
    });
    return rows;
  }, [repeatComplaintsData, slaBreach, assetLinkedData, ticketKpis, techWorkloadData, busiestHour]);

  // --- Assets section: derived from the live /fm_dashboard/assets/* endpoints ---
  const assetsOverview = assetsApiData.overview;
  const assetsCondition = assetsApiData.condition;
  const assetsCategory = assetsApiData.category;
  const assetsMaintenance = assetsApiData.maintenance;
  const assetHealth = assetsOverview?.asset_health ?? null;
  const breakdownRateRange = assetsOverview?.breakdown_rate_vs_range;
  const breakdownRate = breakdownRateRange?.current_percent ?? assetHealth?.breakdown_rate_percent;
  const breakdownRangeLabel = breakdownRateRange
    ? `${breakdownRateRange.healthy_min_percent}–${breakdownRateRange.healthy_max_percent}%`
    : null;
  const breakdownRateInsight = breakdownRateRange
    ? breakdownRateRange.current_percent > breakdownRateRange.healthy_max_percent
      ? "Breakdown rate sits above the acceptable range."
      : breakdownRateRange.current_percent < breakdownRateRange.healthy_min_percent
        ? "Breakdown rate sits below the acceptable range."
        : "Breakdown rate is within the acceptable range."
    : "Breakdown rate for the selected sites and date range.";

  const assetLifecycleData = useMemo(() => {
    if (!assetHealth) return [];
    const rows = [
      { name: "In Use", value: assetHealth.in_use },
      { name: "Breakdown", value: assetHealth.breakdown },
      { name: "Allocated", value: assetHealth.allocated },
      { name: "In Store", value: assetHealth.in_store },
      { name: "Disposed", value: assetHealth.disposed },
    ];
    if (assetHealth.unclassified > 0) rows.push({ name: "Unclassified", value: assetHealth.unclassified });
    return rows;
  }, [assetHealth]);

  const topCurrentlyDown = useMemo(() => assetsOverview?.top_currently_down ?? [], [assetsOverview]);

  const criticalBreakdownData = useMemo(() => {
    const c = assetsCondition?.critical_vs_noncritical_breakdown;
    if (!c) return [];
    return [
      { category: "Critical assets", rate: c.critical.breakdown_percent },
      { category: "Non-Critical assets", rate: c.non_critical.breakdown_percent },
    ];
  }, [assetsCondition]);

  const categoryAssetBreakdownData = useMemo(
    () =>
      (assetsCategory?.category_wise_breakdown ?? [])
        .filter((c) => appliedCategory === "all" || c.name === appliedCategory)
        .slice()
        .sort((a, b) => b.total - a.total)
        .slice(0, 10)
        .map((c) => ({ category: c.name, count: c.total })),
    [assetsCategory, appliedCategory]
  );

  const costByCategoryData = useMemo(
    () =>
      (assetsCategory?.cost_by_category ?? [])
        .filter((c) => c.total_cost > 0)
        .filter((c) => appliedCategory === "all" || c.name === appliedCategory)
        .slice()
        .sort((a, b) => b.total_cost - a.total_cost)
        .slice(0, 8)
        .map((c) => ({ category: c.name, value: Number((c.total_cost / 100000).toFixed(2)) })),
    [assetsCategory, appliedCategory]
  );

  const repeatOffendersRows = useMemo(
    () =>
      (assetsMaintenance?.top_repeat_offenders ?? []).map((a) => ({
        label: a.name,
        badge: {
          tone: (a.breakdown_count >= 3 ? "red" : "amber") as TableBadgeTone,
          label: `${a.breakdown_count}x breakdown · MTBF ${a.mtbf_days}d`,
        },
      })),
    [assetsMaintenance]
  );

  const highMaintenanceCostRows = useMemo(
    () =>
      (assetsMaintenance?.high_maintenance_cost_assets ?? [])
        .slice()
        .sort((a, b) => b.total_repair_cost - a.total_repair_cost)
        .slice(0, 6)
        .map((a) => ({
          label: a.name,
          badge: {
            tone: "amber" as TableBadgeTone,
            label: `₹${a.total_repair_cost.toLocaleString()}${
              a.repair_cost_ratio_percent !== null ? ` · ${a.repair_cost_ratio_percent}% ratio` : ""
            }`,
          },
        })),
    [assetsMaintenance]
  );

  const assetOwnershipCostRows = useMemo(
    () =>
      (assetsMaintenance?.asset_ownership_cost ?? [])
        .filter((a) => a.total_cost > 0)
        .slice()
        .sort((a, b) => b.total_cost - a.total_cost)
        .slice(0, 8)
        .map((a) => ({
          label: a.name,
          badge: {
            tone: "amber" as TableBadgeTone,
            label: `₹${a.total_cost.toLocaleString()} · repair ₹${a.repair_cost.toLocaleString()} + AMC ₹${a.amc_cost.toLocaleString()}`,
          },
        })),
    [assetsMaintenance]
  );

  const repairCostRatioData = useMemo(
    () =>
      (assetsMaintenance?.high_maintenance_cost_assets ?? [])
        .filter((a) => a.repair_cost_ratio_percent !== null)
        .map((a) => ({ asset: a.name, ratio: a.repair_cost_ratio_percent as number })),
    [assetsMaintenance]
  );

  // --- Audit section: derived from the live /fm_dashboard/audits/* endpoints ---
  const auditOverview = auditApiData.overview;
  const auditAssetCompliance = auditApiData.assetCompliance;
  const auditExecution = auditApiData.execution;
  const auditFindings = auditApiData.findings;
  const auditByType = useMemo(() => auditOverview?.by_type ?? [], [auditOverview]);
  const auditAssetType = useMemo(() => auditByType.find((t) => t.audit_type === "Asset") ?? null, [auditByType]);
  const auditVendorType = useMemo(() => auditByType.find((t) => t.audit_type === "Vendor") ?? null, [auditByType]);
  const auditOperationalType = useMemo(
    () => auditByType.find((t) => t.audit_type !== "Asset" && t.audit_type !== "Vendor") ?? null,
    [auditByType]
  );

  const auditStatusOverviewData = useMemo(() => {
    const sb = auditOverview?.status_breakdown;
    if (!sb) return [];
    return Object.entries(sb)
      .filter(([, value]) => value > 0)
      .map(([key, value]) => ({
        name: key.charAt(0).toUpperCase() + key.slice(1).replace("_", " "),
        value,
      }));
  }, [auditOverview]);

  const auditCompletionBarData = useMemo(
    () =>
      auditByType.map((t) => ({
        type: t.audit_type,
        pct: t.completion_percent,
        fraction: `${t.completed}/${t.total}`,
      })),
    [auditByType]
  );

  const auditExecutionConcentration = useMemo(
    () => (auditExecution?.execution_concentration ?? []).slice().sort((a, b) => b.share_percent - a.share_percent),
    [auditExecution]
  );
  const topAuditor = auditExecutionConcentration[0] ?? null;

  const auditFindingsBySite = useMemo(
    () =>
      (auditFindings?.findings_by_site ?? [])
        .slice()
        .sort((a, b) => (b.findings_count ?? 0) - (a.findings_count ?? 0)),
    [auditFindings]
  );
  const topFindingsSite = auditFindingsBySite[0] ?? null;

  const auditRedFlagRows = useMemo(() => {
    const rows: { label: string; badge: { tone: TableBadgeTone; label: string } }[] = [];
    if (auditOverview) {
      rows.push({
        label: "Overdue Audits",
        badge: { tone: "red", label: `${auditOverview.status_breakdown.overdue} of ${auditOverview.total_audits}` },
      });
    }
    if (topFindingsSite) {
      rows.push({
        label: "Site with Maximum Findings",
        badge: {
          tone: "red",
          label: `${topFindingsSite.site_name ?? "Unknown site"} — ${topFindingsSite.findings_count ?? 0} findings`,
        },
      });
    }
    return rows;
  }, [auditOverview, topFindingsSite]);

  const auditInsightRows = useMemo(() => {
    const rows: { label: string; value: string }[] = [];
    if (topAuditor) {
      rows.push({
        label: "Execution Concentration",
        value: `${topAuditor.name} runs ${topAuditor.share_percent}% of all audits`,
      });
    }
    if (auditOverview) {
      rows.push({
        label: "Audit Status Split",
        value: `${auditOverview.status_breakdown.overdue} overdue vs ${auditOverview.status_breakdown.completed} completed of ${auditOverview.total_audits} total`,
      });
    }
    if (auditAssetCompliance) {
      rows.push({
        label: "Asset Compliance Gap",
        value: `${auditAssetCompliance.assets_missing_documentation} of ${auditAssetCompliance.total_assets} assets missing documentation`,
      });
      rows.push({
        label: "QR/Barcode Compliance",
        value: `${auditAssetCompliance.qr_barcode_compliance.compliance_percent}% of assets are QR/barcode compliant`,
      });
    }
    return rows;
  }, [topAuditor, auditOverview, auditAssetCompliance]);

  const auditKpiRows: AuditKpiRow[] = useMemo(() => {
    const rows: AuditKpiRow[] = [];
    if (auditOverview) {
      rows.push({
        kpi: "Audit Compliance Score",
        formula: "Completed ÷ Scheduled × 100",
        value: `${auditOverview.audit_score_percent}%`,
        tone: auditScoreTone(auditOverview.audit_score_percent),
      });
      rows.push({
        kpi: "Total Audits",
        formula: "Count of all audits in scope",
        value: String(auditOverview.total_audits),
        tone: auditOverview.total_audits > 0 ? "green" : "grey",
      });
      rows.push({
        kpi: "Overdue Audits",
        formula: "Status = Overdue",
        value: String(auditOverview.status_breakdown.overdue),
        tone: auditOverview.status_breakdown.overdue > 0 ? "red" : "green",
      });
    }
    if (auditAssetType) {
      rows.push({
        kpi: "Asset Audit Completion %",
        formula: "Asset audits completed ÷ scheduled × 100",
        value: `${auditAssetType.completion_percent}% (${auditAssetType.completed}/${auditAssetType.total})`,
        tone: auditScoreTone(auditAssetType.completion_percent),
      });
    }
    if (auditAssetCompliance) {
      rows.push({
        kpi: "QR / Barcode Compliance %",
        formula: "Compliant assets ÷ Total assets × 100",
        value: `${auditAssetCompliance.qr_barcode_compliance.compliance_percent}%`,
        tone: auditScoreTone(auditAssetCompliance.qr_barcode_compliance.compliance_percent),
      });
    }
    rows.push({
      kpi: "Vendor Audit Pass Rate %",
      formula: "Vendor Passed ÷ Vendor Conducted × 100",
      value: "Not available — no pass/fail field in the audits API",
      tone: "grey",
    });
    rows.push({
      kpi: "CAPA Closure Rate %",
      formula: "Closed CAPA tasks ÷ Total CAPA tasks × 100",
      value: "Not available — CAPA isn't part of the audits API",
      tone: "grey",
    });
    return rows;
  }, [auditOverview, auditAssetType, auditAssetCompliance]);

  // --- AMC section: derived from the live /fm_dashboard/amc/* endpoints ---
  const amcOverview = amcApiData.overview;
  const amcExpiry = amcApiData.expiry;
  const amcVendor = amcApiData.vendor;
  const amcCoverage = amcApiData.coverage;

  const amcExpiryTimelineData = useMemo(() => {
    const t = amcExpiry?.expiry_timeline;
    if (!t) return [];
    return [
      { bucket: "Expired", count: t.expired },
      { bucket: "Expiring 0-30d", count: t.expiring_0_30 },
      { bucket: "Expiring 31-90d", count: t.expiring_31_90 },
      { bucket: "Active 90+ d", count: t.active_90_plus },
    ];
  }, [amcExpiry]);

  // amc_expiry.urgency_vs_criticality is one row per contract (days_to_expiry + criticality),
  // so the expiry buckets are computed here, in the same order as the timeline above.
  const amcUrgencyCriticalityData = useMemo(() => {
    const rows = amcExpiry?.urgency_vs_criticality ?? [];
    const bucketFor = (days: number | null) => {
      if (days === null || days === undefined) return null;
      if (days < 0) return "Expired";
      if (days <= 30) return "Expiring 0-30d";
      if (days <= 90) return "Expiring 31-90d";
      return "Active 90+ d";
    };
    const order = ["Expired", "Expiring 0-30d", "Expiring 31-90d", "Active 90+ d"];
    const buckets = new Map(order.map((b) => [b, { bucket: b, critical: 0, nonCritical: 0 }]));
    rows.forEach((r) => {
      // Older API: already aggregated as { expiry_bucket, count }; newer API: one row per contract.
      const key = r.expiry_bucket ?? bucketFor(r.days_to_expiry ?? null);
      if (!key) return;
      const entry = buckets.get(key) ?? { bucket: key, critical: 0, nonCritical: 0 };
      const amount = typeof r.count === "number" ? r.count : 1;
      if (r.criticality === "Critical") entry.critical += amount;
      else entry.nonCritical += amount;
      buckets.set(key, entry);
    });
    return Array.from(buckets.values())
      .sort((a, b) => {
        const ia = order.indexOf(a.bucket);
        const ib = order.indexOf(b.bucket);
        return (ia === -1 ? order.length : ia) - (ib === -1 ? order.length : ib);
      })
      .filter((b) => b.critical + b.nonCritical > 0);
  }, [amcExpiry]);

  // amc_overview.contract_split is either a list of { amc_type, count } (newer API) or the older
  // { asset_contracts, service_contracts } object — normalise both to chart rows.
  const amcContractSplitData = useMemo(() => {
    const split = amcOverview?.contract_split;
    if (!split) return [];
    if (Array.isArray(split)) {
      return split.map((c) => ({
        type: /contract/i.test(c.amc_type) ? c.amc_type : `${c.amc_type} Contracts`,
        total: c.count,
      }));
    }
    return [
      { type: "Asset Contracts", total: split.asset_contracts ?? 0 },
      { type: "Service Contracts", total: split.service_contracts ?? 0 },
    ];
  }, [amcOverview]);

  const amcVendorConcentrationData = useMemo(
    () =>
      (amcVendor?.vendor_concentration ?? [])
        .slice()
        .sort((a, b) => b.missed_or_expired_percent - a.missed_or_expired_percent)
        .slice(0, 8)
        .map((v) => ({ vendor: v.vendor_name, pct: v.missed_or_expired_percent })),
    [amcVendor]
  );

  const amcCostTrendData = useMemo(
    () =>
      (amcVendor?.monthly_cost_trend ?? []).map((m) => ({
        month: formatMonthLabel(m.month),
        cost: Number((m.total_cost / 10000000).toFixed(2)),
      })),
    [amcVendor]
  );

  const amcCoverageByCategoryData = useMemo(
    () => {
      const categories = (amcCoverage?.coverage_by_category ?? [])
        .filter((category) => appliedCategory === "all" || (category.name ?? "").trim() === appliedCategory.trim())
        .slice()
        .sort((a, b) => a.coverage_percent - b.coverage_percent);

      return categories.map((category) => ({
        category: (category.name ?? "").trim().replace(/\s+/g, " ") || `Category #${category.pms_asset_group_id}`,
        pct: category.coverage_percent,
      }));
    },
    [amcCoverage, appliedCategory]
  );

  // --- Checklists section: derived from the live /fm_dashboard/checklists/* endpoints ---
  const checklistsOverview = checklistsApiData.overview;
  const checklistsCompliance = checklistsApiData.compliance;
  const checklistsTrends = checklistsApiData.trends;
  const checklistsFindings = checklistsApiData.findings;

  const checklistInHouse = useMemo(
    () => checklistsOverview?.execution_breakdown.find((e) => e.execution === "in_house") ?? null,
    [checklistsOverview]
  );
  const checklistVendorExecution = useMemo(
    () => checklistsOverview?.execution_breakdown.find((e) => e.execution === "vendor") ?? null,
    [checklistsOverview]
  );

  const checklistTypeBreakdownData = useMemo(
    () =>
      (checklistsOverview?.schedule_type_breakdown ?? []).map((t) => ({
        type: t.schedule_type,
        scheduled: t.status.scheduled,
        open: t.status.open,
        workInProgress: t.status.work_in_progress,
        overdue: t.status.overdue,
        closed: t.status.closed,
      })),
    [checklistsOverview]
  );

  const checklistSkippedRows = useMemo(
    () =>
      (checklistsFindings?.perpetually_skipped ?? [])
        .slice()
        .sort((a, b) => b.skip_rate_percent - a.skip_rate_percent)
        .slice(0, 5)
        .map((s) => ({
          label: s.name,
          badge: {
            tone: (s.skip_rate_percent >= 80 ? "red" : "amber") as TableBadgeTone,
            label: `Skipped ${s.skipped_count} of ${s.total_occurrences}`,
          },
        })),
    [checklistsFindings]
  );

  const checklistTop10CompletedData = useMemo(
    () =>
      (checklistsCompliance?.top_completed ?? [])
        .slice()
        .sort((a, b) => b.completed_count - a.completed_count)
        .slice(0, 10)
        .map((c) => ({ checklist: c.form_name, completions: c.completed_count })),
    [checklistsCompliance]
  );

  const checklistSitewiseComplianceData = useMemo(
    () =>
      (checklistsCompliance?.site_wise_compliance ?? [])
        .slice()
        .sort((a, b) => b.compliance_percent - a.compliance_percent)
        .map((s) => ({ site: s.site_name, compliance: s.compliance_percent })),
    [checklistsCompliance]
  );

  const checklistMonthlyTrendData = useMemo(
    () =>
      (checklistsTrends?.monthly_trend ?? []).map((m) => ({
        month: formatMonthLabel(m.month),
        completed: m.completed,
        pending: m.pending,
      })),
    [checklistsTrends]
  );

  // --- Inventory section: derived from the live /fm_dashboard/inventory/* endpoints ---
  const inventoryOverview = inventoryApiData.overview;
  const inventoryStockHealth = inventoryApiData.stockHealth;
  const inventoryConsumption = inventoryApiData.consumption;
  const inventoryTypeBreakdownData = useMemo(() => {
    const rows = inventoryOverview?.type_criticality_breakdown ?? [];
    const byType = new Map<string, { type: string; critical: number; nonCritical: number; unclassified: number }>();
    rows.forEach((r) => {
      const entry = byType.get(r.inventory_type) ?? { type: r.inventory_type, critical: 0, nonCritical: 0, unclassified: 0 };
      if (r.criticality === "Critical") entry.critical += r.count;
      else if (r.criticality === "Non-Critical") entry.nonCritical += r.count;
      else entry.unclassified += r.count;
      byType.set(r.inventory_type, entry);
    });
    return Array.from(byType.values());
  }, [inventoryOverview]);
  const inventoryHasUnclassified = inventoryTypeBreakdownData.some((r) => r.unclassified > 0);

  const inventoryUrgentRestockRows = useMemo(
    () =>
      (inventoryStockHealth?.urgent_restock_priority ?? []).map((r, i) => {
        const stockLabel = typeof r.quantity === "number" ? `Qty ${r.quantity}` : null;
        const expiryDate = typeof r.expiry_date === "string" ? new Date(r.expiry_date) : null;
        const expiryLabel = expiryDate
          ? `Expires ${
              Number.isNaN(expiryDate.getTime())
                ? r.expiry_date
                : expiryDate.toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" })
            }`
          : "No expiry set";

        return {
          label: (typeof r.name === "string" && r.name) || `Item ${i + 1}`,
          badge: {
            tone: "red" as TableBadgeTone,
            label: [stockLabel, expiryLabel].filter(Boolean).join(" · ") || "Urgent restock",
          },
        };
      }),
    [inventoryStockHealth]
  );

  const inventoryConsumptionTrendData = useMemo(
    () =>
      (inventoryConsumption?.monthly_cost_trend ?? [])
        .filter((m): m is { month: string; total_cost: number } => typeof m.month === "string" && typeof m.total_cost === "number")
        .map((m) => ({ month: formatMonthLabel(m.month), value: m.total_cost })),
    [inventoryConsumption]
  );

  const inventoryCategoryConsumptionData = useMemo(
    () =>
      (inventoryConsumption?.category_wise_consumption ?? [])
        .filter(
          (c): c is { category: string; consumed_quantity: number } =>
            typeof c.category === "string" && typeof c.consumed_quantity === "number"
        )
        .map((c) => ({ category: c.category, value: c.consumed_quantity })),
    [inventoryConsumption]
  );

  // --- Waste section: derived from the live /fm_dashboard/waste/* endpoints ---
  const wasteOverview = wasteApiData.overview;
  const wasteBreakdown = wasteApiData.breakdown;
  const wasteTrend = wasteApiData.trend;
  const wasteRecordRows = useMemo(() => toDashboardApiTableRows(wasteApiData.records), [wasteApiData.records]);
  const wasteRecordColumns = WASTE_RECORD_TABLE_COLUMNS;

  const wasteFreshnessTone: "green" | "amber" | "red" = useMemo(() => {
    const days = wasteOverview?.days_since_last_activity;
    if (days === null || days === undefined) return "green";
    if (days > 30) return "red";
    if (days > 14) return "amber";
    return "green";
  }, [wasteOverview]);

  const wasteCategoryProgressRows = useMemo(() => {
    const rows = (wasteBreakdown?.by_category ?? []).filter((r) => appliedCategory === "all" || r.category === appliedCategory);
    const max = Math.max(1, ...rows.map((r) => r.generated_kg));
    return rows
      .slice()
      .sort((a, b) => b.generated_kg - a.generated_kg)
      .map((r, i) => ({
        label: r.category,
        value: `${r.generated_kg.toLocaleString()} KG`,
        percent: Math.round((r.generated_kg / max) * 100),
        color: getVedaColor(i),
      }));
  }, [wasteBreakdown, appliedCategory]);

  const wasteCommodityProgressRows = useMemo(() => {
    const rows = wasteBreakdown?.by_commodity ?? [];
    const max = Math.max(1, ...rows.map((r) => r.generated_kg));
    return rows
      .slice()
      .sort((a, b) => b.generated_kg - a.generated_kg)
      .map((r, i) => ({
        label: r.commodity,
        value: `${r.generated_kg.toLocaleString()} KG`,
        percent: Math.round((r.generated_kg / max) * 100),
        color: getVedaColor(i),
      }));
  }, [wasteBreakdown]);

  const wasteBuildingProgressRows = useMemo(() => {
    const rows = (wasteBreakdown?.by_building ?? []).filter((r) => appliedBuilding === "all" || r.name === appliedBuilding);
    const max = Math.max(1, ...rows.map((r) => r.generated_kg));
    return rows
      .slice()
      .sort((a, b) => b.generated_kg - a.generated_kg)
      .map((r, i) => ({
        label: r.name,
        value: `${r.generated_kg.toLocaleString()} KG`,
        percent: Math.round((r.generated_kg / max) * 100),
        color: getVedaColor(i),
      }));
  }, [wasteBreakdown, appliedBuilding]);

  const wasteHazardousRow = useMemo(
    () => (wasteBreakdown?.by_commodity ?? []).find((r) => r.commodity.toLowerCase().includes("hazardous")) ?? null,
    [wasteBreakdown]
  );

  const wasteWeeklyTrendData = useMemo(
    () =>
      (wasteTrend?.weekly_trend ?? []).map((w) => ({
        week: w.week_start,
        generated: w.generated_kg,
        recycled: w.recycled_kg,
      })),
    [wasteTrend]
  );

  const wasteCategoryTableRows: WasteCategoryTableRow[] = useMemo(
    () =>
      (wasteBreakdown?.by_category ?? [])
        .filter((r) => appliedCategory === "all" || r.category === appliedCategory)
        .slice()
        .sort((a, b) => b.generated_kg - a.generated_kg)
        .map((r) => ({
          category: r.category,
          generatedKg: r.generated_kg,
          recycledKg: r.recycled_kg,
          recycledPercent: r.generated_kg > 0 ? Math.round((r.recycled_kg / r.generated_kg) * 100) : 0,
        })),
    [wasteBreakdown, appliedCategory]
  );

  // --- Attendance section: derived from the live /fm_dashboard/attendance/* endpoints ---
  const attendanceOverview = attendanceApiData.overview;
  const attendanceDepartment = attendanceApiData.department;
  const attendanceTrend = attendanceApiData.trend;
  const attendancePatterns = attendanceApiData.patterns;
  const attendanceStaffingGapSummary = attendanceApiData.staffingGapVsBreach;
  const absentStaffSummary = attendanceStaffingGapSummary?.absent_staff;
  const ticketBreachSummary = attendanceStaffingGapSummary?.ticket_breach;
  const attendanceStaffingGapInsight =
    absentStaffSummary &&
    ticketBreachSummary &&
    typeof absentStaffSummary.absent_staff_count === "number" &&
    typeof absentStaffSummary.working_days === "number" &&
    typeof ticketBreachSummary.breached_tickets === "number" &&
    typeof ticketBreachSummary.total_tickets === "number" &&
    typeof ticketBreachSummary.breach_percent === "number"
      ? `Period summary: ${absentStaffSummary.absent_staff_count.toLocaleString()} absent staff across ${absentStaffSummary.working_days.toLocaleString()} working days · ${ticketBreachSummary.breached_tickets.toLocaleString()} of ${ticketBreachSummary.total_tickets.toLocaleString()} tickets breached (${ticketBreachSummary.breach_percent}%).`
      : undefined;
  const attendanceStaffingGapChartData = useMemo(
    () =>
      (attendanceApiData.staffingGapVsBreach?.daily ?? [])
        .filter((day) => typeof day.date === "string" && typeof day.absent_staff === "number" && typeof day.breach_percent === "number")
        .map((day) => {
          return {
            date: day.date,
            absentStaff: day.absent_staff,
            breachPercent: day.breach_percent,
          };
        }),
    [attendanceApiData.staffingGapVsBreach]
  );

  const attendanceTrendChartData = useMemo(
    () =>
      (attendanceTrend?.monthly_trend ?? [])
        .filter((month) => typeof month.month === "string")
        .map((month) => ({
          month: formatMonthLabel(month.month),
          presentStaff: month.present_staff,
          absentStaff: month.absent_staff,
        })),
    [attendanceTrend]
  );

  const attendanceDepartmentRows = useMemo(
    () =>
      (attendanceDepartment?.department_breakdown ?? [])
        .slice()
        .sort((a, b) => b.total_working_days - a.total_working_days),
    [attendanceDepartment]
  );

  const attendanceRepeatAbsenceRows = useMemo(
    () =>
      (attendancePatterns?.repeat_absence ?? [])
        .filter((row) => typeof row.name === "string")
        .map((row) => ({
          label: `${row.name}${row.department_name ? ` — ${row.department_name}` : ""}`,
          badge: {
            tone: "red" as TableBadgeTone,
            label: `${row.absence_rate_percent}% absent · ${row.present_days}/${row.days_in_scope} present`,
          },
        })),
    [attendancePatterns]
  );

  const attendanceHabitualLatecomerRows = useMemo(
    () => {
      return (attendancePatterns?.habitual_latecomers ?? []).flatMap((row) => {
        const name = row.name ?? row.employee_name;
        if (typeof name !== "string") return [];
        const department = row.department_name ?? row.department;
        return [{
          label: `${name}${typeof department === "string" ? ` — ${department}` : ""}`,
          badge: {
            tone: "amber" as TableBadgeTone,
            label: typeof row.late_count === "number" ? `${row.late_count} late check-ins` : "Habitual latecomer",
          },
        }];
      });
    },
    [attendancePatterns]
  );

  const attendanceConsecutiveAbsenteeRows = useMemo(
    () =>
      (attendancePatterns?.consecutive_absentees ?? [])
        .filter((row) => typeof row.name === "string")
        .map((row) => ({
          label: `${row.name}${row.department_name ? ` — ${row.department_name}` : ""}`,
          badge: {
            tone: "red" as TableBadgeTone,
            label: `${row.consecutive_absent_days} consecutive days absent${
              row.last_present_date ? ` · last present ${row.last_present_date}` : ""
            }`,
          },
        })),
    [attendancePatterns]
  );

  // --- Survey section: derived from the live /fm_dashboard/survey/* endpoints ---
  const surveyOverview = surveyApiData.overview;
  const surveyBreakdown = surveyApiData.breakdown;
  const surveyTimingHasData = (surveyTiming?.total_responses ?? 0) > 0;
  const surveyCsatColumns = useMemo(() => buildSurveyCsatColumns(surveyCsatPeriod), [surveyCsatPeriod]);

  const surveyCategoryRows = useMemo(() => {
    const rows = surveyBreakdown?.response_by_category ?? [];
    const max = Math.max(1, ...rows.map((r) => r.count));
    return rows
      .slice()
      .sort((a, b) => b.count - a.count)
      .map((r, i) => ({
        label: r.category,
        value: `${r.percent}% (${r.count})`,
        // Bar length is relative to the top category so the ranking is easy to read
        percent: Math.round((r.count / max) * 100),
        color: getVedaColor(i),
      }));
  }, [surveyBreakdown]);

  const surveyTrendData = useMemo(
    () =>
      surveyTrendRows
        .filter((p) => typeof p.avg_csat === "number")
        .map((p) => ({ week: surveyCsatRowLabel(p), csat: p.avg_csat as number })),
    [surveyTrendRows]
  );

  // --- Vendor section: derived from the live /fm_dashboard/vendor/* endpoints ---
  const vendorOverview = vendorApiData.overview;
  const vendorPerformance = vendorApiData.performance;
  const vendorKycRisk = vendorApiData.kycRisk;
  const vendorPerformanceScore = vendorApiData.performanceScore;
  const vendorOnTime = vendorApiData.onTimeCompletion;
  const vendorRenewals = vendorApiData.contractRenewals;
  const vendorResponseTrend = vendorApiData.responseTrend;
  const vendorBottlenecks = vendorApiData.workflowBottlenecks;
  const vendorKycStatus = vendorApiData.kycStatus;

  const vendorResponseTrendData = useMemo(
    () =>
      (vendorResponseTrend?.by_month ?? []).map((m) => ({
        month: formatMonthLabel(m.month),
        avgResponse: Number(m.avg_response_hours) || 0,
        target: Number(m.sla_target_hours) || 0,
      })),
    [vendorResponseTrend]
  );

  const vendorBottleneckData = useMemo(
    () =>
      (vendorBottlenecks?.stages ?? [])
        .filter((st) => st.avg_hours !== null)
        .map((st) => ({ stage: st.stage, hours: Number(st.avg_hours) })),
    [vendorBottlenecks]
  );

  // Per-vendor contract table from vendor_performance_table (contracts + visits), kept separate
  // from the request/SLA table above, which comes from vendor_performance.
  const vendorContractTableRows: VendorContractTableRow[] = useMemo(() => {
    const vendors = vendorApiData.performanceTable
      .slice()
      .sort((a, b) => b.missed_visits - a.missed_visits)
      .map((vendor) => ({
        ...vendor,
        name: (vendor.vendor_name ?? "").trim().replace(/\s+/g, " ") || `Vendor #${vendor.pms_supplier_id}`,
      }));
    const nameCounts = new Map<string, number>();
    vendors.forEach(({ name }) => {
      const key = name.toLowerCase();
      nameCounts.set(key, (nameCounts.get(key) ?? 0) + 1);
    });

    return vendors.map((vendor) => ({
      vendorId: vendor.pms_supplier_id,
      vendorName:
        (nameCounts.get(vendor.name.toLowerCase()) ?? 0) > 1
          ? `${vendor.name} (#${vendor.pms_supplier_id})`
          : vendor.name,
      totalContracts: vendor.total_contracts,
      liveContracts: vendor.live_contracts,
      completedVisits: vendor.completed_visits,
      missedVisits: vendor.missed_visits,
    }));
  }, [vendorApiData.performanceTable]);

  const vendorPerformanceRows = useMemo(() => {
    const rows = (vendorPerformance?.by_vendor ?? []).filter((r) => typeof r.vendor_name === "string");
    const max = Math.max(1, ...rows.map((r) => (typeof r.total_requests === "number" ? r.total_requests : 0)));
    return rows.map((r, i) => ({
      label: r.vendor_name as string,
      value: typeof r.sla_compliance_percent === "number" ? `${r.sla_compliance_percent}%` : "–",
      percent: typeof r.total_requests === "number" ? Math.round((r.total_requests / max) * 100) : 0,
      color: getVedaColor(i),
    }));
  }, [vendorPerformance]);

  // --- Header controls: options for the Filters popup, computed from whatever
  // data has actually loaded so far (only Waste currently exposes a building
  // dimension; Assets/AMC/Waste all expose a category dimension). ---
  const wasteBuildingOptions = useMemo(
    () => Array.from(new Set((wasteBreakdown?.by_building ?? []).map((b) => b.name))).sort(),
    [wasteBreakdown]
  );
  const categoryFilterOptions = useMemo(() => {
    const names = new Set<string>();
    (assetsCategory?.category_wise_breakdown ?? []).forEach((c) => names.add(c.name));
    (wasteBreakdown?.by_category ?? []).forEach((c) => names.add(c.category));
    (amcCoverage?.coverage_by_category ?? []).forEach((c) => names.add(c.name));
    (ticketsApiData.categoryComparison ?? []).forEach((c) => names.add((c.name ?? "").trim()));
    return Array.from(names).sort();
  }, [assetsCategory, wasteBreakdown, amcCoverage, ticketsApiData.categoryComparison]);

  const headerSearchResults: HeaderSearchResult[] = useMemo(() => {
    const q = headerSearchQuery.trim().toLowerCase();
    if (!q) return [];
    const results: HeaderSearchResult[] = [];
    MODULES.forEach((module) => {
      module.subTabs.forEach((subTab) => {
        if (subTab.toLowerCase().includes(q) || module.label.toLowerCase().includes(q)) {
          results.push({ moduleKey: module.key, moduleLabel: module.label, subTab });
        }
      });
    });
    return results.slice(0, 12);
  }, [headerSearchQuery]);

  const handleModuleChange = (moduleKey: string) => {
    setActiveModule(moduleKey);
    const nextModule = MODULES.find((m) => m.key === moduleKey);
    setActiveSubTab(nextModule?.subTabs[0] ?? "");
  };

  const navigateTo = (moduleKey: string, subTab: string) => {
    setActiveModule(moduleKey);
    setActiveSubTab(subTab);
  };

  const handleSaveDashboard = async () => {
    const userId = getRevampUserId();
    if (!userId) {
      toast.error("Could not determine the logged-in user — please log in again.");
      return;
    }

    setIsSavingDashboard(true);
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
          .filter((row) => row.chart_code && !localChartCodes.has(row.chart_code))
          .map((row) => deleteDashboardLayout(row.id))
      );

      // Explicit confirmation fetch, per the requested POST-then-GET flow.
      await fetchDashboardLayouts(userId);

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
      setIsSavingDashboard(false);
    }
  };

  return (
    <div className="veda-theme bg-brand-bg h-screen flex flex-col overflow-hidden" style={VEDA_CSS_VARS}>
      <div ref={navRef} className="veda-nav flex-shrink-0 z-30 bg-brand-bg">
      {/* Top bar: logo · site · search · period · filters */}
      <div className="veda-topbar vt-bar flex flex-wrap items-center gap-x-3 gap-y-2 bg-white border-b border-brand-border px-6 py-3">
        <div className="vt-brand flex flex-shrink-0 items-center gap-2.5">
          <span className="vt-logo" aria-hidden="true">
            <Building2 className="h-5 w-5" strokeWidth={2} />
          </span>
          <span className="vt-brand-name hidden md:inline">{BRAND_NAME}</span>
        </div>

        <Select
          value={appliedSite}
          onValueChange={handleSiteChange}
          disabled={sitesLoading || allowedSites.length === 0}
        >
          <SelectTrigger className="vt-site" aria-label="Select site">
            <div className="vt-site-text">
              <div className="vt-site-title">Select site</div>
              <div className="vt-site-sub">
                <SelectValue placeholder="No sites" />
              </div>
            </div>
            <div className="vt-site-icon">
              <ChevronsUpDown className="h-4 w-4" />
            </div>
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

        <div className="vt-actions ml-auto flex flex-wrap items-center gap-x-3 gap-y-2">
          <div
            className="vt-search relative"
            onBlur={(e) => {
              if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setSearchPopupOpen(false);
            }}
          >
            <Search className="vt-search-icon h-4 w-4" />
            <input
              type="text"
              value={headerSearchQuery}
              onChange={(e) => {
                setHeaderSearchQuery(e.target.value);
                setSearchPopupOpen(true);
              }}
              onFocus={() => {
                setSearchPopupOpen(true);
                setPeriodPopupOpen(false);
                setFiltersPopupOpen(false);
              }}
              onKeyDown={(e) => {
                if (e.key === "Escape") {
                  setHeaderSearchQuery("");
                  setSearchPopupOpen(false);
                  (e.target as HTMLInputElement).blur();
                } else if (e.key === "Enter" && headerSearchResults[0]) {
                  navigateTo(headerSearchResults[0].moduleKey, headerSearchResults[0].subTab);
                  setSearchPopupOpen(false);
                  setHeaderSearchQuery("");
                }
              }}
              placeholder="Search modules, tabs, vendor, AMC…"
              aria-label="Search dashboard"
              className="vt-search-input"
            />
            {searchPopupOpen && headerSearchQuery.trim() && (
              <div
                className="vt-search-results"
                onMouseDown={(e) => e.preventDefault()}
              >
                {headerSearchResults.length ? (
                  headerSearchResults.map((r) => (
                    <button
                      key={`${r.moduleKey}-${r.subTab}`}
                      type="button"
                      onClick={() => {
                        navigateTo(r.moduleKey, r.subTab);
                        setSearchPopupOpen(false);
                        setHeaderSearchQuery("");
                      }}
                      className="vt-search-result"
                    >
                      <span className="text-brand-text-light">{r.moduleLabel}</span> {" › "}
                      <span className="font-semibold">{r.subTab}</span>
                    </button>
                  ))
                ) : (
                  <p className="px-3 py-2 text-brand-body-5 text-brand-text-light">No matching module or tab.</p>
                )}
              </div>
            )}
          </div>

          <div ref={periodWrapRef} className="vt-period-wrap relative flex items-center gap-2">
            <span className="vt-period-label hidden 2xl:inline">{periodButtonLabel(dashboardDateRange)}</span>
            <div className="vt-seg" role="group" aria-label="Period" title={periodButtonLabel(dashboardDateRange)}>
              {(["day", "month", "range"] as const).map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => {
                    setPeriodPopupMode(m);
                    setPeriodPopupOpen(true);
                    setFiltersPopupOpen(false);
                    setSearchPopupOpen(false);
                  }}
                  className={cn("vt-seg-btn", periodModeOf(dashboardDateRange) === m && "on")}
                >
                  {m === "day" ? "Day" : m === "month" ? "Month" : "Range"}
                </button>
              ))}
            </div>
            {periodPopupOpen && (
              <div className="absolute right-0 top-full z-40 mt-2">
                <PeriodCalendarPopover
                  key={periodPopupMode}
                  initialRange={dashboardDateRange}
                  mode={periodPopupMode}
                  onApply={(range) => setDashboardDateRange(range)}
                  onReset={() => setDashboardDateRange(getDefaultDashboardDateRange())}
                  onClose={() => setPeriodPopupOpen(false)}
                />
              </div>
            )}
          </div>

          <div ref={filtersWrapRef} className="vt-filters-wrap relative">
            <button
              type="button"
              onClick={() => {
                setFiltersPopupOpen((v) => !v);
                setPeriodPopupOpen(false);
                setSearchPopupOpen(false);
              }}
              aria-label="Filters"
              title="Filters"
              className={cn(
                "veda-icon-btn flex h-10 w-10 items-center justify-center rounded-md border text-brand-text hover:bg-brand-light",
                appliedBuilding !== "all" || appliedCategory !== "all" ? "border-brand text-brand" : "border-brand-border"
              )}
            >
              <SlidersHorizontal className="w-4 h-4" />
            </button>
            {filtersPopupOpen && (
              <div className="absolute right-0 top-full z-40 mt-2">
                <FiltersPopover
                  buildingOptions={wasteBuildingOptions}
                  categoryOptions={categoryFilterOptions}
                  initialBuilding={appliedBuilding}
                  initialCategory={appliedCategory}
                  onApply={(building, category) => {
                    setAppliedBuilding(building);
                    setAppliedCategory(category);
                  }}
                  onClose={() => setFiltersPopupOpen(false)}
                />
              </div>
            )}
          </div>

          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button type="button" className="vt-avatar" aria-label={`Account menu for ${headerUser.name}`} title={headerUser.name}>
                {headerUser.initials}
              </button>
            </DropdownMenuTrigger>
            {/* Portalled to <body>, so styled with literal values rather than theme variables. */}
            <DropdownMenuContent
              align="end"
              sideOffset={10}
              className="w-56 rounded-2xl border border-black/10 bg-white p-2 shadow-[0_18px_40px_rgba(26,26,24,0.16)]"
            >
              <div className="truncate px-3 py-2 text-[14px] font-bold text-[#1a1a18]">{headerUser.name}</div>
              <DropdownMenuSeparator className="bg-black/10" />
              <DropdownMenuItem
                onClick={() => navigate("/")}
                className="flex cursor-pointer items-center gap-3 rounded-xl px-3 py-2.5 text-[14px] text-[#1a1a18] focus:bg-[#f5f4f0] focus:text-[#1a1a18]"
              >
                <Home className="h-[18px] w-[18px]" />
                Back to Home
              </DropdownMenuItem>
              <DropdownMenuItem
                onClick={async () => {
                  await logoutUser();
                  permissionService.clearUserData();
                  clearAuth();
                  window.location.assign("/login");
                }}
                className="flex cursor-pointer items-center gap-3 rounded-xl px-3 py-2.5 text-[14px] font-medium text-[#B23A2F] focus:bg-[#fbeceb] focus:text-[#B23A2F]"
              >
                <LogOut className="h-[18px] w-[18px]" />
                Logout
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>

      {/* Underline tab nav */}
      <div className="veda-modtabs flex items-center bg-white border-b border-brand-border px-2">
        <div ref={tabsRef} className="veda-seg flex overflow-x-auto scrollbar-hide">
          {MODULES.map((module) => {
            const isActive = module.key === activeModule;
            return (
              <button
                key={module.key}
                type="button"
                onClick={() => handleModuleChange(module.key)}
                className={cn(
                  "veda-seg-btn flex-shrink-0 whitespace-nowrap px-4 py-3 text-brand-body-4 font-medium border-b-2 transition-colors",
                  isActive ? "on" : "",
                  isActive
                    ? "text-brand border-brand"
                    : "text-brand-text border-transparent hover:text-brand"
                )}
              >
                {module.label}
              </button>
            );
          })}
        </div>
      </div>

      </div>

      <div ref={scrollRef} className="flex-1 overflow-y-auto px-4 pb-6 sm:px-6">
        <div className="flex items-start gap-4 flex-row-reverse">
        <InsightsRail
          collapsed={railCollapsed}
          onToggle={() => setRailCollapsed((v) => !v)}
          data={insightRailData}
          activeCategory={activeInsightCategory}
          onCategoryChange={setActiveInsightCategory}
          onNavigate={navigateTo}
        />
        <div className="min-w-0 flex-1">
        <div className="veda-sticky sticky top-0 z-20 bg-brand-bg">
        {/* Pill sub-navbar for the active module */}
        <div className="veda-chips flex flex-wrap gap-1.5 pt-3 pb-3">
          {current.subTabs.map((subTab) => {
            const isActive = subTab === activeSubTab;
            return (
              <button
                key={subTab}
                type="button"
                onClick={() => setActiveSubTab(subTab)}
                className={cn(
                  "veda-chip rounded-full border px-3 py-1 text-brand-caption font-semibold transition-colors whitespace-nowrap",
                  isActive ? "on" : "",
                  isActive
                    ? "bg-brand text-white border-brand"
                    : "bg-white text-brand-green border-brand-sidebar hover:bg-brand-light"
                )}
              >
                {subTab}
              </button>
            );
          })}
        </div>

        {activeModule === "maintenance" && activeSubTab === "Tickets" && (
          <div className="pb-3">
            <FilterPillBar
              goldenActive={goldenActive}
              onGoldenToggle={() => setGoldenActive((v) => !v)}
              redFlagActive={redFlagActive}
              onRedFlagToggle={() => setRedFlagActive((v) => !v)}
            />
          </div>
        )}
        </div>

        {isMyDashboardModule && myDashboardCards.length > 0 && (
          <div className="flex items-center justify-end gap-3 pb-4">
            {myDashboardLastSavedAt && (
              <span className="text-brand-body-5 text-brand-text-light">
                Last saved {new Date(myDashboardLastSavedAt).toLocaleString("en-US", {
                  hour: "2-digit",
                  minute: "2-digit",
                  day: "numeric",
                  month: "short",
                })}
              </span>
            )}
            <button
              type="button"
              onClick={handleSaveDashboard}
              disabled={isSavingDashboard}
              className="veda-save flex items-center gap-2 rounded-lg bg-[#C72030] hover:bg-[#A01020] disabled:opacity-60 disabled:cursor-not-allowed px-4 py-2 text-white text-brand-body-5 font-semibold transition-colors"
            >
              {isSavingDashboard ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Save className="w-4 h-4" />
              )}
              {isSavingDashboard ? "Saving…" : "Save Dashboard"}
            </button>
          </div>
        )}

        {isMyDashboardModule && savedMaintenanceKeys.size === 0 ? null : isTicketsView ? (
          <>
          {/* veda-loading: while any Maintenance data is loading, every card shows as a soft shimmering
              placeholder (see veda-dashboard.css) instead of "—" / "Loading…" / "No data" text. */}
          <div
            ref={ticketsGridRootRef}
            className={cn(
              "veda-grid relative w-full",
              (sitesLoading || ticketsLoading || assetsLoading || auditLoading || amcLoading || checklistsLoading || inventoryLoading || wasteLoading || attendanceLoading || surveyLoading || vendorLoading) && "veda-loading"
            )}
          >
            {!isMyDashboardModule && (
              <div className="flex justify-end mb-2">
                <button
                  type="button"
                  onClick={resetTicketsLayout}
                  className="flex items-center gap-1.5 text-brand-body-5 text-brand-text-light hover:text-brand-green"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  Reset layout
                </button>
              </div>
            )}

            <ResponsiveGridLayout
              // Rebuild the grid per sub-tab: the visible cards change, and a reused grid keeps the
              // previous card set's internal layout, which collapses the new cards to 1x1.
              key={isMyDashboardModule ? "my-dashboard" : `maintenance-${activeSubTab}`}
              className="layout"
              layouts={{ lg: applyTicketsFit(isMyDashboardModule ? myDashboardMaintenanceLayout : sizeSurveyTimingCard(reconcileLayout(ticketsLayout), surveyTimingHasData)) }}
              onDragStop={(layout) => (isMyDashboardModule ? handleMyDashboardMaintenanceLayoutChange : persistTicketsLayout)(fromFine(layout))}
              onResizeStop={(layout, _old, item) => { markTicketsManual(item.i); (isMyDashboardModule ? handleMyDashboardMaintenanceLayoutChange : persistTicketsLayout)(fromFine(layout)); }}
              breakpoints={{ lg: 1200, md: 996, sm: 768, xs: 480, xxs: 0 }}
              cols={{ lg: 12, md: 12, sm: 12, xs: 12, xxs: 12 }}
              rowHeight={FINE_ROW_HEIGHT}
              margin={[16, 16]}
              resizeHandles={["se"]}
              containerPadding={[0, 0]}
              compactType="vertical"
              draggableCancel=".no-drag"
              isDraggable
              isResizable
            >
              {filterGridChildren(
                <>
              <div key="hero-sla" chart_code="fm-hero-sla" className="h-full relative">
                <AddToDashboardButton chartId="fm-hero-sla" moduleKey="maintenance" subTab="Tickets" height="3" width="4" position="0,0" />
                <div ref={registerMaintenanceSectionRef("Tickets")} className="h-0" />
                <StatHeroCard
                  tone="purple"
                  label="Response SLA"
                  value={ticketKpis ? `${ticketKpis.response_sla.percent}%` : "—"}
                  accent="success"
                  subtitle={
                    ticketKpis
                      ? `${ticketKpis.response_sla.breached_percent}% breached · ${ticketKpis.response_sla.resolution_percent}% resol.`
                      : "Loading…"
                  }
                  progress={ticketKpis ? Number(ticketKpis.response_sla.percent) : 0}
                  className="h-full overflow-auto"
                />
              </div>
              <div key="hero-customer" chart_code="fm-hero-customer" className="h-full relative">
                <AddToDashboardButton chartId="fm-hero-customer" moduleKey="maintenance" subTab="Tickets" height="3" width="4" position="4,0" />
                <StatHeroCard
                  tone="teal"
                  label="Customer Tickets"
                  value={ticketKpis ? String(ticketKpis.customer_tickets) : "—"}
                  accent="info"
                  subtitle="Tenant / occupant complaints"
                  className="h-full overflow-auto"
                />
              </div>
              <div key="hero-internal" chart_code="fm-hero-internal" className="h-full relative">
                <AddToDashboardButton chartId="fm-hero-internal" moduleKey="maintenance" subTab="Tickets" height="3" width="4" position="8,0" />
                <StatHeroCard
                  tone="peach"
                  label="Internal Tickets"
                  value={ticketKpis ? String(ticketKpis.internal_tickets) : "—"}
                  accent="green"
                  subtitle="Operational / FM team raised"
                  className="h-full overflow-auto"
                />
              </div>

              <div key="ticket-pool" chart_code="fm-ticket-pool" className="h-full relative">
                <AddToDashboardButton chartId="fm-ticket-pool" moduleKey="maintenance" subTab="Tickets" height="7" width="12" position="0,3" />
                <PieChartCard
                  {...VEDA_PIE_PROPS}
                  title="Ticket pool composition"
                  subtitle={`${poolTotal} total · Pending / In Progress / On Hold / Closed`}
                  data={poolCompositionData}
                  centerLabel={String(poolTotal)}
                  legendPosition="right"
                  showInfoIcon
                  insightVariant="plain"
                  insight={
                    poolTotal > 0
                      ? "Shows how the current pool splits across Pending, In Progress, On Hold and Closed for the selected sites and date range."
                      : "No tickets found for the selected sites and date range."
                  }
                  className="h-full overflow-auto"
                />
              </div>

              <div key="category-bar" chart_code="fm-category-bar" className="h-full relative">
                <AddToDashboardButton chartId="fm-category-bar" moduleKey="maintenance" subTab="Tickets" height="7" width="12" position="0,10" />
                <BarChartCard
                  title="Category comparison"
                  subtitle="Status breakdown per category for the selected sites and date range"
                  data={categoryStackData}
                  categoryKey="category"
                  orientation="horizontal"
                  showAllCategoryLabels
                  stacked
                  showInfoIcon
                  insightVariant="plain"
                  insight={
                    categoryStackData.length
                      ? "Categories stacked mostly with Pending + In Progress and little Closed haven't been picked up yet; categories that are mostly Closed are in healthier shape."
                      : "No category breakdown available for this period."
                  }
                  seriesColors={["#7FD6AE", "#2F6FE0", "#5A4BE0", "#7FD6AE"]}
                  series={[
                    { dataKey: "pending", name: "Pending" },
                    { dataKey: "inProgress", name: "In Progress" },
                    { dataKey: "onHold", name: "On Hold" },
                    { dataKey: "closed", name: "Closed" },
                  ]}
                  height={Math.max(260, categoryStackData.length * 28)}
                  className="h-full overflow-auto"
                />
              </div>

              <div key="category-table" chart_code="fm-category-table" className="h-full relative">
                <AddToDashboardButton chartId="fm-category-table" moduleKey="maintenance" subTab="Tickets" height="7" width="12" position="0,17" />
                <DataTableCard
                  title="Category comparison — detail"
                  subtitle="Total, breach rate, trend and average ageing per category"
                  columns={CATEGORY_TABLE_COLUMNS}
                  data={categoryTableData}
                  getRowKey={(row) => row.category}
                  insight={
                    categoryTableData.length
                      ? "Categories with a red TAT-breach badge and a rising trend are the ones actively getting worse, not just historically bad."
                      : "No category data for this period."
                  }
                  className="h-full overflow-auto no-drag"
                />
              </div>

              <div key="reply-resolution" chart_code="fm-reply-resolution" className="h-full relative">
                <AddToDashboardButton chartId="fm-reply-resolution" moduleKey="maintenance" subTab="Tickets" height="7" width="6" position="0,24" />
                <ComboBarLineChartCard
                  title="First Reply vs Resolution Time"
                  subtitle="Monthly · bars = reply (hrs), line = resolution (days)"
                  data={replyResolutionData}
                  categoryKey="month"
                  bar={{ dataKey: "replyHrs", name: "Avg Reply (hrs)" }}
                  line={{ dataKey: "resolutionDays", name: "Avg Resolution (days)" }}
                  showInfoIcon
                  insightVariant="plain"
                  insight="Shows whether the problem is slow response or slow resolution. If the bars stay low but the line climbs, the team is picking up tickets on time but can't close them."
                  className="h-full overflow-auto"
                />
              </div>

              <div key="sla-breach" chart_code="fm-sla-breach" className="h-full overflow-auto bg-white border border-brand-border rounded-lg p-4 flex flex-col gap-3 relative">
                <AddToDashboardButton chartId="fm-sla-breach" moduleKey="maintenance" subTab="Tickets" height="7" width="6" position="6,24" />
                <BarChartCard
                  title="SLA breach analysis"
                  subtitle="Breaches per month for the selected date range"
                  data={slaBreachChartData}
                  categoryKey="month"
                  series={[{ dataKey: "breaches", name: "Breaches" }]}
                  showInfoIcon
                  height={140}
                  className="border-none shadow-none p-0"
                />
                <div className="grid grid-cols-2 gap-3">
                  <div className="text-center p-3 bg-brand-bg border border-brand-border rounded-lg">
                    <div className="text-brand-caption text-brand-text-light uppercase">Total Breaches</div>
                    <div className="text-brand-body-3 font-bold text-brand">
                      {slaBreach ? slaBreach.total_breaches.toLocaleString() : "—"}
                    </div>
                  </div>
                  <div className="text-center p-3 bg-brand-bg border border-brand-border rounded-lg">
                    <div className="text-brand-caption text-brand-text-light uppercase">% of All Tickets</div>
                    <div className="text-brand-body-3 font-bold text-brand">
                      {slaBreach ? `${slaBreach.percent_of_all_tickets}%` : "—"}
                    </div>
                  </div>
                </div>
                <p className="text-brand-body-5 text-brand-green leading-relaxed">
                  {slaBreach
                    ? `${slaBreach.total_breaches} of ${slaBreach.total_tickets} tickets breached SLA in the selected period.`
                    : "Loading SLA breach history for the selected sites and date range…"}
                </p>
              </div>

              <div key="resolved-age" chart_code="fm-resolved-age" className="h-full relative">
                <AddToDashboardButton chartId="fm-resolved-age" moduleKey="maintenance" subTab="Tickets" height="6" width="6" position="0,31" />
                <BarChartCard
                  title="Resolved tickets by age tier"
                  subtitle="How fast are tickets actually getting closed?"
                  data={resolvedAgeTierData}
                  categoryKey="tier"
                  series={[{ dataKey: "count", name: "Resolved" }]}
                  categoryColors={AGE_TIER_COLORS}
                  showInfoIcon
                  insightVariant="plain"
                  insight="Shows how long tickets sat open before they were resolved, bucketed by age tier."
                  className="h-full overflow-auto"
                />
              </div>
              <div key="unresolved-age" chart_code="fm-unresolved-age" className="h-full relative">
                <AddToDashboardButton chartId="fm-unresolved-age" moduleKey="maintenance" subTab="Tickets" height="6" width="6" position="6,31" />
                <BarChartCard
                  title="Unresolved tickets by age tier"
                  subtitle="How long has the still-open backlog been waiting?"
                  data={unresolvedAgeTierData}
                  categoryKey="tier"
                  series={[{ dataKey: "count", name: "Unresolved" }]}
                  categoryColors={AGE_TIER_COLORS}
                  showInfoIcon
                  insightVariant="plain"
                  insight="This isn't resolution speed — it's how old the current backlog already is. A tall 48h+ bar means tickets are aging in place, not just taking a while once picked up."
                  className="h-full overflow-auto"
                />
              </div>

              <div key="ticket-heatmap" chart_code="fm-ticket-heatmap" className="h-full relative">
                <AddToDashboardButton chartId="fm-ticket-heatmap" moduleKey="maintenance" subTab="Tickets" height="8" width="12" position="0,37" />
                <TicketHeatmapCard
                  title="Ticket volume · hour × day"
                  subtitle="When does demand actually spike?"
                  days={heatmapDays}
                  hours={heatmapHours}
                  data={heatmapData}
                  insight="Shows whether certain shifts or days carry disproportionate load, for the currently selected date range."
                  className="h-full overflow-auto"
                />
              </div>

              <div key="tech-workload" chart_code="fm-tech-workload" className="h-full relative">
                <AddToDashboardButton chartId="fm-tech-workload" moduleKey="maintenance" subTab="Tickets" height="6" width="12" position="0,45" />
                {techWorkloadData.length ? (
                  <BarChartCard
                    title="Technician workload"
                    subtitle={`Open tickets assigned · sorted highest to lowest · team avg ${techWorkload?.team_avg_open_tickets ?? 0}`}
                    data={techWorkloadData}
                    categoryKey="tech"
                    orientation="horizontal"
                    showAllCategoryLabels
                    series={[{ dataKey: "count", name: "Open Tickets" }]}
                    height={Math.max(260, techWorkloadData.length * 26)}
                    showInfoIcon
                    insightVariant="plain"
                    insight="Shows who is carrying too much. A redistribution opportunity, not just a workload report."
                    className="h-full overflow-auto"
                  />
                ) : (
                  <EmptyStateCard
                    title="Technician workload"
                    subtitle="Open tickets assigned per technician"
                    message="No open tickets assigned to any technician in this period."
                    className="h-full overflow-auto"
                  />
                )}
              </div>

              <div key="golden-open" chart_code="fm-golden-open" className="h-full relative">
                <AddToDashboardButton chartId="fm-golden-open" moduleKey="maintenance" subTab="Tickets" height="3" width="3" position="0,51" />
                <StatHeroCard
                  tone="purple"
                  label="Golden Open"
                  value={ticketKpis ? String(ticketKpis.golden_open) : "—"}
                  accent="warning"
                  subtitle="VIP/senior-priority tickets"
                  className="h-full"
                />
              </div>
              <div key="redflag-open" chart_code="fm-redflag-open" className="h-full relative">
                <AddToDashboardButton chartId="fm-redflag-open" moduleKey="maintenance" subTab="Tickets" height="3" width="3" position="3,51" />
                <StatHeroCard
                  tone="teal"
                  label="Red Flag Open"
                  value={ticketKpis ? String(ticketKpis.red_flag_open) : "—"}
                  accent="error"
                  subtitle="Separate manual flag"
                  className="h-full"
                />
              </div>
              <div key="golden-age" chart_code="fm-golden-age" className="h-full relative">
                <AddToDashboardButton chartId="fm-golden-age" moduleKey="maintenance" subTab="Tickets" height="3" width="3" position="6,51" />
                <StatHeroCard
                  tone="peach"
                  label="Golden Avg Age"
                  value={ticketKpis ? `${ticketKpis.golden_avg_age_days}d` : "—"}
                  accent="error"
                  subtitle={ticketKpis ? `vs ${ticketKpis.site_wide_avg_age_days}d site-wide` : "Loading…"}
                  className="h-full"
                />
              </div>
              <div key="sitewide-age" chart_code="fm-sitewide-age" className="h-full relative">
                <AddToDashboardButton chartId="fm-sitewide-age" moduleKey="maintenance" subTab="Tickets" height="3" width="3" position="9,51" />
                <StatHeroCard
                  tone="blue"
                  label="Site-wide Avg Age"
                  value={ticketKpis ? `${ticketKpis.site_wide_avg_age_days}d` : "—"}
                  accent="info"
                  subtitle="Benchmark used across the Golden/Red Flag charts below"
                  className="h-full"
                />
              </div>

              <div key="golden-redflag-chart" chart_code="fm-golden-redflag-chart" className="h-full relative">
                <AddToDashboardButton chartId="fm-golden-redflag-chart" moduleKey="maintenance" subTab="Tickets" height="6" width="12" position="0,54" />
                {goldenRedFlagData.length ? (
                  <BarChartCard
                    title="Golden & Red Flag analysis — by person, by age"
                    subtitle={`Merged view: who applies each flag, and whether it actually changes ticket age · site-wide avg ${siteWideAvgAgeDays}d`}
                    data={goldenRedFlagData}
                    categoryKey="person"
                    series={[
                      { dataKey: "golden", name: "Golden avg age" },
                      { dataKey: "redFlag", name: "Red Flag avg age" },
                    ]}
                    showInfoIcon
                    insightVariant="plain"
                    insight="A Golden/VIP flag that ages worse than the site-wide average isn't speeding up response — it's decorative."
                    className="h-full overflow-auto"
                  />
                ) : (
                  <EmptyStateCard
                    title="Golden & Red Flag analysis — by person, by age"
                    subtitle="Merged view: who applies each flag, and whether it actually changes ticket age"
                    message="No Golden/Red Flag ticket activity by person for this period."
                    className="h-full overflow-auto"
                  />
                )}
              </div>

              {/* <div key="golden-aged-table" className="h-full">
                {goldenAgedRows.length ? (
                  <StatListCard
                    title="Golden tickets aged past average"
                    subtitle={`Sitting longer than the site-wide ${siteWideAvgAgeDays}d benchmark`}
                    rows={goldenAgedRows}
                    note="These should be the first tickets touched each morning, not buried in the general queue."
                    className="h-full overflow-auto"
                  />
                ) : (
                  <EmptyStateCard
                    title="Golden tickets aged past average"
                    subtitle={`Sitting longer than the site-wide ${siteWideAvgAgeDays}d benchmark`}
                    message="No Golden tickets currently aged past the site-wide average."
                    className="h-full overflow-auto"
                  />
                )}
              </div> */}

              {/* <div key="godrej-distress" className="h-full">
                <EmptyStateCard
                  title="Tenant-level distress signals"
                  subtitle="Cross-system view (tickets + service requests) by tenant"
                  message="Not available from the ticket dashboard API — tenant/account grouping and Value Added Services data aren't part of these 5 endpoints."
                  className="h-full overflow-auto"
                />
              </div> */}

              <div key="by-user" chart_code="fm-by-user" className="h-full relative">
                <AddToDashboardButton chartId="fm-by-user" moduleKey="maintenance" subTab="Tickets" height="5" width="4" position="0,69" />
                {byUserRows.length ? (
                  <StatListCard
                    title="By User"
                    subtitle="Who's raising the most tickets"
                    rows={byUserRows}
                    note="Worth checking whether a single high-volume user is genuine reporting or logging on behalf of others."
                    className="h-full overflow-auto"
                  />
                ) : (
                  <EmptyStateCard
                    title="By User"
                    subtitle="Who's raising the most tickets"
                    message="No per-user breakdown for this period."
                    className="h-full overflow-auto"
                  />
                )}
              </div>
              <div key="by-dept" chart_code="fm-by-dept" className="h-full relative">
                <AddToDashboardButton chartId="fm-by-dept" moduleKey="maintenance" subTab="Tickets" height="5" width="4" position="4,69" />
                {byDeptRows.length ? (
                  <StatListCard
                    title="By Department"
                    subtitle="Which team generates the most volume"
                    rows={byDeptRows}
                    className="h-full overflow-auto"
                  />
                ) : (
                  <EmptyStateCard
                    title="By Department"
                    subtitle="Which team generates the most volume"
                    message="No department-level breakdown returned for this period."
                    className="h-full overflow-auto"
                  />
                )}
              </div>
              <div key="by-tenant" chart_code="fm-by-tenant" className="h-full relative">
                <AddToDashboardButton chartId="fm-by-tenant" moduleKey="maintenance" subTab="Tickets" height="5" width="4" position="8,69" />
                {ticketsByTenantRows.length ? (
                  <StatListCard
                    title="By Tenant"
                    subtitle="Which tenant raises the most"
                    rows={ticketsByTenantRows}
                    maxRows={6}
                    className="h-full overflow-auto"
                  />
                ) : (
                  <EmptyStateCard
                    title="By Tenant"
                    subtitle="Which tenant raises the most"
                    message="No tenant-wise tickets for the selected sites and date range."
                    className="h-full overflow-auto"
                  />
                )}
              </div>

              <div key="location-volume" chart_code="fm-location-volume" className="h-full relative">
                <AddToDashboardButton chartId="fm-location-volume" moduleKey="maintenance" subTab="Tickets" height="5" width="12" position="0,74" />
                {locationVolumeData.length ? (
                  <BarChartCard
                    title="Location-wise Ticket Volume"
                    subtitle="Which floors/buildings generate the most tickets"
                    data={locationVolumeData}
                    categoryKey="location"
                    orientation="horizontal"
                    showAllCategoryLabels
                    series={[{ dataKey: "tickets", name: "Tickets" }]}
                    height={Math.max(260, locationVolumeData.length * 26)}
                    showInfoIcon
                    insightVariant="plain"
                    insight={`${locationVolumeData[0]?.location} leads volume — worth checking whether that's density or an equipment/quality problem specific to that location.`}
                    className="h-full overflow-auto"
                  />
                ) : (
                  <EmptyStateCard
                    title="Location-wise Ticket Volume"
                    subtitle="Which floors/buildings generate the most tickets"
                    message="No location breakdown for this period."
                    className="h-full overflow-auto"
                  />
                )}
              </div>

              <div key="csat" chart_code="fm-csat" className="h-full relative">
                <AddToDashboardButton chartId="fm-csat" moduleKey="maintenance" subTab="Tickets" height="3" width="6" position="0,79" />
                <StatHeroCard
                  tone="purple"
                  label="Customer Satisfaction Score"
                  value={ticketsCsat?.score != null ? `${ticketsCsat.score}/${ticketsCsat.scale_max}` : "—"}
                  accent={ticketsCsat?.score != null && ticketsCsat.score >= 4 ? "success" : "warning"}
                  subtitle={
                    ticketsCsat
                      ? `${ticketsCsat.rated_tickets} rated ticket${ticketsCsat.rated_tickets === 1 ? "" : "s"}` +
                        (ticketsCsat.distribution.length
                          ? ` · ${ticketsCsat.distribution
                              .filter((d) => d.count > 0)
                              .map((d) => `${d.rating}★ ${d.count}`)
                              .join(" · ")}`
                          : "")
                      : "Loading…"
                  }
                  progress={ticketsCsat?.score != null ? (ticketsCsat.score / (ticketsCsat.scale_max || 5)) * 100 : undefined}
                  className="h-full"
                />
              </div>
              <div key="escalation" chart_code="fm-escalation" className="h-full relative">
                <AddToDashboardButton chartId="fm-escalation" moduleKey="maintenance" subTab="Tickets" height="3" width="6" position="6,79" />
                <StatHeroCard
                  tone="teal"
                  label="Approaching Escalation"
                  value={ticketsApproachingEscalation ? String(ticketsApproachingEscalation.count) : "—"}
                  accent={ticketsApproachingEscalation && ticketsApproachingEscalation.count > 0 ? "error" : "success"}
                  subtitle={
                    ticketsApproachingEscalation
                      ? `Within ${ticketsApproachingEscalation.threshold_hours}h · ${ticketsApproachingEscalation.response_due} response due · ${ticketsApproachingEscalation.resolution_due} resolution due`
                      : "Loading…"
                  }
                  className="h-full"
                />
              </div>

              <div key="source-origin" chart_code="fm-source-origin" className="h-full relative">
                <AddToDashboardButton chartId="fm-source-origin" moduleKey="maintenance" subTab="Tickets" height="5" width="12" position="0,82" />
                <BarChartCard
                  title="Source-wise ticket origin"
                  subtitle="Manual/Direct · Asset · Checklist · Survey · Patrolling — where tickets actually come from"
                  data={sourceOriginData}
                  categoryKey="source"
                  orientation="horizontal"
                  categoryColors={sourceOriginColors}
                  series={[{ dataKey: "tickets", name: "Tickets" }]}
                  showInfoIcon
                  insightVariant="plain"
                  insight="Shows which channel tickets actually originate from — useful for spotting a channel that's under- or over-reporting issues."
                  className="h-full overflow-auto"
                />
              </div>

              <div key="repeat-complaints" chart_code="fm-repeat-complaints" className="h-full relative">
                <AddToDashboardButton chartId="fm-repeat-complaints" moduleKey="maintenance" subTab="Tickets" height="5" width="12" position="0,87" />
                {repeatComplaintsData.length ? (
                  <BarChartCard
                    title="Repeat Complaints"
                    subtitle="Same tenant, same issue, raised more than once — a fix that isn't holding"
                    data={repeatComplaintsData}
                    categoryKey="issue"
                    categoryColors={repeatComplaintsData.map((_, i) => getVedaColor(i))}
                    series={[{ dataKey: "count", name: "Occurrences" }]}
                    showInfoIcon
                    insightVariant="plain"
                    insight="Repeat complaints on the same issue point to a fix that isn't holding, not a new problem each time."
                    className="h-full overflow-auto"
                  />
                ) : (
                  <EmptyStateCard
                    title="Repeat Complaints"
                    subtitle="Same tenant, same issue, raised more than once"
                    message="No repeat complaints in this period."
                    className="h-full overflow-auto"
                  />
                )}
              </div>

              <div key="asset-linked-tickets" chart_code="fm-asset-linked-tickets" className="h-full relative">
                <AddToDashboardButton chartId="fm-asset-linked-tickets" moduleKey="maintenance" subTab="Tickets" height="4" width="12" position="0,92" />
                {assetLinkedData.length ? (
                  <BarChartCard
                    title="Asset-Breakdown-Linked Tickets"
                    subtitle={
                      assetLinked
                        ? `${assetLinked.total_tickets} tickets total, traceable to ${assetLinked.repeat_offender_asset_count} repeat-offender assets`
                        : undefined
                    }
                    data={assetLinkedData}
                    categoryKey="asset"
                    categoryColors={assetLinkedData.map((_, i) => getVedaColor(i))}
                    series={[{ dataKey: "count", name: "Tickets" }]}
                    showInfoIcon
                    insightVariant="plain"
                    insight="Assets generating repeat tickets are a symptom, not the underlying decision that needs making (repair again vs. replace)."
                    className="h-full overflow-auto"
                  />
                ) : (
                  <EmptyStateCard
                    title="Asset-Breakdown-Linked Tickets"
                    subtitle="Tickets traceable back to a specific asset"
                    message="No asset-linked tickets in this period."
                    className="h-full overflow-auto"
                  />
                )}
              </div>

              {/* <div key="smart-insights" className="h-full">
                <StatListCard
                  title="Smart Insights — Ticket Module"
                  subtitle="Computed live from the selected sites and date range"
                  borderTone="warning"
                  rows={smartInsightRows}
                  className="h-full overflow-auto"
                />
              </div> */}

              <div key="peak-hours" chart_code="fm-peak-hours" className="h-full relative">
                <AddToDashboardButton chartId="fm-peak-hours" moduleKey="maintenance" subTab="Tickets" height="5" width="12" position="0,103" />
                {peakHoursData.length ? (
                  <BarChartCard
                    title="Peak Complaint Hours"
                    subtitle="Hour-of-day ticket creation pattern"
                    data={peakHoursData}
                    categoryKey="hour"
                    series={[{ dataKey: "count", name: "Tickets" }]}
                    showInfoIcon
                    insightVariant="plain"
                    insight="Useful for scheduling technician shifts around actual complaint timing, not a flat roster."
                    className="h-full overflow-auto"
                  />
                ) : (
                  <EmptyStateCard
                    title="Peak Complaint Hours"
                    subtitle="Hour-of-day ticket creation pattern"
                    message="No ticket volume data for this period."
                    className="h-full overflow-auto"
                  />
                )}
              </div>

              <div key="assets-section-label" chart_code="fm-assets-section-label" className="h-full flex items-center relative">
                <AddToDashboardButton chartId="fm-assets-section-label" moduleKey="maintenance" subTab="Assets" height="1" width="12" position="0,108" />
                <div ref={registerMaintenanceSectionRef("Assets")} className="h-0" />
                <span className="text-brand-caption font-semibold text-brand-text-light uppercase tracking-wide">
                  Asset Management Dashboard
                </span>
              </div>

              <div key="asset-hero-total" chart_code="fm-asset-hero-total" className="h-full relative">
                <AddToDashboardButton chartId="fm-asset-hero-total" moduleKey="maintenance" subTab="Assets" height="3" width="2" position="0,109" />
                <StatHeroCard tone="purple" label="Total Assets" value={assetsOverview ? String(assetsOverview.total_assets) : "—"} accent="neutral" subtitle="Full site inventory" className="h-full overflow-auto" />
              </div>
              <div key="asset-hero-good" chart_code="fm-asset-hero-good" className="h-full relative">
                <AddToDashboardButton chartId="fm-asset-hero-good" moduleKey="maintenance" subTab="Assets" height="3" width="2" position="2,109" />
                <StatHeroCard
                  tone="teal"
                  label="Good Condition"
                  value={assetsOverview ? String(assetsOverview.condition.good) : "—"}
                  accent="success"
                  subtitle={
                    assetsOverview
                      ? `${Math.round((assetsOverview.condition.good / Math.max(1, assetsOverview.total_assets)) * 100)}% · Operating normally`
                      : "Loading…"
                  }
                  className="h-full overflow-auto"
                />
              </div>
              <div key="asset-hero-fair" chart_code="fm-asset-hero-fair" className="h-full relative">
                <AddToDashboardButton chartId="fm-asset-hero-fair" moduleKey="maintenance" subTab="Assets" height="3" width="2" position="4,109" />
                <StatHeroCard
                  tone="peach"
                  label="Fair Condition"
                  value={assetsOverview ? String(assetsOverview.condition.fair) : "—"}
                  accent="warning"
                  subtitle={
                    assetsOverview
                      ? `${Math.round((assetsOverview.condition.fair / Math.max(1, assetsOverview.total_assets)) * 100)}% · Requires monitoring`
                      : "Loading…"
                  }
                  className="h-full overflow-auto"
                />
              </div>
              <div key="asset-hero-bad" chart_code="fm-asset-hero-bad" className="h-full relative">
                <AddToDashboardButton chartId="fm-asset-hero-bad" moduleKey="maintenance" subTab="Assets" height="3" width="2" position="6,109" />
                <StatHeroCard
                  tone="blue"
                  label="Bad Condition"
                  value={assetsOverview ? String(assetsOverview.condition.bad) : "—"}
                  accent="error"
                  subtitle={
                    assetsOverview
                      ? `${Math.round((assetsOverview.condition.bad / Math.max(1, assetsOverview.total_assets)) * 100)}% · Needs repair or replacement`
                      : "Loading…"
                  }
                  className="h-full overflow-auto"
                />
              </div>
              <div key="asset-hero-health" chart_code="fm-asset-hero-health" className="h-full relative">
                <AddToDashboardButton chartId="fm-asset-hero-health" moduleKey="maintenance" subTab="Assets" height="3" width="2" position="8,109" />
                <StatHeroCard
                  tone="purple"
                  label="Equipment Health Score"
                  value={assetsOverview ? `${assetsOverview.condition.equipment_health_score}/10` : "—"}
                  accent="warning"
                  subtitle="Condition-based monitoring"
                  progress={assetsOverview ? assetsOverview.condition.equipment_health_score * 10 : 0}
                  className="h-full overflow-auto"
                />
              </div>
              <div key="asset-hero-replacement" chart_code="fm-asset-hero-replacement" className="h-full relative">
                <AddToDashboardButton chartId="fm-asset-hero-replacement" moduleKey="maintenance" subTab="Assets" height="3" width="2" position="10,109" />
                <StatHeroCard tone="peach" label="Replacement Due" value={assetsOverview ? String(assetsOverview.replacement_due_count) : "—"} accent="error" subtitle="End-of-life · Procure now" className="h-full overflow-auto" />
              </div>

              <div key="asset-health-card" chart_code="fm-asset-health-card" className="h-full relative">
                <AddToDashboardButton chartId="fm-asset-health-card" moduleKey="maintenance" subTab="Assets" height="7" width="12" position="0,112" />
                <Card className="border-brand-border h-full overflow-auto">
                  <CardHeader className="pb-2">
                    <h3 className="text-brand-body-3 font-bold text-brand-text">Asset Health</h3>
                    <p className="text-brand-body-5 text-brand-text-light">
                      {assetHealth ? (
                        <>
                          {assetHealth.total} total ·{" "}
                          <span className="text-brand font-semibold">{assetHealth.breakdown_rate_percent}% breakdown rate</span>
                        </>
                      ) : (
                        "Loading…"
                      )}
                    </p>
                  </CardHeader>
                  <CardContent>
                    {assetHealth && (
                      <div className="flex flex-wrap gap-2 pb-4 mb-4 border-b border-brand-border">
                        <TableBadge tone="green">In Use · {assetHealth.in_use}</TableBadge>
                        <TableBadge tone="red">Breakdown · {assetHealth.breakdown}</TableBadge>
                        <TableBadge tone="blue">Allocated · {assetHealth.allocated}</TableBadge>
                        <TableBadge tone="grey">In Store · {assetHealth.in_store}</TableBadge>
                        {assetHealth.disposed > 0 && <TableBadge tone="grey">Disposed · {assetHealth.disposed}</TableBadge>}
                      </div>
                    )}
                    <div className="text-brand-caption font-semibold text-brand-text-light uppercase tracking-wide mb-2">
                      Top {topCurrentlyDown.length || 3} Currently Down
                    </div>
                    <div className="divide-y divide-brand-border">
                      {topCurrentlyDown.length ? (
                        topCurrentlyDown.map((a) => (
                          <div key={a.pms_asset_id} className="flex items-center justify-between py-2.5 first:pt-0 last:pb-0 text-brand-body-5">
                            <span className="text-brand-text">
                              {a.name} — {a.location}
                            </span>
                            <TableBadge tone="red">{a.hours_down != null ? `${a.hours_down}h down` : "Down"}</TableBadge>
                          </div>
                        ))
                      ) : (
                        <div className="text-brand-body-5 text-brand-text-light">No assets currently down.</div>
                      )}
                    </div>
                  </CardContent>
                </Card>
              </div>

              <div key="asset-breakdown-gauge" chart_code="fm-asset-breakdown-gauge" className="h-full relative">
                <AddToDashboardButton chartId="fm-asset-breakdown-gauge" moduleKey="maintenance" subTab="Assets" height="6" width="12" position="0,119" />
                <GaugeChartCard
                  title="Breakdown rate vs acceptable range"
                  subtitle={
                    assetHealth
                      ? `${assetHealth.total} total assets · acceptable: ${breakdownRangeLabel ?? "range unavailable"}`
                      : `acceptable: ${breakdownRangeLabel ?? "range unavailable"}`
                  }
                  segments={[
                    { value: 70, color: "#E5484D" },
                    { value: 15, color: "#4839C4" },
                    { value: 15, color: "#12A150" },
                  ]}
                  centerValue={breakdownRate != null ? `${breakdownRate}%` : "—"}
                  centerLabel="Breakdown Rate"
                  showInfoIcon
                  insightVariant="plain"
                  insight={breakdownRateInsight}
                  className="h-full overflow-auto"
                />
              </div>

              {/*
              <div key="asset-value-risk" chart_code="fm-asset-value-risk" className="h-full relative">
                <AddToDashboardButton chartId="fm-asset-value-risk" moduleKey="maintenance" subTab="Assets" height="6" width="6" position="6,119" />
                <HighlightStatCard
                  title="Asset value at risk right now"
                  subtitle="Portion of total asset value sitting in currently-broken equipment"
                  value="N/A"
                  valueCaption="Not returned by the assets dashboard API"
                  tone="error"
                  description="These 4 endpoints return total portfolio value and cost-by-category, but not the value of specifically the currently-broken subset — that figure isn't computable from what's available here."
                  className="h-full overflow-auto"
                />
              </div>
              */}

              <div key="asset-critical-noncritical" chart_code="fm-asset-critical-noncritical" className="h-full relative">
                <AddToDashboardButton chartId="fm-asset-critical-noncritical" moduleKey="maintenance" subTab="Assets" height="6" width="6" position="0,125" />
                <BarChartCard
                  title="Critical vs Non-Critical breakdown rate"
                  subtitle="Is the equipment that matters most failing hardest?"
                  data={criticalBreakdownData}
                  categoryKey="category"
                  orientation="horizontal"
                  unit="%"
                  categoryColors={["#5A4BE0", "#7FD6AE"]}
                  series={[{ dataKey: "rate", name: "Breakdown rate" }]}
                  showInfoIcon
                  insightVariant="plain"
                  insight="If Critical assets break down at a higher rate than Non-Critical ones, maintenance priority is inverted from where it should be — the equipment that matters most is getting the least protection."
                  className="h-full overflow-auto"
                />
              </div>

              <div key="asset-repeat-breakdowns" chart_code="fm-asset-repeat-breakdowns" className="h-full relative">
                <AddToDashboardButton chartId="fm-asset-repeat-breakdowns" moduleKey="maintenance" subTab="Assets" height="6" width="6" position="6,125" />
                {repeatOffendersRows.length ? (
                  <StatListCard
                    title="Repeat breakdowns"
                    subtitle="Same asset failing more than once — a replace-it signal, not a repair-it signal"
                    rows={repeatOffendersRows}
                    note="These assets have failed more than once in this period — repairing again is treating a symptom, not the equipment's actual condition."
                    className="h-full overflow-auto"
                  />
                ) : (
                  <EmptyStateCard
                    title="Repeat breakdowns"
                    subtitle="Same asset failing more than once"
                    message="No repeat-breakdown assets in this period."
                    className="h-full overflow-auto"
                  />
                )}
              </div>

              {/*
              <div key="asset-breakdown-allocation" chart_code="fm-asset-breakdown-allocation" className="h-full relative">
                <AddToDashboardButton chartId="fm-asset-breakdown-allocation" moduleKey="maintenance" subTab="Assets" height="6" width="6" position="0,131" />
                {breakdownByAllocationData.length ? (
                  <BarChartCard
                    title="Breakdowns by allocation"
                    subtitle="Which allocation type is holding the most broken equipment"
                    data={breakdownByAllocationData}
                    categoryKey="team"
                    orientation="horizontal"
                    series={[{ dataKey: "count", name: "Breakdowns" }]}
                    showInfoIcon
                    insightVariant="plain"
                    insight="A named target for a conversation, not just an aggregate percentage — if breakdowns cluster under one allocation type, that's specific enough to act on today."
                    className="h-full overflow-auto"
                  />
                ) : (
                  <EmptyStateCard
                    title="Breakdowns by allocation"
                    subtitle="Which allocation type is holding the most broken equipment"
                    message="No allocation-level breakdown data for this period."
                    className="h-full overflow-auto"
                  />
                )}
              </div>
              */}

              <div key="asset-category-breakdown" chart_code="fm-asset-category-breakdown" className="h-full relative">
                <AddToDashboardButton chartId="fm-asset-category-breakdown" moduleKey="maintenance" subTab="Assets" height="6" width="12" position="0,131" />
                <BarChartCard
                  title="Category-wise Asset Breakdown"
                  subtitle="Top 10 asset groups by count"
                  data={categoryAssetBreakdownData}
                  categoryKey="category"
                  orientation="horizontal"
                  series={[{ dataKey: "count", name: "Assets" }]}
                  showInfoIcon
                  insightVariant="plain"
                  insight={
                    categoryAssetBreakdownData[0]
                      ? `${categoryAssetBreakdownData[0].category} dominates the portfolio by count — worth checking whether smaller categories with higher unit value are getting proportionate maintenance attention.`
                      : "No category breakdown for this period."
                  }
                  className="h-full overflow-auto"
                />
              </div>

              <div key="asset-lifecycle" chart_code="fm-asset-lifecycle" className="h-full relative">
                <AddToDashboardButton chartId="fm-asset-lifecycle" moduleKey="maintenance" subTab="Assets" height="7" width="12" position="0,137" />
                <PieChartCard
                  {...VEDA_PIE_PROPS}
                  title="Asset Lifecycle Status"
                  subtitle="In Use · Breakdown · Allocated · In Store · Disposed"
                  data={assetLifecycleData}
                  centerLabel={assetHealth ? String(assetHealth.total) : "—"}
                  showInfoIcon
                  insightVariant="plain"
                  insight="In Store (still on-site, unassigned) is tracked separately from Disposed (written off)."
                  className="h-full overflow-auto"
                />
              </div>

              <div key="asset-amc-pair" chart_code="fm-asset-amc-pair" className="h-full overflow-auto bg-white border border-brand-border rounded-lg p-4 flex flex-col gap-3 relative">
                <AddToDashboardButton chartId="fm-asset-amc-pair" moduleKey="maintenance" subTab="Assets" height="5" width="12" position="0,144" />
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <StatHeroCard
                    tone="purple"
                    label="Assets Under AMC Coverage %"
                    value={assetsCondition ? `${assetsCondition.amc_coverage.covered_percent}%` : "—"}
                    accent="warning"
                    subtitle={
                      assetsCondition
                        ? `${assetsCondition.amc_coverage.covered_count} of ${
                            assetsCondition.amc_coverage.covered_count + assetsCondition.amc_coverage.uncovered_count
                          } assets have an active AMC contract`
                        : "Loading…"
                    }
                  />
                  <StatHeroCard
                    tone="teal"
                    label="Assets Without AMC Coverage"
                    value={assetsCondition ? String(assetsCondition.amc_coverage.uncovered_count) : "—"}
                    accent="error"
                    subtitle={
                      assetsCondition
                        ? `${(100 - assetsCondition.amc_coverage.covered_percent).toFixed(1)}% of portfolio, zero contract`
                        : "Loading…"
                    }
                  />
                </div>
                <p className="text-brand-body-5 text-brand-green leading-relaxed">
                  {assetsCondition
                    ? `${assetsCondition.amc_coverage.uncovered_count} assets running with no service contract at all — a real gap, not an estimate.`
                    : "Loading AMC coverage for the selected sites and date range…"}
                </p>
              </div>

              <div key="asset-mttr-pair" chart_code="fm-asset-mttr-pair" className="h-full overflow-auto bg-white border border-brand-border rounded-lg p-4 flex flex-col gap-3 relative">
                <AddToDashboardButton chartId="fm-asset-mttr-pair" moduleKey="maintenance" subTab="Assets" height="5" width="12" position="0,149" />
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <StatHeroCard
                    tone="purple"
                    label="MTTR — Mean Time To Repair"
                    value={assetsMaintenance ? `${Math.round(Number(assetsMaintenance.mttr.hours))}hrs` : "—"}
                    accent="warning"
                    subtitle="Across this period's repeat-breakdown history"
                  />
                  <StatHeroCard
                    tone="teal"
                    label="MTBF — Mean Time Between Failures"
                    value={assetsMaintenance ? `${assetsMaintenance.mtbf.days}d` : "—"}
                    accent="error"
                    subtitle="Average across assets with breakdown history"
                  />
                </div>
                <p className="text-brand-body-5 text-brand-green leading-relaxed">
                  Computed from this period's repair-timestamp history — assets with little or no breakdown history don't
                  contribute enough data points for this to be meaningful sitewide.
                </p>
              </div>

              <div key="asset-repair-cost-ratio" chart_code="fm-asset-repair-cost-ratio" className="h-full relative">
                <AddToDashboardButton chartId="fm-asset-repair-cost-ratio" moduleKey="maintenance" subTab="Assets" height="6" width="6" position="0,154" />
                {repairCostRatioData.length ? (
                  <BarChartCard
                    title="Repair Cost vs Asset Value Ratio"
                    subtitle="Which assets are approaching a genuine repair-vs-replace decision"
                    data={repairCostRatioData}
                    categoryKey="asset"
                    orientation="horizontal"
                    unit="%"
                    series={[{ dataKey: "ratio", name: "Repair cost ratio" }]}
                    showInfoIcon
                    insightVariant="plain"
                    insight="Past 50% of replacement cost is the usual threshold where replacing outright becomes cheaper than continuing to repair."
                    className="h-full overflow-auto"
                  />
                ) : (
                  <EmptyStateCard
                    title="Repair Cost vs Asset Value Ratio"
                    subtitle="Which assets are approaching a genuine repair-vs-replace decision"
                    message="No repair-cost-ratio data for this period — this needs both a recorded purchase cost and repair cost on the same asset."
                    className="h-full overflow-auto"
                  />
                )}
              </div>

              <div key="asset-cost-by-category" chart_code="fm-asset-cost-by-category" className="h-full relative">
                <AddToDashboardButton chartId="fm-asset-cost-by-category" moduleKey="maintenance" subTab="Assets" height="6" width="6" position="6,154" />
                {costByCategoryData.length ? (
                  <BarChartCard
                    title="Cost by Asset Category"
                    subtitle={assetsCategory ? `₹${(assetsCategory.total_portfolio_value / 100000).toFixed(2)}L total portfolio value, split by category` : undefined}
                    data={costByCategoryData}
                    categoryKey="category"
                    orientation="horizontal"
                    unit="L"
                    series={[{ dataKey: "value", name: "₹L" }]}
                    showInfoIcon
                    insightVariant="plain"
                    insight={`${costByCategoryData[0]?.category} carries the highest recorded cost — a handful of expensive assets can outweigh many cheaper items.`}
                    className="h-full overflow-auto"
                  />
                ) : (
                  <EmptyStateCard
                    title="Cost by Asset Category"
                    subtitle="Portfolio value split by category"
                    message="No per-category cost data recorded for this period."
                    className="h-full overflow-auto"
                  />
                )}
              </div>

              <div key="asset-high-maintenance" chart_code="fm-asset-high-maintenance" className="h-full relative">
                <AddToDashboardButton chartId="fm-asset-high-maintenance" moduleKey="maintenance" subTab="Assets" height="6" width="6" position="0,160" />
                {highMaintenanceCostRows.length ? (
                  <StatListCard
                    title="High Maintenance Cost Assets"
                    subtitle="Ranked by cumulative repair spend in this period"
                    borderTone="error"
                    rows={highMaintenanceCostRows}
                    note="Ranked by absolute ₹ spend — useful for prioritizing budget conversations by real cost, not just ratio."
                    className="h-full overflow-auto"
                  />
                ) : (
                  <EmptyStateCard
                    title="High Maintenance Cost Assets"
                    subtitle="Ranked by cumulative repair spend"
                    message="No repair-cost data for this period."
                    className="h-full overflow-auto"
                  />
                )}
              </div>

              <div key="asset-ownership-cost" chart_code="fm-asset-ownership-cost" className="h-full relative">
                <AddToDashboardButton chartId="fm-asset-ownership-cost" moduleKey="maintenance" subTab="Assets" height="6" width="6" position="6,160" />
                {assetOwnershipCostRows.length ? (
                  <StatListCard
                    title="Asset Ownership Cost Analysis"
                    subtitle="Repair spend + AMC contract cost, per asset"
                    borderTone="error"
                    rows={assetOwnershipCostRows}
                    note="Top assets by total cost of ownership (repair + AMC) for the selected sites."
                    className="h-full overflow-auto"
                  />
                ) : (
                  <EmptyStateCard
                    title="Asset Ownership Cost Analysis"
                    subtitle="Repair spend + AMC contract cost, per asset"
                    message="No repair or AMC cost recorded against assets for this period."
                    className="h-full overflow-auto"
                  />
                )}
              </div>

              <div key="audit-section-label" chart_code="fm-audit-section-label" className="h-full flex items-center relative">
                <AddToDashboardButton chartId="fm-audit-section-label" moduleKey="maintenance" subTab="Audit" height="1" width="12" position="0,166" />
                <div ref={registerMaintenanceSectionRef("Audit")} className="h-0" />
                <span className="text-brand-caption font-semibold text-brand-text-light uppercase tracking-wide">
                  Audit Dashboard
                </span>
              </div>

              <div key="audit-open-observations" chart_code="fm-audit-open-observations" className="h-full relative">
                <AddToDashboardButton chartId="fm-audit-open-observations" moduleKey="maintenance" subTab="Audit" height="3" width="6" position="0,167" />
                <StatHeroCard
                  tone="purple"
                  label="Open Observations"
                  value="0"
                  accent="error"
                  subtitle="Not returned by the audits dashboard API"
                  className="h-full overflow-auto"
                />
              </div>
              <div key="audit-score" chart_code="fm-audit-score" className="h-full relative">
                <AddToDashboardButton chartId="fm-audit-score" moduleKey="maintenance" subTab="Audit" height="3" width="6" position="6,167" />
                <StatHeroCard
                  tone="teal"
                  label="Audit Score"
                  value={auditOverview ? `${auditOverview.audit_score_percent}%` : "—"}
                  accent="error"
                  subtitle={
                    auditOverview
                      ? `${auditOverview.status_breakdown.overdue} overdue of ${auditOverview.total_audits} total`
                      : "Loading…"
                  }
                  progress={auditOverview?.audit_score_percent ?? 0}
                  className="h-full overflow-auto"
                />
              </div>
              <div key="audit-asset-completion-pct" chart_code="fm-audit-asset-completion-pct" className="h-full relative">
                <AddToDashboardButton chartId="fm-audit-asset-completion-pct" moduleKey="maintenance" subTab="Audit" height="3" width="6" position="0,170" />
                <StatHeroCard
                  tone="purple"
                  label="Asset Audit Completion %"
                  value={auditAssetType ? `${auditAssetType.completion_percent}%` : "0"}
                  accent="error"
                  subtitle={
                    auditAssetType
                      ? `${auditAssetType.completed} of ${auditAssetType.total} scheduled asset audits physically verified`
                      : "No 'Asset' type audits in this period"
                  }
                  className="h-full overflow-auto"
                />
              </div>
              <div key="audit-missing-assets" chart_code="fm-audit-missing-assets" className="h-full relative">
                <AddToDashboardButton chartId="fm-audit-missing-assets" moduleKey="maintenance" subTab="Audit" height="3" width="6" position="6,170" />
                <StatHeroCard
                  tone="teal"
                  label="Missing Assets Detected"
                  value={auditAssetCompliance ? String(auditAssetCompliance.missing_assets_detected) : "—"}
                  accent="error"
                  subtitle="In system, not found physically during completed audits"
                  className="h-full overflow-auto"
                />
              </div>
              <div key="audit-missing-docs" chart_code="fm-audit-missing-docs" className="h-full relative">
                <AddToDashboardButton chartId="fm-audit-missing-docs" moduleKey="maintenance" subTab="Audit" height="3" width="6" position="0,173" />
                <StatHeroCard
                  tone="purple"
                  label="Assets Missing Documentation"
                  value={auditAssetCompliance ? String(auditAssetCompliance.assets_missing_documentation) : "—"}
                  accent="warning"
                  subtitle="No invoice, warranty, AMC, or manual on file"
                  className="h-full overflow-auto"
                />
              </div>
              <div key="audit-qr-compliance" chart_code="fm-audit-qr-compliance" className="h-full relative">
                <AddToDashboardButton chartId="fm-audit-qr-compliance" moduleKey="maintenance" subTab="Audit" height="3" width="6" position="6,173" />
                <StatHeroCard
                  tone="teal"
                  label="QR / Barcode Compliance %"
                  value={auditAssetCompliance ? `${auditAssetCompliance.qr_barcode_compliance.compliance_percent}%` : "—"}
                  accent="warning"
                  subtitle="Properly tagged for identification and tracking"
                  className="h-full overflow-auto"
                />
              </div>

              <div key="audit-unauthorized-movement" chart_code="fm-audit-unauthorized-movement" className="h-full relative">
                <AddToDashboardButton chartId="fm-audit-unauthorized-movement" moduleKey="maintenance" subTab="Audit" height="5" width="12" position="0,176" />
                <EmptyStateCard
                  title="Unauthorized Asset Movement Alerts"
                  subtitle="Assets shifted from designated location without approval"
                  message="Not available from the audits dashboard API — asset movement/location-change tracking isn't part of these 4 endpoints."
                  className="h-full overflow-auto"
                />
              </div>

              <div key="audit-status-overview" chart_code="fm-audit-status-overview" className="h-full relative">
                <AddToDashboardButton chartId="fm-audit-status-overview" moduleKey="maintenance" subTab="Audit" height="7" width="12" position="0,181" />
                {auditStatusOverviewData.length ? (
                  <PieChartCard
                  {...VEDA_PIE_PROPS}
                    title="Audit Status Overview"
                    subtitle="Scheduled · In Progress · Paused · Completed · Overdue · Closed · Cancelled"
                    data={auditStatusOverviewData}
                    centerLabel={auditOverview ? String(auditOverview.total_audits) : undefined}
                    showInfoIcon
                    insightVariant="plain"
                    insight={
                      auditOverview
                        ? `${auditOverview.status_breakdown.overdue} of ${auditOverview.total_audits} audits are Overdue — the same figure behind the Audit Score above, shown here as a status breakdown.`
                        : undefined
                    }
                    className="h-full overflow-auto"
                  />
                ) : (
                  <EmptyStateCard
                    title="Audit Status Overview"
                    subtitle="Scheduled · In Progress · Paused · Completed · Overdue · Closed · Cancelled"
                    message="No audits found for the selected sites and date range."
                    className="h-full overflow-auto"
                  />
                )}
              </div>

              <div key="audit-kpi-table" chart_code="fm-audit-kpi-table" className="h-full relative">
                <AddToDashboardButton chartId="fm-audit-kpi-table" moduleKey="maintenance" subTab="Audit" height="8" width="12" position="0,188" />
                <DataTableCard
                  title="Audit KPIs"
                  subtitle="Computed live from the selected sites and date range"
                  columns={AUDIT_KPI_COLUMNS}
                  data={auditKpiRows}
                  getRowKey={(row) => row.kpi}
                  insight="Vendor Pass Rate and CAPA Closure Rate aren't computable — the audits API tracks status (scheduled/completed/overdue/etc.), not pass/fail outcomes or CAPA tasks."
                  className="h-full overflow-auto"
                />
              </div>

              {/* <div key="audit-red-flags" className="h-full">
                {auditRedFlagRows.length ? (
                  <StatListCard
                    title="Red Flags"
                    subtitle="Compliance risks computed live from the audits API"
                    borderTone="error"
                    rows={auditRedFlagRows}
                    note="Critical-observation severity, CAPA tracking, vendor pass rates, and audit review scheduling aren't returned by these 4 audit endpoints, so they can't be shown here."
                    className="h-full overflow-auto"
                  />
                ) : (
                  <EmptyStateCard
                    title="Red Flags"
                    subtitle="Compliance risks computed live from the audits API"
                    message="No overdue audits or site-level findings for this period."
                    className="h-full overflow-auto"
                  />
                )}
              </div> */}

              {/* <div key="audit-insights" className="h-full">
                {auditInsightRows.length ? (
                  <StatListCard
                    title="Audit Insights"
                    subtitle="Computed live from the selected sites and date range"
                    borderTone="warning"
                    rows={auditInsightRows}
                    className="h-full overflow-auto"
                  />
                ) : (
                  <EmptyStateCard
                    title="Audit Insights"
                    subtitle="Computed live from the selected sites and date range"
                    message="Not enough audit activity in this period to generate insights."
                    className="h-full overflow-auto"
                  />
                )}
              </div> */}

              <div key="audit-status-repository" chart_code="fm-audit-status-repository" className="h-full relative">
                <AddToDashboardButton chartId="fm-audit-status-repository" moduleKey="maintenance" subTab="Audit" height="7" width="12" position="0,215" />
                <Card className="border-brand-border h-full overflow-auto">
                  <CardHeader className="pb-2">
                    <h3 className="text-brand-body-3 font-bold text-brand-text">Audit Status by Type</h3>
                    <p className="text-brand-body-5 text-brand-text-light">Completed vs. total, per audit type</p>
                  </CardHeader>
                  <CardContent>
                    <div className="grid grid-cols-3 gap-2 mb-4">
                      <div className="text-center p-2 bg-brand-bg rounded-lg">
                        <div className="text-brand-caption text-brand-text-light">Asset</div>
                        <div className="text-brand-body-3 font-bold text-brand">
                          {auditAssetType?.completed ?? 0}
                          <span className="text-brand-caption">/{auditAssetType?.total ?? 0}</span>
                        </div>
                      </div>
                      <div className="text-center p-2 bg-brand-bg rounded-lg">
                        <div className="text-brand-caption text-brand-text-light">Operational</div>
                        <div className="text-brand-body-3 font-bold text-[#8A5A00]">
                          {auditOperationalType?.completed ?? 0}
                          <span className="text-brand-caption">/{auditOperationalType?.total ?? 0}</span>
                        </div>
                      </div>
                      <div className="text-center p-2 bg-brand-bg rounded-lg">
                        <div className="text-brand-caption text-brand-text-light">Vendor</div>
                        <div className="text-brand-body-3 font-bold text-brand">
                          {auditVendorType?.completed ?? 0}
                          <span className="text-brand-caption">/{auditVendorType?.total ?? 0}</span>
                        </div>
                      </div>
                    </div>
                    <p className="text-brand-body-5 text-brand-text-light">
                      Document/certificate tracking (ISO certificates, uploaded audit reports, CAPA documents, compliance
                      certificates) isn't part of the audits dashboard API.
                    </p>
                  </CardContent>
                </Card>
              </div>

              <div key="audit-completion-bar" chart_code="fm-audit-completion-bar" className="h-full relative">
                <AddToDashboardButton chartId="fm-audit-completion-bar" moduleKey="maintenance" subTab="Audit" height="6" width="12" position="0,222" />
                {auditCompletionBarData.length ? (
                  <BarChartCard
                    title="Audit completion by type"
                    subtitle="Sorted as returned by the API"
                    data={auditCompletionBarData}
                    categoryKey="type"
                    orientation="horizontal"
                    unit="%"
                    valueDomain={[0, 100]}
                    categoryColors={auditCompletionBarData.map((_, i) => getVedaColor(i))}
                    series={[{ dataKey: "pct", name: "Completion" }]}
                    labelFormatter={(_value, index) => auditCompletionBarData[index]?.fraction ?? ""}
                    showInfoIcon
                    insightVariant="plain"
                    insight="Zero completion means never executed, not merely behind schedule."
                    className="h-full overflow-auto"
                  />
                ) : (
                  <EmptyStateCard
                    title="Audit completion by type"
                    subtitle="Sorted as returned by the API"
                    message="No audits found for the selected sites and date range."
                    className="h-full overflow-auto"
                  />
                )}
              </div>

              {/*
              <div key="audit-stalled" chart_code="fm-audit-stalled" className="h-full relative">
                <AddToDashboardButton chartId="fm-audit-stalled" moduleKey="maintenance" subTab="Audit" height="5" width="12" position="0,228" />
                {auditStalledRows.length ? (
                  <StatListCard
                    title="Stalled audits"
                    subtitle="In Progress with no recent activity"
                    rows={auditStalledRows}
                    className="h-full overflow-auto"
                  />
                ) : (
                  <EmptyStateCard
                    title="Stalled audits"
                    subtitle="In Progress with no recent activity"
                    message="No stalled audits in this period."
                    className="h-full overflow-auto"
                  />
                )}
              </div>
              */}

              <div key="audit-execution-concentration" chart_code="fm-audit-execution-concentration" className="h-full relative">
                <AddToDashboardButton chartId="fm-audit-execution-concentration" moduleKey="maintenance" subTab="Audit" height="4" width="12" position="0,228" />
                {topAuditor ? (
                  <HighlightStatCard
                    title="Audit execution concentration"
                    subtitle="Share of all audits run through a single person"
                    value={`${topAuditor.share_percent}%`}
                    valueCaption={topAuditor.name}
                    tone="warning"
                    description="A named bus-factor risk, not a vague workload observation — if this person is unavailable, most audit execution stops with them."
                    className="h-full overflow-auto"
                  />
                ) : (
                  <EmptyStateCard
                    title="Audit execution concentration"
                    subtitle="Share of all audits run through a single person"
                    message="No audit execution data for this period."
                    className="h-full overflow-auto"
                  />
                )}
              </div>

              <div key="amc-section-label" chart_code="fm-amc-section-label" className="h-full flex items-center relative">
                <AddToDashboardButton chartId="fm-amc-section-label" moduleKey="maintenance" subTab="AMC" height="1" width="12" position="0,237" />
                <div ref={registerMaintenanceSectionRef("AMC")} className="h-0" />
                <span className="text-brand-caption font-semibold text-brand-text-light uppercase tracking-wide">
                  AMC Contracts
                </span>
              </div>

              <div key="amc-health-card" chart_code="fm-amc-health-card" className="h-full relative">
                <AddToDashboardButton chartId="fm-amc-health-card" moduleKey="maintenance" subTab="AMC" height="7" width="12" position="0,238" />
                <Card className="border-brand-border h-full overflow-auto">
                  <CardHeader className="pb-2">
                    <h3 className="text-brand-body-3 font-bold text-brand-text">AMC Health</h3>
                    <p className="text-brand-body-5 text-brand-text-light">
                      {amcOverview ? `${amcOverview.total_contracts.toLocaleString()} total · ${amcOverview.health.active.toLocaleString()} active` : "Loading…"}
                    </p>
                  </CardHeader>
                  <CardContent>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-4">
                      <div className="text-center p-3 bg-brand-bg rounded-lg">
                        <div className="text-brand-body-5 font-semibold text-brand-text">Upcoming Visits</div>
                        <div className="text-brand-h2 font-bold text-brand-info mt-1">{amcOverview?.health.upcoming_visits_30d ?? "—"}</div>
                        <div className="text-brand-caption text-brand-text-light mt-1">Due in 30 days</div>
                      </div>
                      <div className="text-center p-3 bg-brand-bg rounded-lg">
                        <div className="text-brand-body-5 font-semibold text-brand-text">Due / Missed</div>
                        <div className="text-brand-h2 font-bold text-brand mt-1">{amcOverview?.health.due_missed_visits ?? "—"}</div>
                        <div className="text-brand-caption text-brand-text-light mt-1">Vendor non-compliance</div>
                      </div>
                      <div className="text-center p-3 bg-brand-bg rounded-lg">
                        <div className="text-brand-body-5 font-semibold text-brand-text">Flagged AMCs</div>
                        <div className="text-brand-h2 font-bold text-[#8A5A00] mt-1">{amcOverview?.health.flagged ?? "—"}</div>
                        <div className="text-brand-caption text-brand-text-light mt-1">Under Observation</div>
                      </div>
                      <div className="text-center p-3 bg-brand-bg rounded-lg">
                        <div className="text-brand-body-5 font-semibold text-brand-text">Never Serviced</div>
                        <div className="text-brand-h2 font-bold text-brand mt-1">{amcOverview?.health.never_serviced ?? "—"}</div>
                        <div className="text-brand-caption text-brand-text-light mt-1">Active status, zero visits ever</div>
                      </div>
                    </div>
                    <div className="space-y-2">
                      <div className="flex items-center justify-between text-brand-body-5">
                        <span className="text-brand-text">AMC Expired</span>
                        <TableBadge tone="red">{amcOverview ? `${amcOverview.health.expired.toLocaleString()} of ${amcOverview.total_contracts.toLocaleString()}` : "—"}</TableBadge>
                      </div>
                      <div className="flex items-center justify-between text-brand-body-5">
                        <span className="text-brand-text">Total AMC Value</span>
                        <span className="font-semibold text-brand-text-light">
                          {amcOverview ? `₹${(amcOverview.cost.total_amc_value / 10000000).toFixed(2)} Cr` : "—"}
                        </span>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </div>

              <div key="amc-discrepancy-banner" chart_code="fm-amc-discrepancy-banner" className="h-full overflow-auto bg-brand-warning-light border border-brand-warning rounded-lg p-3 flex items-center relative">
                <AddToDashboardButton chartId="fm-amc-discrepancy-banner" moduleKey="maintenance" subTab="AMC" height="2" width="12" position="0,245" />
                <p className="text-brand-body-5 text-[#8A5A00] leading-relaxed">
                  {amcOverview
                    ? `₹${(amcOverview.cost.total_amc_value / 10000000).toFixed(2)} Cr total AMC value across ${amcOverview.total_contracts.toLocaleString()} contracts — ${amcOverview.cost.cost_at_risk_percent}% of it is sitting in expired or never-serviced contracts.`
                    : "Loading AMC value for the selected sites and date range…"}
                </p>
              </div>

              <div key="amc-expiry-timeline" chart_code="fm-amc-expiry-timeline" className="h-full relative">
                <AddToDashboardButton chartId="fm-amc-expiry-timeline" moduleKey="maintenance" subTab="AMC" height="6" width="12" position="0,247" />
                {amcExpiryTimelineData.length ? (
                  <BarChartCard
                    title="AMC contract expiry timeline"
                    subtitle={amcOverview ? `${amcOverview.total_contracts.toLocaleString()} contracts, bucketed by expiry status` : undefined}
                    data={amcExpiryTimelineData}
                    categoryKey="bucket"
                    orientation="horizontal"
                    categoryColors={["#5A4BE0", "#F2A312", "#7FD6AE", "#12A150"]}
                    series={[{ dataKey: "count", name: "Contracts" }]}
                    showInfoIcon
                    className="h-full overflow-auto"
                  />
                ) : (
                  <EmptyStateCard
                    title="AMC contract expiry timeline"
                    subtitle="Contracts bucketed by expiry status"
                    message="No AMC contracts for the selected sites and date range."
                    className="h-full overflow-auto"
                  />
                )}
              </div>

              <div key="amc-expiry-banner" chart_code="fm-amc-expiry-banner" className="h-full overflow-auto bg-brand-light border border-brand rounded-lg p-3 flex items-center relative">
                <AddToDashboardButton chartId="fm-amc-expiry-banner" moduleKey="maintenance" subTab="AMC" height="2" width="12" position="0,253" />
                <p className="text-brand-body-5 text-brand font-semibold leading-relaxed">
                  {amcOverview
                    ? `${amcOverview.health.expired.toLocaleString()} of ${amcOverview.total_contracts.toLocaleString()} contracts are already expired, not approaching expiry.`
                    : "Loading expiry status for the selected sites and date range…"}
                </p>
              </div>

              <div key="amc-urgency-criticality" chart_code="fm-amc-urgency-criticality" className="h-full relative">
                <AddToDashboardButton chartId="fm-amc-urgency-criticality" moduleKey="maintenance" subTab="AMC" height="6" width="12" position="0,255" />
                {amcUrgencyCriticalityData.length ? (
                  <BarChartCard
                    title="Expiry urgency vs asset criticality"
                    subtitle="A contract expiring on a Critical asset is a fire — on a Non-Critical asset it's routine admin"
                    data={amcUrgencyCriticalityData}
                    categoryKey="bucket"
                    orientation="horizontal"
                    seriesColors={["#5A4BE0", "#7FD6AE"]}
                    series={[
                      { dataKey: "critical", name: "Critical" },
                      { dataKey: "nonCritical", name: "Non-Critical" },
                    ]}
                    showInfoIcon
                    insightVariant="plain"
                    insight="Contracts on Critical assets sitting in the Expired bucket need same-week action. The same expiry status on Non-Critical assets can wait for the next renewal cycle."
                    className="h-full overflow-auto"
                  />
                ) : (
                  <EmptyStateCard
                    title="Expiry urgency vs asset criticality"
                    subtitle="Critical vs Non-Critical, by expiry bucket"
                    message="No expiry/criticality data for this period."
                    className="h-full overflow-auto"
                  />
                )}
              </div>

              <div key="amc-vendor-concentration" chart_code="fm-amc-vendor-concentration" className="h-full relative">
                <AddToDashboardButton chartId="fm-amc-vendor-concentration" moduleKey="maintenance" subTab="AMC" height="6" width="12" position="0,261" />
                {amcVendorConcentrationData.length ? (
                  <BarChartCard
                    title="Is this one vendor, or a systemic collapse?"
                    subtitle="Share of missed visits and expired contracts by vendor"
                    data={amcVendorConcentrationData}
                    categoryKey="vendor"
                    orientation="horizontal"
                    unit="%"
                    valueDomain={[0, 100]}
                    categoryColors={amcVendorConcentrationData.map((_, i) => getVedaColor(i))}
                    series={[{ dataKey: "pct", name: "Missed/expired" }]}
                    showInfoIcon
                    insightVariant="plain"
                    insight="If concentrated in 2-3 vendors, the fix is replacing them. If spread evenly across all vendors, the fix is the renewal process itself — two different conversations, two different owners."
                    className="h-full overflow-auto"
                  />
                ) : (
                  <EmptyStateCard
                    title="Is this one vendor, or a systemic collapse?"
                    subtitle="Share of missed visits and expired contracts by vendor"
                    message="No vendor concentration data for this period."
                    className="h-full overflow-auto"
                  />
                )}
              </div>

              {/*
              <div key="amc-cost-at-risk" chart_code="fm-amc-cost-at-risk" className="h-full relative">
                <AddToDashboardButton chartId="fm-amc-cost-at-risk" moduleKey="maintenance" subTab="AMC" height="4" width="12" position="0,267" />
                <HighlightStatCard
                  title="AMC cost at risk"
                  subtitle="Share of total AMC spend sitting in expired or never-serviced contracts"
                  value={amcOverview ? `${amcOverview.cost.cost_at_risk_percent}%` : "—"}
                  valueCaption={amcOverview ? `${amcOverview.health.expired.toLocaleString()} of ${amcOverview.total_contracts.toLocaleString()} contracts` : undefined}
                  tone="error"
                  description="This isn't a static total cost — it's an active financial leak. Money tied up in expired/never-serviced AMC contracts is paying for coverage that no longer exists."
                  className="h-full overflow-auto"
                />
              </div>
              */}

              <div key="amc-service-asset-split" chart_code="fm-amc-service-asset-split" className="h-full relative">
                <AddToDashboardButton chartId="fm-amc-service-asset-split" moduleKey="maintenance" subTab="AMC" height="6" width="12" position="0,271" />
                {amcOverview ? (
                  <BarChartCard
                    title="Service vs Asset Contract Split"
                    subtitle={`${amcOverview.total_contracts.toLocaleString()} total contracts`}
                    data={amcContractSplitData}
                    categoryKey="type"
                    series={[{ dataKey: "total", name: "Total Contracts" }]}
                    showInfoIcon
                    insightVariant="plain"
                    insight="Per-type missed-visit counts aren't returned by the AMC API — only the aggregate contract split."
                    className="h-full overflow-auto"
                  />
                ) : (
                  <EmptyStateCard
                    title="Service vs Asset Contract Split"
                    subtitle="Total contracts by type"
                    message="Loading contract split…"
                    className="h-full overflow-auto"
                  />
                )}
              </div>

              <div key="amc-critical-pending-pair" chart_code="fm-amc-critical-pending-pair" className="h-full overflow-auto bg-white border border-brand-border rounded-lg p-4 flex flex-col gap-3 relative">
                <AddToDashboardButton chartId="fm-amc-critical-pending-pair" moduleKey="maintenance" subTab="AMC" height="5" width="12" position="0,277" />
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <StatHeroCard
                    tone="purple"
                    label="Critical Assets Without AMC"
                    value={amcCoverage ? String(amcCoverage.critical_assets_without_amc) : "—"}
                    accent="error"
                    subtitle="Marked Critical, zero contract coverage"
                  />
                  <StatHeroCard
                    tone="teal"
                    label="High Pending AMC Service Calls"
                    value={amcCoverage ? String(amcCoverage.high_pending_service_calls) : "—"}
                    accent="warning"
                    subtitle="Requested, not yet actioned by vendor"
                  />
                </div>
                <p className="text-brand-body-5 text-brand-green leading-relaxed">
                  {amcCoverage
                    ? `${amcCoverage.critical_assets_without_amc.toLocaleString()} Critical assets with zero AMC coverage — if any of these fail, there's no contracted vendor obligated to respond.`
                    : "Loading AMC coverage for the selected sites and date range…"}
                </p>
              </div>

              <div key="amc-coverage-by-category" chart_code="fm-amc-coverage-by-category" className="h-full relative">
                <AddToDashboardButton chartId="fm-amc-coverage-by-category" moduleKey="maintenance" subTab="AMC" height="6" width="12" position="0,282" />
                {amcCoverageByCategoryData.length ? (
                  <BarChartCard
                    title="AMC Coverage by Asset Category"
                    subtitle="Lowest-coverage categories first — where coverage gaps concentrate"
                    data={amcCoverageByCategoryData}
                    categoryKey="category"
                    orientation="horizontal"
                    showAllCategoryLabels
                    unit="%"
                    valueDomain={[0, 100]}
                    categoryColors={amcCoverageByCategoryData.map((_, i) => getVedaColor(i))}
                    series={[{ dataKey: "pct", name: "Coverage" }]}
                    showInfoIcon
                    insightVariant="plain"
                    insight={`${amcCoverageByCategoryData[0]?.category} carries the lowest coverage — worth checking if that's intentional (low-value, low-risk items) or an oversight.`}
                    height={Math.max(260, amcCoverageByCategoryData.length * 28)}
                    className="h-full overflow-auto"
                  />
                ) : (
                  <EmptyStateCard
                    title="AMC Coverage by Asset Category"
                    subtitle="Where coverage gaps concentrate"
                    message="No category coverage data for this period."
                    className="h-full overflow-auto"
                  />
                )}
              </div>

              <div key="amc-cost-trend" chart_code="fm-amc-cost-trend" className="h-full relative">
                <AddToDashboardButton chartId="fm-amc-cost-trend" moduleKey="maintenance" subTab="AMC" height="6" width="12" position="0,288" />
                {amcCostTrendData.length ? (
                  <AreaTrendChartCard
                    title="Monthly AMC Cost Trend"
                    subtitle="Month-over-month AMC spend"
                    data={amcCostTrendData}
                    categoryKey="month"
                    valueKey="cost"
                    unit="Cr"
                    showInfoIcon
                    insightVariant="plain"
                    insight="Shows whether AMC spend is trending up or down month over month for the selected sites."
                    className="h-full overflow-auto"
                  />
                ) : (
                  <EmptyStateCard
                    title="Monthly AMC Cost Trend"
                    subtitle="Month-over-month AMC spend"
                    message="No monthly cost trend for this period."
                    className="h-full overflow-auto"
                  />
                )}
              </div>

              <div key="checklist-section-label" chart_code="fm-checklist-section-label" className="h-full flex items-center relative">
                <AddToDashboardButton chartId="fm-checklist-section-label" moduleKey="maintenance" subTab="Checklists" height="1" width="12" position="0,294" />
                <div ref={registerMaintenanceSectionRef("Checklists")} className="h-0" />
                <span className="text-brand-caption font-semibold text-brand-text-light uppercase tracking-wide">
                  Digital Checklist Dashboard
                </span>
              </div>

              <div key="checklist-inhouse-card" chart_code="fm-checklist-inhouse-card" className="h-full relative">
                <AddToDashboardButton chartId="fm-checklist-inhouse-card" moduleKey="maintenance" subTab="Checklists" height="7" width="6" position="0,295" />
                {checklistInHouse ? (
                  <StatusSummaryCard
                    title="In-House"
                    metrics={[
                      { label: "Scheduled", value: checklistInHouse.status.scheduled.toLocaleString(), color: BRAND_HEX.dark },
                      { label: "Open", value: checklistInHouse.status.open.toLocaleString(), color: BRAND_HEX.warn },
                      { label: "In Progress", value: checklistInHouse.status.work_in_progress.toLocaleString(), color: BRAND_HEX.orange },
                      { label: "Closed", value: checklistInHouse.status.closed.toLocaleString(), color: BRAND_HEX.ok },
                      { label: "Overdue", value: checklistInHouse.status.overdue.toLocaleString(), color: BRAND_HEX.err },
                    ]}
                    progress={checklistInHouse.closure_rate_percent}
                    progressColor={BRAND_HEX.ok}
                    caption={`${checklistInHouse.closure_rate_percent}% completion rate · ${checklistInHouse.status.overdue.toLocaleString()} overdue of ${checklistInHouse.total.toLocaleString()} total`}
                    className="h-full overflow-auto"
                  />
                ) : (
                  <EmptyStateCard title="In-House" message="No in-house checklists for this period." className="h-full overflow-auto" />
                )}
              </div>

              <div key="checklist-oem-card" chart_code="fm-checklist-oem-card" className="h-full relative">
                <AddToDashboardButton chartId="fm-checklist-oem-card" moduleKey="maintenance" subTab="Checklists" height="7" width="6" position="6,295" />
                {checklistVendorExecution ? (
                  <StatusSummaryCard
                    title="Vendor"
                    metrics={[
                      { label: "Scheduled", value: checklistVendorExecution.status.scheduled.toLocaleString(), color: BRAND_HEX.dark },
                      { label: "Open", value: checklistVendorExecution.status.open.toLocaleString(), color: BRAND_HEX.warn },
                      { label: "In Progress", value: checklistVendorExecution.status.work_in_progress.toLocaleString(), color: BRAND_HEX.orange },
                      { label: "Closed", value: checklistVendorExecution.status.closed.toLocaleString(), color: BRAND_HEX.ok },
                      { label: "Overdue", value: checklistVendorExecution.status.overdue.toLocaleString(), color: BRAND_HEX.err },
                    ]}
                    progress={checklistVendorExecution.closure_rate_percent}
                    progressColor={BRAND_HEX.ok}
                    caption={`${checklistVendorExecution.closure_rate_percent}% completion rate · ${checklistVendorExecution.status.overdue.toLocaleString()} overdue of ${checklistVendorExecution.total.toLocaleString()} total`}
                    className="h-full overflow-auto"
                  />
                ) : (
                  <EmptyStateCard title="Vendor" message="No vendor-executed checklists for this period." className="h-full overflow-auto" />
                )}
              </div>

              <div key="checklist-type-breakdown" chart_code="fm-checklist-type-breakdown" className="h-full relative">
                <AddToDashboardButton chartId="fm-checklist-type-breakdown" moduleKey="maintenance" subTab="Checklists" height="6" width="12" position="0,302" />
                {checklistTypeBreakdownData.length ? (
                  <BarChartCard
                    title="Checklist type breakdown"
                    subtitle="Scheduled / Open / In Progress / Overdue / Closed per schedule type"
                    data={checklistTypeBreakdownData}
                    categoryKey="type"
                    orientation="horizontal"
                    stacked
                    seriesColors={[BRAND_HEX.dark, BRAND_HEX.warn, BRAND_HEX.orange, BRAND_HEX.err, BRAND_HEX.ok]}
                    series={[
                      { dataKey: "scheduled", name: "Scheduled" },
                      { dataKey: "open", name: "Open" },
                      { dataKey: "workInProgress", name: "In Progress" },
                      { dataKey: "overdue", name: "Overdue" },
                      { dataKey: "closed", name: "Closed" },
                    ]}
                    showInfoIcon
                    insightVariant="plain"
                    insight="Schedule types with near-zero Completed against a large Overdue bar need investigation before being reported as a real backlog — it may be a sync issue, not genuine zero completion."
                    className="h-full overflow-auto"
                  />
                ) : (
                  <EmptyStateCard
                    title="Checklist type breakdown"
                    subtitle="Scheduled / Open / In Progress / Overdue / Closed per schedule type"
                    message="No checklist schedule-type data for this period."
                    className="h-full overflow-auto"
                  />
                )}
              </div>

              <div key="checklist-skipped-items" chart_code="fm-checklist-skipped-items" className="h-full relative">
                <AddToDashboardButton chartId="fm-checklist-skipped-items" moduleKey="maintenance" subTab="Checklists" height="5" width="12" position="0,308" />
                {checklistSkippedRows.length ? (
                  <StatListCard
                    title="Perpetually skipped items"
                    subtitle="Highest skip-rate forms — the same specific tasks avoided every cycle"
                    rows={checklistSkippedRows}
                    note="The same tasks failing every cycle points to the task being unclear, unassigned, or physically difficult — not general overload."
                    className="h-full overflow-auto"
                  />
                ) : (
                  <EmptyStateCard
                    title="Perpetually skipped items"
                    subtitle="Highest skip-rate forms"
                    message="No perpetually-skipped checklist items for this period."
                    className="h-full overflow-auto"
                  />
                )}
              </div>

              <div key="checklist-kpi-pair" chart_code="fm-checklist-kpi-pair" className="h-full grid grid-cols-1 sm:grid-cols-2 gap-3 relative">
                <AddToDashboardButton chartId="fm-checklist-kpi-pair" moduleKey="maintenance" subTab="Checklists" height="4" width="12" position="0,313" />
                <StatHeroCard
                  tone="purple"
                  label="Checklist Closure Rate"
                  value={checklistsOverview ? `${checklistsOverview.closure_rate_percent}%` : "—"}
                  accent="error"
                  subtitle="Completed ÷ Scheduled × 100, across all schedule types"
                />
                <StatHeroCard
                  tone="teal"
                  label="Weightage Scoring %"
                  value={
                    checklistsCompliance?.weightage_scoring?.weightage_score_percent != null
                      ? `${checklistsCompliance.weightage_scoring.weightage_score_percent}%`
                      : "—"
                  }
                  accent="warning"
                  subtitle={
                    checklistsCompliance?.weightage_scoring?.achieved_score != null &&
                    checklistsCompliance.weightage_scoring.max_score != null
                      ? `${Number(checklistsCompliance.weightage_scoring.achieved_score).toLocaleString()} of ${Number(checklistsCompliance.weightage_scoring.max_score).toLocaleString()} score`
                      : "Achieved score relative to maximum score"
                  }
                />
              </div>

              <div key="checklist-top10-completed" chart_code="fm-checklist-top10-completed" className="h-full relative">
                <AddToDashboardButton chartId="fm-checklist-top10-completed" moduleKey="maintenance" subTab="Checklists" height="6" width="12" position="0,317" />
                {checklistTop10CompletedData.length ? (
                  <BarChartCard
                    title="Top Completed Checklists"
                    subtitle="Most frequently executed operational activities"
                    data={checklistTop10CompletedData}
                    categoryKey="checklist"
                    orientation="horizontal"
                    categoryColors={checklistTop10CompletedData.map(() => "#7FD6AE")}
                    series={[{ dataKey: "completions", name: "Completions" }]}
                    showInfoIcon
                    className="h-full overflow-auto"
                  />
                ) : (
                  <EmptyStateCard
                    title="Top Completed Checklists"
                    subtitle="Most frequently executed operational activities"
                    message="No completed checklists for this period."
                    className="h-full overflow-auto"
                  />
                )}
              </div>

              <div key="checklist-sitewise-compliance" chart_code="fm-checklist-sitewise-compliance" className="h-full relative">
                <AddToDashboardButton chartId="fm-checklist-sitewise-compliance" moduleKey="maintenance" subTab="Checklists" height="5" width="12" position="0,323" />
                {checklistSitewiseComplianceData.length ? (
                  <BarChartCard
                    title="Site-wise Compliance"
                    subtitle="Compliance % by site"
                    data={checklistSitewiseComplianceData}
                    categoryKey="site"
                    orientation="horizontal"
                    unit="%"
                    valueDomain={[0, 100]}
                    height={Math.max(220, checklistSitewiseComplianceData.length * 30)}
                    categoryColors={checklistSitewiseComplianceData.map((_, i) => getVedaColor(i))}
                    series={[{ dataKey: "compliance", name: "Compliance" }]}
                    showInfoIcon
                    className="h-full overflow-auto"
                  />
                ) : (
                  <EmptyStateCard
                    title="Site-wise Compliance"
                    subtitle="Compliance % by site"
                    message="No site-wise compliance data for this period."
                    className="h-full overflow-auto"
                  />
                )}
              </div>

              <div key="checklist-monthly-trend" chart_code="fm-checklist-monthly-trend" className="h-full relative">
                <AddToDashboardButton chartId="fm-checklist-monthly-trend" moduleKey="maintenance" subTab="Checklists" height="6" width="12" position="0,328" />
                {checklistMonthlyTrendData.length ? (
                  <MultiAreaTrendChartCard
                    title="Monthly Completion Trend"
                    subtitle="Completed vs Pending, month-wise"
                    data={checklistMonthlyTrendData}
                    categoryKey="month"
                    series={[
                      { dataKey: "completed", name: "Completed", color: BRAND_HEX.ok },
                      { dataKey: "pending", name: "Pending", color: BRAND_HEX.err },
                    ]}
                    showInfoIcon
                    insightVariant="plain"
                    insight={
                      checklistsOverview
                        ? `${checklistsOverview.closure_rate_percent}% overall closure rate — watch whether Pending keeps growing faster than Completed month over month.`
                        : undefined
                    }
                    className="h-full overflow-auto"
                  />
                ) : (
                  <EmptyStateCard
                    title="Monthly Completion Trend"
                    subtitle="Completed vs Pending, month-wise"
                    message="No monthly trend data for this period."
                    className="h-full overflow-auto"
                  />
                )}
              </div>

              {/*
              <div key="checklist-red-flags" chart_code="fm-checklist-red-flags" className="h-full relative">
                <AddToDashboardButton chartId="fm-checklist-red-flags" moduleKey="maintenance" subTab="Checklists" height="6" width="12" position="0,334" />
                {checklistRedFlagRows.length ? (
                  <StatListCard
                    title="Checklist Red Flags"
                    subtitle="Computed live from the checklists API"
                    borderTone="error"
                    rows={checklistRedFlagRows}
                    note="Pass/fail outcome tracking isn't part of the checklists API (only scheduled/open/overdue/closed status), so a Checklist Failure Analysis row isn't shown here."
                    className="h-full overflow-auto"
                  />
                ) : (
                  <EmptyStateCard
                    title="Checklist Red Flags"
                    subtitle="Computed live from the checklists API"
                    message="No red flags detected for this period."
                    className="h-full overflow-auto"
                  />
                )}
              </div>

              <div key="checklist-smart-insights" chart_code="fm-checklist-smart-insights" className="h-full relative">
                <AddToDashboardButton chartId="fm-checklist-smart-insights" moduleKey="maintenance" subTab="Checklists" height="6" width="12" position="0,340" />
                {checklistInsightRows.length ? (
                  <StatListCard
                    title="🤖 Checklist Smart Insights"
                    subtitle="Computed live from the selected sites and date range"
                    borderTone="warning"
                    rows={checklistInsightRows}
                    className="h-full overflow-auto"
                  />
                ) : (
                  <EmptyStateCard
                    title="🤖 Checklist Smart Insights"
                    subtitle="Computed live from the selected sites and date range"
                    message="Not enough checklist activity in this period to generate insights."
                    className="h-full overflow-auto"
                  />
                )}
              </div>

              <div key="checklist-tenant-mismatch" chart_code="fm-checklist-tenant-mismatch" className="h-full relative">
                <AddToDashboardButton chartId="fm-checklist-tenant-mismatch" moduleKey="maintenance" subTab="Checklists" height="4" width="12" position="0,346" />
                <EmptyStateCard
                  title="Tenants asking for something that's officially off"
                  subtitle="Inactive services with matching ticket-category volume still coming in"
                  message="Not available from the checklists dashboard API — this needs a cross-reference against inactive service definitions and ticket categories, which isn't part of these 4 endpoints."
                  className="h-full overflow-auto"
                />
              </div>
              */}

              <div key="inventory-section-label" chart_code="fm-inventory-section-label" className="h-full flex items-center relative">
                <AddToDashboardButton chartId="fm-inventory-section-label" moduleKey="maintenance" subTab="Inventory" height="1" width="12" position="0,334" />
                <div ref={registerMaintenanceSectionRef("Inventory")} className="h-0" />
                <span className="text-brand-caption font-semibold text-brand-text-light uppercase tracking-wide">
                  Inventory
                </span>
              </div>

              <div key="inventory-kpi-row" chart_code="fm-inventory-kpi-row" className="h-full grid grid-cols-2 sm:grid-cols-4 gap-3 relative">
                <AddToDashboardButton chartId="fm-inventory-kpi-row" moduleKey="maintenance" subTab="Inventory" height="4" width="12" position="0,351" />
                <StatHeroCard tone="purple" label="Total Items" value={inventoryOverview ? String(inventoryOverview.total_items) : "—"} accent="neutral" subtitle="All types" />
                <StatHeroCard
                  tone="teal"
                  label="Active"
                  value={inventoryOverview ? String(inventoryOverview.active_count) : "—"}
                  accent="success"
                  subtitle={
                    inventoryOverview
                      ? `${Math.round((inventoryOverview.active_count / Math.max(1, inventoryOverview.total_items)) * 100)}% of total`
                      : "Loading…"
                  }
                />
                <StatHeroCard
                  tone="peach"
                  label="Inactive"
                  value={inventoryOverview ? String(inventoryOverview.inactive_count) : "—"}
                  accent="error"
                  subtitle={
                    inventoryOverview
                      ? `${Math.round((inventoryOverview.inactive_count / Math.max(1, inventoryOverview.total_items)) * 100)}% of total`
                      : "Loading…"
                  }
                />
                <StatHeroCard tone="blue" label="Ecofriendly" value={inventoryOverview ? String(inventoryOverview.eco_friendly_count) : "—"} accent="info" subtitle="Tagged sustainable" />
              </div>

              <div key="inventory-urgent-restock" chart_code="fm-inventory-urgent-restock" className="h-full relative">
                <AddToDashboardButton chartId="fm-inventory-urgent-restock" moduleKey="maintenance" subTab="Inventory" height="4" width="12" position="0,355" />
                {inventoryUrgentRestockRows.length ? (
                  <StatListCard
                    title="Urgent restock priority"
                    subtitle="Quantity and expiry details for items needing restock"
                    borderTone="error"
                    rows={inventoryUrgentRestockRows}
                    note="This combined list helps Site Incharge review restock quantities and expiry details together."
                    className="h-full overflow-auto"
                  />
                ) : (
                  <EmptyStateCard
                    title="Urgent restock priority"
                    subtitle="Quantity and expiry details for items needing restock"
                    message="No items currently need urgent restocking."
                    className="h-full overflow-auto"
                  />
                )}
              </div>

              <div key="inventory-type-breakdown" chart_code="fm-inventory-type-breakdown" className="h-full relative">
                <AddToDashboardButton chartId="fm-inventory-type-breakdown" moduleKey="maintenance" subTab="Inventory" height="6" width="12" position="0,359" />
                {inventoryTypeBreakdownData.length ? (
                  <BarChartCard
                    title="Inventory by type and criticality"
                    subtitle="Critical vs Non-Critical, per inventory type"
                    data={inventoryTypeBreakdownData}
                    categoryKey="type"
                    seriesColors={["#2F6FE0", "#5A4BE0", "#9CA3AF"]}
                    series={[
                      { dataKey: "critical", name: "Critical" },
                      { dataKey: "nonCritical", name: "Non-Critical" },
                      ...(inventoryHasUnclassified ? [{ dataKey: "unclassified", name: "Unclassified" }] : []),
                    ]}
                    showInfoIcon
                    className="h-full overflow-auto"
                  />
                ) : (
                  <EmptyStateCard
                    title="Inventory by type and criticality"
                    subtitle="Critical vs Non-Critical, per inventory type"
                    message="No type/criticality breakdown for this period."
                    className="h-full overflow-auto"
                  />
                )}
              </div>

              <div key="inventory-health-score" chart_code="fm-inventory-health-score" className="h-full relative">
                <AddToDashboardButton chartId="fm-inventory-health-score" moduleKey="maintenance" subTab="Inventory" height="3" width="12" position="0,365" />
                <StatHeroCard
                  tone="peach"
                  label="⭐ Inventory Health Score"
                  value={inventoryOverview ? `${inventoryOverview.inventory_health_score}/100` : "—"}
                  accent="warning"
                  subtitle="Composite: availability, turnover, dead stock, cost trend"
                  progress={inventoryOverview?.inventory_health_score ?? 0}
                  className="h-full"
                />
              </div>

              <div key="inventory-consumption-trend" chart_code="fm-inventory-consumption-trend" className="h-full relative">
                <AddToDashboardButton chartId="fm-inventory-consumption-trend" moduleKey="maintenance" subTab="Inventory" height="6" width="12" position="0,368" />
                {inventoryConsumptionTrendData.length ? (
                  <AreaTrendChartCard
                    title="Consumption Cost & Trend"
                    subtitle="Monthly consumption value — is spend rising?"
                    data={inventoryConsumptionTrendData}
                    categoryKey="month"
                    valueKey="value"
                    color={BRAND_HEX.warn}
                    showInfoIcon
                    className="h-full overflow-auto"
                  />
                ) : (
                  <EmptyStateCard
                    title="Consumption Cost & Trend"
                    subtitle="Monthly consumption value"
                    message="No monthly consumption trend for this period."
                    className="h-full overflow-auto"
                  />
                )}
              </div>

              <div key="inventory-category-consumption" chart_code="fm-inventory-category-consumption" className="h-full relative">
                <AddToDashboardButton chartId="fm-inventory-category-consumption" moduleKey="maintenance" subTab="Inventory" height="6" width="12" position="0,374" />
                {inventoryCategoryConsumptionData.length ? (
                  <BarChartCard
                    title="Category-wise Consumption Quantity"
                    subtitle="Quantity consumed per inventory category"
                    data={inventoryCategoryConsumptionData}
                    categoryKey="category"
                    orientation="horizontal"
                    height={Math.max(220, inventoryCategoryConsumptionData.length * 30)}
                    categoryColors={inventoryCategoryConsumptionData.map(() => BRAND_HEX.orange)}
                    series={[{ dataKey: "value", name: "Quantity consumed" }]}
                    showInfoIcon
                    className="h-full overflow-auto"
                  />
                ) : (
                  <EmptyStateCard
                    title="Category-wise Consumption Quantity"
                    subtitle="Quantity consumed per inventory category"
                    message="No category-wise consumption data for this period."
                    className="h-full overflow-auto"
                  />
                )}
              </div>

              <div key="waste-section-label" chart_code="fm-waste-section-label" className="h-full flex items-center gap-2 relative">
                <AddToDashboardButton chartId="fm-waste-section-label" moduleKey="maintenance" subTab="Waste" height="1" width="12" position="0,393" />
                <div ref={registerMaintenanceSectionRef("Waste")} className="h-0" />
                <span className="text-sm">♻</span>
                <span className="text-brand-caption font-semibold text-brand-text-light uppercase tracking-wide">
                  Waste Operations
                </span>
                <span className="text-brand-caption text-brand-text-light">
                  {wasteOverview
                    ? `${wasteOverview.total_generated_kg.toLocaleString()} KG total · ${wasteOverview.record_count} records${
                        wasteOverview.last_activity_date ? ` · Last update ${wasteOverview.last_activity_date}` : ""
                      }`
                    : "Loading…"}
                </span>
              </div>

              <div key="waste-kpi-row" chart_code="fm-waste-kpi-row" className="h-full grid grid-cols-2 sm:grid-cols-4 gap-3 relative">
                <AddToDashboardButton chartId="fm-waste-kpi-row" moduleKey="maintenance" subTab="Waste" height="4" width="12" position="0,394" />
                <StatHeroCard
                  tone="purple"
                  label="Waste Generated"
                  value={wasteOverview ? `${wasteOverview.total_generated_kg.toLocaleString()} KG` : "…"}
                  accent="neutral"
                  subtitle={
                    wasteOverview
                      ? `${wasteOverview.record_count} records${wasteOverview.last_activity_date ? ` · Last: ${wasteOverview.last_activity_date}` : ""}`
                      : undefined
                  }
                />
                <StatHeroCard
                  tone="teal"
                  label="Total Recycled"
                  value={wasteOverview ? `${wasteOverview.total_recycled_kg.toLocaleString()} KG` : "…"}
                  accent="success"
                  subtitle={wasteOverview ? `${wasteOverview.recycling_rate_percent}% of total generated` : undefined}
                />
                <StatHeroCard
                  tone="peach"
                  label="Vendor Coverage"
                  value={wasteOverview ? `${wasteOverview.vendor_coverage_percent}%` : "…"}
                  accent={wasteOverview && wasteOverview.vendor_coverage_percent >= 80 ? "success" : "warning"}
                  subtitle="Records with a collection vendor tagged"
                />
                <StatHeroCard
                  tone="blue"
                  label="Days Since Last Activity"
                  value={
                    wasteOverview?.days_since_last_activity !== null && wasteOverview?.days_since_last_activity !== undefined
                      ? `${wasteOverview.days_since_last_activity}`
                      : "…"
                  }
                  accent={wasteFreshnessTone === "red" ? "error" : wasteFreshnessTone === "amber" ? "warning" : "success"}
                  subtitle={wasteOverview?.last_activity_date ? `Last: ${wasteOverview.last_activity_date}` : undefined}
                />
              </div>

              <div key="waste-breakdown" chart_code="fm-waste-breakdown" className="h-full relative">
                <AddToDashboardButton chartId="fm-waste-breakdown" moduleKey="maintenance" subTab="Waste" height="8" width="6" position="0,403" />
                {wasteCategoryProgressRows.length || wasteCommodityProgressRows.length || wasteBuildingProgressRows.length ? (
                  <ProgressListCard
                    title="Waste Breakdown"
                    subtitle={
                      wasteOverview
                        ? `By category, commodity & building · ${wasteOverview.total_generated_kg.toLocaleString()} KG total`
                        : "By category, commodity & building"
                    }
                    sections={[
                      ...(wasteCategoryProgressRows.length ? [{ heading: "By Category", rows: wasteCategoryProgressRows }] : []),
                      ...(wasteCommodityProgressRows.length ? [{ heading: "By Commodity", rows: wasteCommodityProgressRows }] : []),
                      ...(wasteBuildingProgressRows.length ? [{ heading: "By Building", rows: wasteBuildingProgressRows }] : []),
                    ]}
                    className="h-full overflow-auto"
                  />
                ) : (
                  <EmptyStateCard title="Waste Breakdown" message="No waste breakdown records for the selected sites, date range and filters." className="h-full" />
                )}
              </div>

              <div key="waste-sustainability" chart_code="fm-waste-sustainability" className="h-full relative">
                <AddToDashboardButton chartId="fm-waste-sustainability" moduleKey="maintenance" subTab="Waste" height="8" width="6" position="6,403" />
                <Card className="border-brand-border h-full overflow-auto">
                  <CardHeader className="pb-2">
                    <h3 className="text-brand-body-3 font-semibold text-brand-text">Sustainability Overview</h3>
                    <p className="text-brand-body-5 text-brand-text-light">Performance vs targets</p>
                  </CardHeader>
                  <CardContent>
                    <div className="text-brand-caption font-semibold text-brand-text-light uppercase tracking-wide mb-2">
                      Confirmed Metrics
                    </div>
                    <div className="space-y-2">
                      <div className="flex items-center justify-between text-brand-body-5">
                        <span className="text-brand-text">Recycling Rate</span>
                        <span className="flex items-center gap-2">
                          <span className="w-14 h-1.5 bg-brand-bg rounded-full overflow-hidden inline-block">
                            <span
                              className="h-full rounded-full block"
                              style={{ width: `${Math.min(100, wasteOverview?.recycling_rate_percent ?? 0)}%`, backgroundColor: BRAND_HEX.warn }}
                            />
                          </span>
                          <span className="font-semibold" style={{ color: BRAND_HEX.warn }}>
                            {wasteOverview ? `${wasteOverview.recycling_rate_percent}%` : "–"}
                          </span>
                        </span>
                      </div>
                      <div className="flex items-center justify-between text-brand-body-5">
                        <span className="text-brand-text">Recycled Weight</span>
                        <span className="font-semibold text-brand-success">
                          {wasteOverview ? `${wasteOverview.total_recycled_kg.toLocaleString()} KG` : "–"}
                        </span>
                      </div>
                      <div className="flex items-center justify-between text-brand-body-5">
                        <span className="text-brand-text">Hazardous Waste</span>
                        {wasteHazardousRow ? (
                          <span className="flex flex-col items-end gap-1">
                            <span className="font-semibold" style={{ color: BRAND_HEX.warn }}>
                              {wasteHazardousRow.generated_kg.toLocaleString()} KG
                            </span>
                            {wasteHazardousRow.recycled_kg > 0 && (
                              <TableBadge tone="green">
                                {`${wasteHazardousRow.recycled_kg.toLocaleString()} KG recycled`}
                              </TableBadge>
                            )}
                          </span>
                        ) : (
                          <TableBadge tone="grey">No hazardous waste logged</TableBadge>
                        )}
                      </div>
                    </div>
                    {wasteOverview?.last_activity_date && (
                      <p className="text-brand-caption text-brand-text-light py-2">Last Activity: {wasteOverview.last_activity_date}</p>
                    )}
                  </CardContent>
                </Card>
              </div>

              <div key="waste-weekly-trend-stale" chart_code="fm-waste-weekly-trend-stale" className="h-full relative">
                <AddToDashboardButton chartId="fm-waste-weekly-trend-stale" moduleKey="maintenance" subTab="Waste" height="4" width="12" position="0,411" />
                {wasteWeeklyTrendData.length ? (
                  <BarChartCard
                    title="Waste Generation — Weekly Trend"
                    subtitle="Generated vs recycled, by week"
                    data={wasteWeeklyTrendData}
                    categoryKey="week"
                    series={[
                      { dataKey: "generated", name: "Generated (KG)" },
                      { dataKey: "recycled", name: "Recycled (KG)" },
                    ]}
                    showInfoIcon
                    className="h-full overflow-auto"
                  />
                ) : (
                  <EmptyStateCard
                    title="Waste Generation — Weekly Trend"
                    message={
                      wasteOverview?.days_since_last_activity
                        ? `No weekly trend data — last activity was ${wasteOverview.days_since_last_activity} day(s) ago.`
                        : "No weekly waste trend data for the selected sites and date range."
                    }
                    className="h-full"
                  />
                )}
              </div>

              <div key="waste-records-table" chart_code="fm-waste-records-table" className="h-full relative">
                <AddToDashboardButton chartId="fm-waste-records-table" moduleKey="maintenance" subTab="Waste" height="8" width="12" position="0,415" />
                {wasteRecordRows.length ? (
                  <DataTableCard
                    title="Waste Records"
                    subtitle="Individual waste records for the selected sites and date range"
                    columns={wasteRecordColumns}
                    data={wasteRecordRows}
                    getRowKey={(row) => row.__rowKey}
                    className="h-full overflow-auto"
                  />
                ) : wasteCategoryTableRows.length ? (
                  <DataTableCard
                    title="Waste Generation by Category"
                    subtitle={
                      wasteOverview ? `${wasteOverview.record_count} records aggregated · Category · KG · Recycled %` : "Category · KG · Recycled %"
                    }
                    columns={WASTE_CATEGORY_TABLE_COLUMNS}
                    data={wasteCategoryTableRows}
                    getRowKey={(row) => row.category}
                    insight="The waste API returns category/commodity/building aggregates, not a per-record log — this table shows the category-level rollup."
                    className="h-full overflow-auto"
                  />
                ) : (
                  <EmptyStateCard title="Waste Generation by Category" message="No waste category records for the selected sites and date range." className="h-full" />
                )}
              </div>

              <div
                key="waste-handoff-banner"

                chart_code="fm-waste-handoff-banner"
                className={cn(
                  "h-full overflow-auto rounded-lg p-3 flex items-center border relative",
                  wasteFreshnessTone === "red" && "bg-brand-light border-brand",
                  wasteFreshnessTone === "amber" && "bg-brand-warning-light border-brand-warning",
                  wasteFreshnessTone === "green" && "bg-brand-success-bg border-brand-success"
                )}
              >
                <AddToDashboardButton chartId="fm-waste-handoff-banner" moduleKey="maintenance" subTab="Waste" height="2" width="12" position="0,423" />
                <p
                  className={cn(
                    "text-brand-body-5 leading-relaxed",
                    wasteFreshnessTone === "red" && "text-brand",
                    wasteFreshnessTone === "amber" && "text-[#8A5A00]",
                    wasteFreshnessTone === "green" && "text-brand-success"
                  )}
                >
                  {wasteOverview
                    ? wasteFreshnessTone === "red"
                      ? `No waste activity logged in ${wasteOverview.days_since_last_activity} days (last: ${
                          wasteOverview.last_activity_date ?? "unknown"
                        }) — waste logging responsibility needs an explicit owner.`
                      : wasteFreshnessTone === "amber"
                      ? `Waste logging is slowing down — ${wasteOverview.days_since_last_activity} days since the last recorded activity (${
                          wasteOverview.last_activity_date ?? "unknown"
                        }).`
                      : `Waste logging is current — last activity ${wasteOverview.days_since_last_activity} day(s) ago (${
                          wasteOverview.last_activity_date ?? "unknown"
                        }).`
                    : "Loading waste activity freshness…"}
                </p>
              </div>

              <div key="attendance-section-label" chart_code="fm-attendance-section-label" className="h-full flex items-center relative">
                <AddToDashboardButton chartId="fm-attendance-section-label" moduleKey="maintenance" subTab="Attendance" height="1" width="12" position="0,426" />
                <div ref={registerMaintenanceSectionRef("Attendance")} className="h-0" />
                <span className="text-brand-caption font-semibold text-brand-text-light uppercase tracking-wide">
                  Attendance
                </span>
              </div>

              <div key="attendance-card" chart_code="fm-attendance-card" className="h-full relative">
                <AddToDashboardButton chartId="fm-attendance-card" moduleKey="maintenance" subTab="Attendance" height="6" width="12" position="0,427" />
                <Card className="border-brand-border h-full overflow-auto">
                  <CardHeader className="pb-2 flex-row items-center justify-between">
                    <div>
                      <h3 className="text-brand-body-3 font-semibold text-brand-text">🧑‍🤝‍🧑 Attendance</h3>
                      <p className="text-brand-body-5 text-brand-text-light">Staff on-site today (live snapshot)</p>
                    </div>
                    <TableBadge tone="green">Live</TableBadge>
                  </CardHeader>
                  <CardContent>
                    {attendanceOverview ? (
                      <div className="divide-y divide-brand-border">
                        <div className="flex items-center justify-between py-2.5 first:pt-0 last:pb-0 text-brand-body-5">
                          <span className="text-brand-text">Present</span>
                          <span className="font-bold text-brand-success">
                            {attendanceOverview.present_count} / {attendanceOverview.roster_size}
                          </span>
                        </div>
                        <div className="flex items-center justify-between py-2.5 first:pt-0 last:pb-0 text-brand-body-5">
                          <span className="text-brand-text">Absent</span>
                          <TableBadge tone={attendanceOverview.absent_count > 0 ? "amber" : "green"}>{attendanceOverview.absent_count}</TableBadge>
                        </div>
                        <div className="flex items-center justify-between py-2.5 first:pt-0 last:pb-0 text-brand-body-5">
                          <span className="text-brand-text">Late Today</span>
                          <TableBadge tone={attendanceOverview.late_count > 0 ? "amber" : "grey"}>{attendanceOverview.late_count}</TableBadge>
                        </div>
                        <div className="flex items-center justify-between py-2.5 first:pt-0 last:pb-0 text-brand-body-5">
                          <span className="text-brand-text">On-Time Check-In %</span>
                          <TableBadge tone={attendanceOverview.on_time_percent >= 80 ? "green" : "amber"}>{attendanceOverview.on_time_percent}%</TableBadge>
                        </div>
                      </div>
                    ) : (
                      <div className="flex h-24 items-center justify-center text-brand-body-5 text-brand-text-light">Loading…</div>
                    )}
                    {attendanceOverview?.roster_size === 0 && (
                      <p className="text-brand-caption text-brand-text-light mt-3 pt-2 border-t border-brand-border">
                        This is a live "today" snapshot, not scoped by the selected date range — an empty roster means no attendance was recorded for
                        today at these sites.
                      </p>
                    )}
                  </CardContent>
                </Card>
              </div>

              <div key="attendance-trend" chart_code="fm-attendance-trend" className="h-full relative">
                <AddToDashboardButton chartId="fm-attendance-trend" moduleKey="maintenance" subTab="Attendance" height="5" width="12" position="0,433" />
                {attendanceTrendChartData.length ? (
                  <MultiAreaTrendChartCard
                    title="Attendance trend"
                    subtitle="Monthly present vs absent staff"
                    data={attendanceTrendChartData}
                    categoryKey="month"
                    series={[
                      { dataKey: "presentStaff", name: "Present staff", color: BRAND_HEX.ok },
                      { dataKey: "absentStaff", name: "Absent staff", color: BRAND_HEX.err },
                    ]}
                    unit=" staff"
                    showInfoIcon
                    className="h-full overflow-auto"
                  />
                ) : (
                  <EmptyStateCard title="Attendance trend" message="No monthly attendance trend data for the selected sites and date range." className="h-full" />
                )}
              </div>

              <div key="attendance-department-wise" chart_code="fm-attendance-department-wise" className="h-full relative">
                <AddToDashboardButton chartId="fm-attendance-department-wise" moduleKey="maintenance" subTab="Attendance" height="5" width="12" position="0,438" />
                {attendanceDepartmentRows.length ? (
                  <DataTableCard
                    title="Department-wise Present/Absent"
                    subtitle="Where are the gaps concentrated?"
                    columns={ATTENDANCE_DEPARTMENT_COLUMNS}
                    data={attendanceDepartmentRows}
                    getRowKey={(row) => row.pms_department_id ?? row.department_name}
                    visibleRows={6}
                    className="h-full overflow-auto"
                  />
                ) : (
                  <EmptyStateCard
                    title="Department-wise Present/Absent"
                    message="No department-level attendance breakdown for the selected sites and date range."
                    className="h-full"
                  />
                )}
              </div>

              <div key="attendance-staffing-breach" chart_code="fm-attendance-staffing-breach" className="h-full relative">
                <AddToDashboardButton chartId="fm-attendance-staffing-breach" moduleKey="maintenance" subTab="Attendance" height="6" width="12" position="0,443" />
                {attendanceStaffingGapChartData.length ? (
                  <ComboBarLineChartCard
                    title="Staffing gaps vs ticket breach rate"
                    subtitle="Same days plotted together — do staffing absences align with ticket breach spikes?"
                    data={attendanceStaffingGapChartData}
                    categoryKey="date"
                    bar={{ dataKey: "absentStaff", name: "AC Staff Absent", unit: "staff" }}
                    line={{ dataKey: "breachPercent", name: "AC Ticket Breach %", unit: "%" }}
                    showInfoIcon
                    insight={attendanceStaffingGapInsight}
                    insightVariant="plain"
                    className="h-full overflow-auto"
                  />
                ) : (
                  <EmptyStateCard
                    title="Staffing gaps vs ticket breach rate"
                    subtitle="Daily absent staff and ticket breach percentages"
                    message="No staffing-gap or ticket-breach correlation data for the selected sites and date range."
                    className="h-full"
                  />
                )}
              </div>

              <div key="attendance-repeat-lateness" chart_code="fm-attendance-repeat-lateness" className="h-full relative">
                <AddToDashboardButton chartId="fm-attendance-repeat-lateness" moduleKey="maintenance" subTab="Attendance" height="5" width="12" position="0,449" />
                {attendanceRepeatAbsenceRows.length ||
                attendanceConsecutiveAbsenteeRows.length ||
                attendanceHabitualLatecomerRows.length ? (
                  <StatListCard
                    title="Repeat absence & habitual lateness"
                    subtitle="Repeat absence rates, consecutive absences, and habitual late check-ins"
                    rows={[
                      ...attendanceRepeatAbsenceRows,
                      ...attendanceConsecutiveAbsenteeRows,
                      ...attendanceHabitualLatecomerRows,
                    ]}
                    className="h-full overflow-auto"
                  />
                ) : (
                  <EmptyStateCard
                    title="Repeat absence & habitual lateness"
                    message="No repeat-absence, consecutive-absence, or habitual-lateness patterns found for the selected sites and date range."
                    className="h-full"
                  />
                )}
              </div>

              <div key="survey-section-label" chart_code="fm-survey-section-label" className="h-full flex items-center relative">
                <AddToDashboardButton chartId="fm-survey-section-label" moduleKey="maintenance" subTab="Survey" height="1" width="12" position="0,454" />
                <div ref={registerMaintenanceSectionRef("Survey")} className="h-0" />
                <span className="text-brand-caption font-semibold text-brand-text-light uppercase tracking-wide">
                  Survey
                </span>
                <Select value={selectedSurveyId} onValueChange={setSelectedSurveyId}>
                  <SelectTrigger className="ml-4 h-8 w-56 bg-white text-xs" aria-label="Filter survey section by survey">
                    <SelectValue placeholder="All Surveys" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Surveys</SelectItem>
                    {surveyTitles.map((t) => (
                      <SelectItem key={t.id} value={String(t.id)}>
                        {t.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div key="survey-kpi-row" chart_code="fm-survey-kpi-row" className="h-full grid grid-cols-2 sm:grid-cols-4 gap-3 relative">
                <AddToDashboardButton chartId="fm-survey-kpi-row" moduleKey="maintenance" subTab="Survey" height="4" width="12" position="0,455" />
                <StatHeroCard
                  tone="purple"
                  label="Avg CSAT"
                  value={surveyOverview?.csat?.score != null ? `${surveyOverview.csat.score}` : surveyOverview ? "—" : "…"}
                  accent={surveyOverview?.csat?.score != null && surveyOverview.csat.score >= 3 ? "success" : "error"}
                  subtitle={
                    surveyOverview
                      ? `out of ${surveyOverview.csat?.out_of ?? 5}${surveyOverview.csat?.survey_name ? ` · ${surveyOverview.csat.survey_name}` : ""}`
                      : undefined
                  }
                />
                <StatHeroCard
                  tone="teal"
                  label="Total Questions"
                  value={surveyOverview ? `${surveyOverview.total_questions?.count ?? 0}` : "…"}
                  accent="neutral"
                  subtitle={surveyOverview?.total_questions?.question_text}
                />
                <StatHeroCard
                  tone="peach"
                  label="Positive Sentiment"
                  value={surveyOverview ? `${surveyOverview.positive?.count ?? 0}` : "…"}
                  accent="success"
                  subtitle={surveyOverview ? `${surveyOverview.positive?.percent ?? 0}% of responses` : undefined}
                />
                <StatHeroCard
                  tone="blue"
                  label="Negative Sentiment"
                  value={surveyOverview ? `${surveyOverview.negative?.count ?? 0}` : "…"}
                  accent="error"
                  subtitle={surveyOverview ? `${surveyOverview.negative?.percent ?? 0}% of responses` : undefined}
                />
              </div>

              <div key="survey-satisfaction-scale" chart_code="fm-survey-satisfaction-scale" className="h-full relative">
                <AddToDashboardButton chartId="fm-survey-satisfaction-scale" moduleKey="maintenance" subTab="Survey" height="4" width="12" position="0,459" />
                {surveyOverview?.questions?.length ? (
                  <SurveyResponseScaleCard questions={surveyOverview.questions} className="h-full overflow-auto" />
                ) : (
                  <EmptyStateCard
                    title="Per-question response scale"
                    subtitle="5-point response scale, not just positive/negative"
                    message="No per-question responses for the selected survey and date range."
                    className="h-full"
                  />
                )}
              </div>

              <div key="survey-response-by-category" chart_code="fm-survey-response-by-category" className="h-full relative">
                <AddToDashboardButton chartId="fm-survey-response-by-category" moduleKey="maintenance" subTab="Survey" height="6" width="12" position="0,463" />
                {surveyCategoryRows.length ? (
                  <ProgressListCard
                    title="Response by Category"
                    subtitle={surveyBreakdown ? `Total Selections: ${surveyBreakdown.total_selections} · what's actually driving the score` : undefined}
                    sections={[{ rows: surveyCategoryRows }]}
                    className="h-full overflow-auto"
                  />
                ) : (
                  <EmptyStateCard title="Response by Category" message="No categorized survey responses for the selected sites and date range." className="h-full" />
                )}
              </div>

              <div key="survey-weekly-csat-trend" chart_code="fm-survey-weekly-csat-trend" className="h-full relative">
                <AddToDashboardButton chartId="fm-survey-weekly-csat-trend" moduleKey="maintenance" subTab="Survey" height="5" width="12" position="0,469" />
                {surveyTrendData.length ? (
                  <BarChartCard
                    title="Weekly CSAT trend"
                    subtitle={`Average CSAT by ${SURVEY_CSAT_PERIOD_LABEL[surveyTrendPeriod].toLowerCase()}`}
                    headerExtra={<SurveyPeriodTabs value={surveyTrendPeriod} onChange={setSurveyTrendPeriod} />}
                    data={surveyTrendData}
                    categoryKey="week"
                    series={[{ dataKey: "csat", name: "CSAT" }]}
                    showInfoIcon
                    className="h-full overflow-auto"
                  />
                ) : (
                  <EmptyStateCard
                    title="Weekly CSAT trend"
                    headerExtra={<SurveyPeriodTabs value={surveyTrendPeriod} onChange={setSurveyTrendPeriod} />}
                    message={surveyTrendLoading ? "Loading…" : `No ${surveyTrendPeriod} CSAT trend data for the selected filters.`}
                    className="h-full"
                  />
                )}
              </div>

              <div key="survey-weekly-breakdown-table" chart_code="fm-survey-weekly-breakdown-table" className="h-full relative">
                <AddToDashboardButton chartId="fm-survey-weekly-breakdown-table" moduleKey="maintenance" subTab="Survey" height="6" width="12" position="0,474" />
                <DataTableCard
                  title="Weekly CSAT Breakdown"
                  headerExtra={<SurveyPeriodTabs value={surveyCsatPeriod} onChange={setSurveyCsatPeriod} />}
                  columns={surveyCsatColumns}
                  data={surveyCsatRows}
                  getRowKey={(row) => surveyCsatRowLabel(row)}
                  emptyMessage={surveyCsatLoading ? "Loading…" : `No ${surveyCsatPeriod} CSAT breakdown for the selected filters.`}
                  className="h-full overflow-auto"
                />
              </div>

              <div key="survey-hourly-response" chart_code="fm-survey-hourly-response" className="h-full relative">
                <AddToDashboardButton chartId="fm-survey-hourly-response" moduleKey="maintenance" subTab="Survey" height="6" width="12" position="0,480" />
                {surveyTiming && surveyTiming.total_responses > 0 ? (
                  <ResponseHeatmapCard
                    title="Response timing — hour of day"
                    subtitle={`Total Response: ${surveyTiming.total_responses} · when do people actually respond`}
                    headerExtra={<SurveyPeriodTabs value={surveyTimingPeriod} onChange={setSurveyTimingPeriod} />}
                    rows={surveyTiming.rows}
                    columns={surveyTiming.columns}
                    matrix={surveyTiming.matrix}
                    scale={surveyTiming.scale}
                    className="h-full overflow-auto"
                  />
                ) : (
                  <EmptyStateCard
                    title="Response timing — hour of day"
                    headerExtra={<SurveyPeriodTabs value={surveyTimingPeriod} onChange={setSurveyTimingPeriod} />}
                    message={
                      surveyTimingLoading
                        ? "Loading…"
                        : `No survey responses recorded for the selected filters in this ${SURVEY_CSAT_PERIOD_LABEL[surveyTimingPeriod].toLowerCase()} view.`
                    }
                    className="h-full"
                  />
                )}
              </div>

              <div key="vendor-section-label" chart_code="fm-vendor-section-label" className="h-full flex items-center relative">
                <AddToDashboardButton chartId="fm-vendor-section-label" moduleKey="maintenance" subTab="Vendor" height="1" width="12" position="0,485" />
                <div ref={registerMaintenanceSectionRef("Vendor")} className="h-0" />
                <span className="text-brand-caption font-semibold text-brand-text-light uppercase tracking-wide">
                  Vendor Management
                </span>
              </div>

              <div key="vendor-kpi-row" chart_code="fm-vendor-kpi-row" className="h-full grid grid-cols-2 sm:grid-cols-4 gap-3 overflow-auto relative">
                <AddToDashboardButton chartId="fm-vendor-kpi-row" moduleKey="maintenance" subTab="Vendor" height="8" width="12" position="0,486" />
                <StatHeroCard
                  tone="purple"
                  label="Active Vendors"
                  value={vendorOverview ? `${vendorOverview.active_count}` : "…"}
                  accent="neutral"
                  subtitle={vendorOverview ? `${vendorOverview.total_vendors} total · ${vendorOverview.inactive_count} inactive` : undefined}
                />
                <StatHeroCard
                  tone="teal"
                  label="Onboarding Pending"
                  value={vendorOverview ? `${vendorOverview.onboarding_pending_count}` : "…"}
                  accent={vendorOverview && vendorOverview.onboarding_pending_count > 0 ? "warning" : "success"}
                  subtitle="Vendors yet to complete onboarding"
                />
                <StatHeroCard
                  tone="peach"
                  label="Pending Vendor Tasks"
                  value={vendorOverview ? `${vendorOverview.pending_vendor_tasks}` : "…"}
                  accent={vendorOverview && vendorOverview.pending_vendor_tasks > 0 ? "warning" : "success"}
                  subtitle="GRN · PR · approvals awaiting action"
                />
                <StatHeroCard
                  tone="blue"
                  label="KYC Due ≤ 30 Days"
                  value={vendorOverview ? `${vendorOverview.kyc.due_within_30_days}` : "…"}
                  accent={vendorOverview && vendorOverview.kyc.due_within_30_days > 0 ? "error" : "success"}
                  subtitle={vendorOverview ? `${vendorOverview.kyc.tracked_count} vendors with KYC tracked` : undefined}
                />
                <StatHeroCard
                  tone="purple"
                  label="SLA Compliance"
                  value={vendorPerformance ? `${vendorPerformance.overall.sla_compliance_percent}%` : "…"}
                  accent={vendorPerformance && vendorPerformance.overall.sla_compliance_percent >= 80 ? "success" : "warning"}
                  subtitle={
                    vendorPerformance
                      ? `${vendorPerformance.overall.total_requests} requests · ${vendorPerformance.overall.breached} breached`
                      : undefined
                  }
                />
                <StatHeroCard
                  tone="teal"
                  label="Vendors At KYC Risk"
                  value={vendorKycStatus ? `${vendorKycStatus.total_at_risk_count}` : vendorKycRisk ? `${vendorKycRisk.total_at_risk_count}` : "…"}
                  accent={(vendorKycStatus ?? vendorKycRisk)?.total_at_risk_count ? "error" : "success"}
                  subtitle={
                    vendorKycStatus
                      ? `${vendorKycStatus.expired_count} expired · ${vendorKycStatus.missing_count} missing · of ${vendorKycStatus.total_active_count} active`
                      : vendorKycRisk
                        ? `of ${vendorKycRisk.total_active_count} active vendors`
                        : undefined
                  }
                />
                <StatHeroCard
                  tone="blue"
                  label="Vendor Performance Score"
                  value={vendorPerformanceScore?.score != null ? `${vendorPerformanceScore.score}` : "…"}
                  accent={vendorPerformanceScore?.score != null && vendorPerformanceScore.score >= 70 ? "success" : "warning"}
                  subtitle={
                    vendorPerformanceScore
                      ? `Grade ${vendorPerformanceScore.grade ?? "–"} · SLA ${vendorPerformanceScore.sla_compliance_percent ?? "–"}% · Contract fulfilment ${vendorPerformanceScore.contract_fulfilment_percent ?? "–"}%`
                      : undefined
                  }
                  progress={vendorPerformanceScore?.score ?? undefined}
                />
                <StatHeroCard
                  tone="peach"
                  label="On-time Visit Completion"
                  value={vendorOnTime?.on_time_percent != null ? `${vendorOnTime.on_time_percent}%` : "…"}
                  accent={vendorOnTime?.on_time_percent != null && vendorOnTime.on_time_percent >= 80 ? "success" : "warning"}
                  subtitle={
                    vendorOnTime
                      ? `${vendorOnTime.on_time_visits} on time · ${vendorOnTime.completed_visits} completed · ${vendorOnTime.missed_visits} missed of ${vendorOnTime.scheduled_visits}`
                      : undefined
                  }
                  progress={vendorOnTime?.on_time_percent ?? undefined}
                />
                <StatHeroCard
                  tone="purple"
                  label="Contract Renewals Due"
                  value={vendorRenewals ? `${vendorRenewals.total_renewals_due.toLocaleString()}` : "…"}
                  accent={vendorRenewals && vendorRenewals.total_renewals_due > 0 ? "warning" : "success"}
                  subtitle={vendorRenewals ? `${vendorRenewals.amc_renewals_due.toLocaleString()} AMC · ${vendorRenewals.kyc_renewals_due} KYC` : undefined}
                />
              </div>

              {/*
              <div key="vendor-repeat-requests" chart_code="fm-vendor-repeat-requests" className="h-full relative">
                <AddToDashboardButton chartId="fm-vendor-repeat-requests" moduleKey="maintenance" subTab="Vendor" height="5" width="12" position="0,494" />
                {vendorRepeatIssueRows.length ? (
                  <StatListCard
                    title="Repeat service requests — same vendor, same issue"
                    subtitle='Not "is this vendor slow" — "does their fix actually hold?"'
                    borderTone="error"
                    rows={vendorRepeatIssueRows}
                    className="h-full overflow-auto"
                  />
                ) : (
                  <EmptyStateCard
                    title="Repeat service requests"
                    subtitle='Not "is this vendor slow" — "does their fix actually hold?"'
                    message="No repeat-issue vendor requests for the selected sites and date range."
                    className="h-full"
                  />
                )}
              </div>
              */}

              {/*
              <div key="vendor-health" chart_code="fm-vendor-health" className="h-full relative">
                <AddToDashboardButton chartId="fm-vendor-health" moduleKey="maintenance" subTab="Vendor" height="6" width="12" position="0,506" />
                <StatListCard
                  title="Vendor Health"
                  subtitle="Compliance — drill any item"
                  rows={
                    vendorOverview
                      ? [
                          {
                            label: "KYC Due ≤ 30 days",
                            badge: { tone: (vendorOverview.kyc.due_within_30_days > 0 ? "red" : "green") as TableBadgeTone, label: `${vendorOverview.kyc.due_within_30_days}` },
                          },
                          {
                            label: "Onboarding Pending",
                            badge: { tone: (vendorOverview.onboarding_pending_count > 0 ? "amber" : "green") as TableBadgeTone, label: `${vendorOverview.onboarding_pending_count}` },
                          },
                          { label: "Inactive Vendors", badge: { tone: "grey" as TableBadgeTone, label: `${vendorOverview.inactive_count}` } },
                          {
                            label: "Contract Renewals Due",
                            badge: {
                              tone: (vendorRenewals && vendorRenewals.total_renewals_due > 0 ? "amber" : "green") as TableBadgeTone,
                              label: vendorRenewals ? `${vendorRenewals.total_renewals_due.toLocaleString()}` : "–",
                            },
                          },
                          {
                            label: "Missed Visits (all vendors)",
                            badge: {
                              tone: (vendorApiData.health && vendorApiData.health.total_missed_visits > 0 ? "red" : "green") as TableBadgeTone,
                              label: vendorApiData.health ? `${vendorApiData.health.total_missed_visits.toLocaleString()}` : "–",
                            },
                          },
                          {
                            label: "KYC Expired / Missing",
                            badge: {
                              tone: (vendorKycStatus && vendorKycStatus.total_at_risk_count > 0 ? "red" : "green") as TableBadgeTone,
                              label: vendorKycStatus ? `${vendorKycStatus.expired_count} / ${vendorKycStatus.missing_count}` : "–",
                            },
                          },
                        ]
                      : []
                  }
                  className="h-full overflow-auto"
                />
              </div>
              */}

              {/*
              <div key="vendor-expired-kyc" chart_code="fm-vendor-expired-kyc" className="h-full relative">
                <AddToDashboardButton chartId="fm-vendor-expired-kyc" moduleKey="maintenance" subTab="Vendor" height="5" width="12" position="0,518" />
                {vendorExpiredKycRows.length ? (
                  <StatListCard
                    title="Active vendors with expired or missing KYC"
                    subtitle="A paperwork gap becomes a legal/payment risk when the vendor holds a live contract"
                    borderTone="error"
                    rows={vendorExpiredKycRows}
                    className="h-full overflow-auto"
                  />
                ) : (
                  <EmptyStateCard
                    title="Active vendors with expired or missing KYC"
                    subtitle="A paperwork gap becomes a legal/payment risk when the vendor holds a live contract"
                    message="No vendors currently flagged with expired KYC on a live contract."
                    className="h-full"
                  />
                )}
              </div>
              */}

              {/*
              <div key="vendor-missed-visits" chart_code="fm-vendor-missed-visits" className="h-full relative">
                <AddToDashboardButton chartId="fm-vendor-missed-visits" moduleKey="maintenance" subTab="Vendor" height="7" width="6" position="0,525" />
                {vendorMissedVisitData.length ? (
                  <BarChartCard
                    title="Missed visits by vendor"
                    subtitle={vendorHealth ? `${vendorHealth.total_missed_visits.toLocaleString()} missed visits in total` : undefined}
                    data={vendorMissedVisitData}
                    categoryKey="vendor"
                    orientation="horizontal"
                    showAllCategoryLabels
                    categoryColors={vendorMissedVisitData.map((_, i) => getVedaColor(i))}
                    series={[{ dataKey: "missed", name: "Missed visits" }]}
                    height={Math.max(260, vendorMissedVisitData.length * 28)}
                    className="h-full overflow-auto"
                  />
                ) : (
                  <EmptyStateCard title="Missed visits by vendor" message="No missed vendor visits for the selected sites and date range." className="h-full" />
                )}
              </div>
              */}

              {/*
              <div key="vendor-contract-performance" chart_code="fm-vendor-contract-performance" className="h-full relative">
                <AddToDashboardButton chartId="fm-vendor-contract-performance" moduleKey="maintenance" subTab="Vendor" height="8" width="12" position="0,532" />
                {vendorPerformanceTableRows.length ? (
                  <DataTableCard
                    title="Vendor request & SLA performance"
                    subtitle={
                      vendorPerformance
                        ? `${vendorPerformance.overall.total_requests} requests · ${vendorPerformance.overall.breached} breached · ${vendorPerformance.overall.sla_compliance_percent}% SLA compliance`
                        : undefined
                    }
                    columns={VENDOR_PERFORMANCE_TABLE_COLUMNS}
                    data={vendorPerformanceTableRows}
                    getRowKey={(row) => row.vendorName}
                    insight="AMC contract and visit details are shown in the Vendor Performance summary above."
                    className="h-full overflow-auto no-drag"
                  />
                ) : (
                  <EmptyStateCard title="Vendor request & SLA performance" message="No per-vendor request/SLA data for the selected sites and date range." className="h-full" />
                )}
              </div>
              */}

              <div key="vendor-response-time" chart_code="fm-vendor-response-time" className="h-full relative">
                <AddToDashboardButton chartId="fm-vendor-response-time" moduleKey="maintenance" subTab="Vendor" height="7" width="6" position="0,497" />
                {vendorPerformanceRows.length ? (
                  <ProgressListCard
                    title="Vendor Response / SLA Performance"
                    subtitle="SLA compliance % by vendor"
                    sections={[{ rows: vendorPerformanceRows }]}
                    className="h-full overflow-auto"
                  />
                ) : (
                  <EmptyStateCard title="Vendor Response / SLA Performance" message="No per-vendor SLA performance data for the selected sites and date range." className="h-full" />
                )}
              </div>

              <div key="vendor-amc-status-table" chart_code="fm-vendor-amc-status-table" className="h-full relative">
                <AddToDashboardButton chartId="fm-vendor-amc-status-table" moduleKey="maintenance" subTab="Vendor" height="7" width="6" position="6,497" />
                {vendorContractTableRows.length ? (
                  <DataTableCard
                    title="Vendor Performance"
                    subtitle="Contracts held and visits completed or missed, per vendor"
                    columns={VENDOR_CONTRACT_TABLE_COLUMNS}
                    data={vendorContractTableRows}
                    getRowKey={(row) => row.vendorId}
                    className="h-full overflow-auto"
                  />
                ) : (
                  <EmptyStateCard
                    title="Vendor Performance"
                    message="No vendor contract and visit data for the selected sites and date range."
                    className="h-full"
                  />
                )}
              </div>

              <div key="vendor-response-trend" chart_code="fm-vendor-response-trend" className="h-full relative">
                <AddToDashboardButton chartId="fm-vendor-response-trend" moduleKey="maintenance" subTab="Vendor" height="6" width="12" position="0,504" />
                {vendorResponseTrendData.length ? (
                  <ComboBarLineChartCard
                    title="Vendor response time trend"
                    subtitle="Monthly · bars = average response (hrs), line = SLA target (hrs)"
                    data={vendorResponseTrendData}
                    categoryKey="month"
                    bar={{ dataKey: "avgResponse", name: "Avg Response (hrs)" }}
                    line={{ dataKey: "target", name: "SLA Target (hrs)" }}
                    showInfoIcon
                    insightVariant="plain"
                    insight="Months where the bar sits above the line are months vendors missed their response-time target."
                    className="h-full overflow-auto"
                  />
                ) : (
                  <EmptyStateCard
                    title="Vendor response time trend"
                    subtitle="Monthly · average response vs SLA target"
                    message="No vendor response-time data for the selected sites and date range."
                    className="h-full"
                  />
                )}
              </div>

              <div key="vendor-data-hygiene-banner" chart_code="fm-vendor-data-hygiene-banner" className="h-full overflow-auto bg-brand-warning-light border border-brand-warning rounded-lg p-3 flex items-center relative">
                <AddToDashboardButton chartId="fm-vendor-data-hygiene-banner" moduleKey="maintenance" subTab="Vendor" height="2" width="12" position="0,510" />
                <p className="text-brand-body-5 leading-relaxed" style={{ color: "#B8860B" }}>
                  {vendorOverview
                    ? `⚠ Only ${vendorOverview.kyc.tracked_count} of ${vendorOverview.total_vendors} vendors have KYC tracking data at all — the "at-risk" and "expiring" figures above only reflect vendors with tracked KYC, so the true risk may be larger than shown.`
                    : "Loading vendor data quality signal…"}
                </p>
              </div>

              <div key="vendor-workflow-bottlenecks" chart_code="fm-vendor-workflow-bottlenecks" className="h-full relative">
                <AddToDashboardButton chartId="fm-vendor-workflow-bottlenecks" moduleKey="maintenance" subTab="Vendor" height="7" width="12" position="0,512" />
                {vendorBottleneckData.length ? (
                  <BarChartCard
                    title="Vendor workflow bottlenecks"
                    subtitle={vendorBottlenecks?.slowest_stage ? `Slowest stage: ${vendorBottlenecks.slowest_stage} · average hours per stage` : "Average hours per stage"}
                    data={vendorBottleneckData}
                    categoryKey="stage"
                    orientation="horizontal"
                    categoryColors={vendorBottleneckData.map((_, i) => getVedaColor(i))}
                    series={[{ dataKey: "hours", name: "Avg hours" }]}
                    className="h-full overflow-auto"
                  />
                ) : (
                  <EmptyStateCard title="Vendor workflow bottlenecks" message="No stage timing data for the selected sites and date range." className="h-full" />
                )}
              </div>

                </>,
                isMyDashboardModule,
                savedMaintenanceKeys,
                activeSubTab
              )}
            </ResponsiveGridLayout>
          </div>
          </>
        ) : isSafetyView ? (
          <SafetyPanel
            activeSection={activeSubTab}
            siteIds={dashboardSiteIds}
            fromDate={dashboardFromDate}
            toDate={dashboardToDate}
            permits={permitsApiData}
            permitsLoading={permitsLoading || sitesLoading}
            incidents={incidentsApiData}
            incidentsLoading={incidentsLoading || sitesLoading}
          />
        ) : isFinanceView ? (
          <div className={cn((financeLoading || sitesLoading) && "veda-loading")}><FinancePanel
            activeSection={activeSubTab}
            data={financeApiData}
            loading={financeLoading || sitesLoading}
          /></div>
        ) : isCrmView ? (
          <div className={cn((crmLoading || sitesLoading) && "veda-loading")}><CrmPanel activeSection={activeSubTab} data={crmApiData} loading={crmLoading || sitesLoading} /></div>
        ) : isOverviewView ? (
          <OverviewPanel
            activeSection={activeSubTab}
            onNavigate={(moduleKey, subTab) => {
              if (moduleKey === "overview" && subTab) {
                setActiveSubTab(subTab);
                return;
              }
              if (subTab) navigateTo(moduleKey, subTab);
              else handleModuleChange(moduleKey);
            }}
          />
        ) : isTransitioningView ? (
          <TransitioningPanel activeSection={activeSubTab} />
        ) : isUtilityView ? (
          <div className={cn((utilityLoading || sitesLoading) && "veda-loading")}><UtilityPanel activeSection={activeSubTab} data={utilityApiData} errors={utilityErrors} loading={utilityLoading || sitesLoading} /></div>
        ) : isSecurityView ? (
          <div className={cn((securityLoading || sitesLoading) && "veda-loading")}><SecurityPanel activeSection={activeSubTab} data={securityApiData} errors={securityErrors} loading={securityLoading || sitesLoading} /></div>
        ) : isVasView ? (
          <div className={cn((vasLoading || sitesLoading) && "veda-loading")}><VasPanel activeSection={activeSubTab} data={vasApiData} errors={vasErrors} loading={vasLoading || sitesLoading} /></div>
        ) : (
          <div className="bg-white border border-brand-border rounded-lg p-6">
            <h2 className="text-brand-body-3 font-bold text-brand-text uppercase tracking-wide mb-1">
              {current.label} — {activeSubTab}
            </h2>
            <p className="text-brand-body-4 text-brand-text-light mb-5">{current.summary}</p>

            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4 mb-5">
              {current.stats.map((stat) => (
                <div key={stat.label} className="border border-brand-border rounded-lg p-4 bg-brand-bg">
                  <div className={cn("text-brand-h2 font-bold", STAT_TONE_CLASSES[stat.tone])}>
                    {stat.value}
                  </div>
                  <div className="text-brand-body-5 text-brand-text-light mt-1">{stat.label}</div>
                </div>
              ))}
            </div>

            <div className="flex flex-wrap gap-2">
              {current.chips.map((chip) => (
                <span
                  key={chip.label}
                  className={cn(
                    "rounded-full px-3 py-1 text-brand-body-5 font-medium",
                    CHIP_TONE_CLASSES[chip.tone]
                  )}
                >
                  {chip.label}
                </span>
              ))}
            </div>
          </div>
        )}

        {isMyDashboardModule && (
          <div className="space-y-8 mt-8">
            {savedSafetyKeys.size > 0 && (
              <SafetyPanel
                activeSection=""
                siteIds={dashboardSiteIds}
                fromDate={dashboardFromDate}
                toDate={dashboardToDate}
                permits={permitsApiData}
                permitsLoading={permitsLoading || sitesLoading}
                incidents={incidentsApiData}
                incidentsLoading={incidentsLoading || sitesLoading}
                visibleKeys={savedSafetyKeys}
              />
            )}
            {savedFinanceKeys.size > 0 && (
              <div className={cn((financeLoading || sitesLoading) && "veda-loading")}><FinancePanel
                activeSection=""
                data={financeApiData}
                loading={financeLoading || sitesLoading}
                visibleKeys={savedFinanceKeys}
              /></div>
            )}
            {savedCrmKeys.size > 0 && (
              <div className={cn((crmLoading || sitesLoading) && "veda-loading")}><CrmPanel activeSection="" data={crmApiData} loading={crmLoading || sitesLoading} visibleKeys={savedCrmKeys} /></div>
            )}
            {savedOverviewKeys.size > 0 && (
              <OverviewPanel
                activeSection=""
                visibleKeys={savedOverviewKeys}
                onNavigate={(moduleKey, subTab) => {
                  if (subTab) navigateTo(moduleKey, subTab);
                  else handleModuleChange(moduleKey);
                }}
              />
            )}
            {savedTransitioningKeys.size > 0 && (
              <TransitioningPanel activeSection="" visibleKeys={savedTransitioningKeys} />
            )}
            {savedUtilityKeys.size > 0 && <div className={cn((utilityLoading || sitesLoading) && "veda-loading")}><UtilityPanel activeSection="" visibleKeys={savedUtilityKeys} data={utilityApiData} errors={utilityErrors} loading={utilityLoading || sitesLoading} /></div>}
            {savedSecurityKeys.size > 0 && <div className={cn((securityLoading || sitesLoading) && "veda-loading")}><SecurityPanel activeSection="" visibleKeys={savedSecurityKeys} data={securityApiData} errors={securityErrors} loading={securityLoading || sitesLoading} /></div>}
            {savedVasKeys.size > 0 && <div className={cn((vasLoading || sitesLoading) && "veda-loading")}><VasPanel activeSection="" visibleKeys={savedVasKeys} data={vasApiData} errors={vasErrors} loading={vasLoading || sitesLoading} /></div>}
            {savedMaintenanceKeys.size === 0 &&
              savedSafetyKeys.size === 0 &&
              savedFinanceKeys.size === 0 &&
              savedCrmKeys.size === 0 &&
              savedOverviewKeys.size === 0 &&
              savedTransitioningKeys.size === 0 &&
              savedUtilityKeys.size === 0 &&
              savedSecurityKeys.size === 0 &&
              savedVasKeys.size === 0 && (
                <EmptyStateCard
                  title="No cards on My Dashboard yet"
                  message='Click the "+" on any card across Overview, Transitioning, Maintenance, Safety, Finance, CRM, Utility, Security or Value Added Services to add it here.'
                  className="h-40"
                />
              )}
          </div>
        )}
        </div>
        </div>
      </div>
    </div>
  );
}
