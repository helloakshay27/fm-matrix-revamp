// FM Dashboard data-fetching hooks — one file for all 11 module sections
// (Tickets, Assets, Audit, AMC, Checklists, Inventory, Waste, Attendance,
// Survey, Vendor, Safety) instead of one hook per module. Each hook follows the same
// shape: fetch its module's endpoints in parallel via Promise.all, skip
// entirely while `enabled` is false or sites/dates aren't resolved yet.
import { useEffect, useRef, useState } from "react";
import {
  fetchTicketsOverview,
  fetchTicketsTrends,
  fetchTicketsBreakdown,
  fetchTicketsWorkforce,
  fetchTicketsQuality,
  fetchTicketsByTenant,
  fetchTicketsCsat,
  fetchTicketsApproachingEscalation,
  fetchTicketsCategoryComparison,
  type TicketsByTenantRow,
  type TicketsCsatData,
  type TicketsApproachingEscalationData,
  type TicketsCategoryComparisonRow,
  type TicketsOverviewData,
  type TicketsTrendsData,
  type TicketsBreakdownData,
  type TicketsWorkforceData,
  type TicketsQualityData,
  fetchVendorPerformanceTable,
  fetchVendorPerformanceScore,
  fetchVendorOnTimeCompletion,
  fetchVendorHealth,
  fetchVendorContractRenewals,
  fetchVendorResponseTrend,
  fetchVendorWorkflowBottlenecks,
  fetchVendorKycStatus,
  type VendorPerformanceTableRow,
  type VendorPerformanceScoreData,
  type VendorOnTimeCompletionData,
  type VendorHealthData,
  type VendorContractRenewalsData,
  type VendorResponseTrendData,
  type VendorWorkflowBottlenecksData,
  type VendorKycStatusData,
  fetchAssetsOverview,
  fetchAssetsCondition,
  fetchAssetsCategory,
  fetchAssetsMaintenance,
  type AssetsOverviewData,
  type AssetsConditionData,
  type AssetsCategoryData,
  type AssetsMaintenanceData,
  fetchAuditsOverview,
  fetchAuditsAssetCompliance,
  fetchAuditsExecution,
  fetchAuditsFindings,
  type AuditsOverviewData,
  type AuditsAssetComplianceData,
  type AuditsExecutionData,
  type AuditsFindingsData,
  fetchAmcOverview,
  fetchAmcExpiry,
  fetchAmcVendor,
  fetchAmcCoverage,
  type AmcOverviewData,
  type AmcExpiryData,
  type AmcVendorData,
  type AmcCoverageData,
  fetchChecklistsOverview,
  fetchChecklistsCompliance,
  fetchChecklistsTrends,
  fetchChecklistsFindings,
  type ChecklistsOverviewData,
  type ChecklistsComplianceData,
  type ChecklistsTrendsData,
  type ChecklistsFindingsData,
  fetchInventoryOverview,
  fetchInventoryStockHealth,
  fetchInventoryConsumption,
  fetchInventoryOperations,
  type InventoryOverviewData,
  type InventoryStockHealthData,
  type InventoryConsumptionData,
  type InventoryOperationsData,
  fetchWasteOverview,
  fetchWasteBreakdown,
  fetchWasteTrend,
  fetchWasteVendor,
  fetchWasteRecords,
  type WasteOverviewData,
  type WasteBreakdownData,
  type WasteTrendData,
  type WasteVendorData,
  fetchAttendanceOverview,
  fetchAttendanceDepartment,
  fetchAttendanceTrend,
  fetchAttendancePatterns,
  fetchAttendanceStaffingGapVsBreach,
  type AttendanceOverviewData,
  type AttendanceDepartmentData,
  type AttendanceTrendData,
  type AttendancePatternsData,
  type AttendanceStaffingGapVsBreachData,
  fetchSurveyOverview,
  fetchSurveyBreakdown,
  fetchSurveyTrend,
  fetchSurveyWeeklyCsatBreakdown,
  fetchSurveyTiming,
  fetchSurveyTitles,
  type SurveyTitleOption,
  type SurveyCsatPeriod,
  type SurveyCsatBreakdownRow,
  type SurveyOverviewData,
  type SurveyBreakdownData,
  type SurveyTrendPoint,
  type SurveyTimingData,
  fetchVendorOverview,
  fetchVendorPerformance,
  fetchVendorRepeatIssues,
  fetchVendorKycRisk,
  type VendorOverviewData,
  type VendorPerformanceData,
  type VendorRepeatIssuesData,
  type VendorKycRiskData,
  fetchPermitsOverview,
  fetchPermitsBottleneck,
  fetchPermitsDetail,
  type PermitsOverviewData,
  type PermitsBottleneckData,
  type PermitsDetailData,
  fetchIncidentKpis,
  fetchIncidentsTrend,
  fetchIncidentsAnalysis,
  fetchIncidentsHotspots,
  type IncidentKpisData,
  type IncidentsTrendData,
  type IncidentsAnalysisData,
  type IncidentsHotspotsData,
  fetchCrmLeaseOverview,
  fetchCrmEventsOverview,
  fetchCrmBroadcastOverview,
  fetchCrmWalletOverview,
  fetchCrmWalletDistribution,
  fetchCrmWalletTransactions,
  fetchFinancePendingApprovals,
  fetchFinanceDraftPrs,
  fetchFinanceProcurementPipeline,
  fetchFinancePendingValue,
  fetchFinancePrSrSplit,
  fetchFinanceOverdueInvoices,
  fetchFinanceApprovalQueue,
  fetchFinanceTopPendingRecords,
  fetchFinanceKpiTiles,
  fetchFinanceGdnOverview,
  fetchFinanceProcurementExtras,
  fetchFinanceWalletOverview,
  type FinanceTilesResponse,
  type FinanceRecord,
  fetchFinanceAlertsAiInsight,
  fetchFinancialIntelligenceAiInsight,
  fetchBillInformationAiInsight,
  fetchOverdueInvoicesAiInsight,
  fetchApprovalQueueAiInsight,
  fetchPoWoGrnSesAiInsight,
  fetchCustomersAiInsight,
  fetchEventsAiInsight,
  type AiInsightRecord,
  fetchSecurityEndpoint,
  fetchUtilityEndpoint,
  fetchVasEndpoint,
  VAS_ENDPOINTS,
  type VasEndpoint,
  type VasResponse,
  UTILITY_ENDPOINTS,
  type UtilityEndpoint,
  type UtilityResponse,
  SECURITY_ENDPOINTS,
  type SecurityEndpoint,
  type SecurityResponse,
} from "@/services/fmDashboardAPI";

interface UseFmDashboardModuleArgs {
  siteIds: number[];
  fromDate: string;
  toDate: string;
  /** Skip fetching entirely (e.g. while this section isn't on screen, or sites haven't resolved yet). */
  enabled: boolean;
}

/**
 * Keeps a module's data alive across tab switches.
 *
 * Each dashboard section passes `enabled` = "this tab is showing", so leaving a tab and coming back
 * flipped it false → true and every hook re-ran all of its requests. Instead, a module is switched on
 * the first time it's shown and then stays on, and its site / date params are only updated while it
 * is actually visible. Result: switching tabs never refetches; changing the site or date range
 * refetches once, when the user next looks at that tab (and immediately for the tab they're on); a
 * full page reload starts from scratch.
 */
function useKeepAliveArgs(args: UseFmDashboardModuleArgs): UseFmDashboardModuleArgs {
  const activated = useRef(false);
  const snapshot = useRef({ siteIds: args.siteIds, fromDate: args.fromDate, toDate: args.toDate });
  if (args.enabled) {
    activated.current = true;
    snapshot.current = { siteIds: args.siteIds, fromDate: args.fromDate, toDate: args.toDate };
  }
  return { ...snapshot.current, enabled: activated.current };
}

// ============================================================================
// Tickets
// ============================================================================

export interface TicketsDashboardData {
  overview: TicketsOverviewData | null;
  trends: TicketsTrendsData | null;
  breakdown: TicketsBreakdownData | null;
  workforce: TicketsWorkforceData | null;
  quality: TicketsQualityData | null;
  byTenant: TicketsByTenantRow[];
  csat: TicketsCsatData | null;
  approachingEscalation: TicketsApproachingEscalationData | null;
  categoryComparison: TicketsCategoryComparisonRow[];
}

const EMPTY_TICKETS_DATA: TicketsDashboardData = {
  overview: null,
  trends: null,
  breakdown: null,
  workforce: null,
  quality: null,
  byTenant: [],
  csat: null,
  approachingEscalation: null,
  categoryComparison: [],
};

// Secondary endpoints must never take the whole module down if one of them errors.
const optional = <T,>(request: Promise<T>): Promise<T | null> => request.catch(() => null);

export function useTicketsDashboardData(rawArgs: UseFmDashboardModuleArgs) {
  const { siteIds, fromDate, toDate, enabled } = useKeepAliveArgs(rawArgs);
  const [data, setData] = useState<TicketsDashboardData>(EMPTY_TICKETS_DATA);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const siteIdsKey = siteIds.join(",");

  useEffect(() => {
    if (!enabled || siteIds.length === 0 || !fromDate || !toDate) return;
    let cancelled = false;
    setLoading(true);
    setError(null);

    const params = { siteIds, fromDate, toDate };
    Promise.all([
      fetchTicketsOverview(params),
      fetchTicketsTrends(params),
      fetchTicketsBreakdown(params),
      fetchTicketsWorkforce(params),
      fetchTicketsQuality(params),
      optional(fetchTicketsByTenant(params)),
      optional(fetchTicketsCsat(params)),
      optional(fetchTicketsApproachingEscalation(params)),
      optional(fetchTicketsCategoryComparison(params)),
    ])
      .then(([overview, trends, breakdown, workforce, quality, byTenant, csat, approachingEscalation, categoryComparison]) => {
        if (cancelled) return;
        setData({
          overview,
          trends,
          breakdown,
          workforce,
          quality,
          byTenant: byTenant ?? [],
          csat,
          approachingEscalation,
          categoryComparison: categoryComparison ?? [],
        });
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        setError(err instanceof Error ? err.message : "Failed to load tickets dashboard data");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [enabled, siteIdsKey, fromDate, toDate]);

  return { data, loading, error };
}

// ============================================================================
// Assets
// ============================================================================

export interface AssetsDashboardData {
  overview: AssetsOverviewData | null;
  condition: AssetsConditionData | null;
  category: AssetsCategoryData | null;
  maintenance: AssetsMaintenanceData | null;
}

const EMPTY_ASSETS_DATA: AssetsDashboardData = {
  overview: null,
  condition: null,
  category: null,
  maintenance: null,
};

export function useAssetsDashboardData(rawArgs: UseFmDashboardModuleArgs) {
  const { siteIds, fromDate, toDate, enabled } = useKeepAliveArgs(rawArgs);
  const [data, setData] = useState<AssetsDashboardData>(EMPTY_ASSETS_DATA);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const siteIdsKey = siteIds.join(",");

  useEffect(() => {
    if (!enabled || siteIds.length === 0 || !fromDate || !toDate) return;
    let cancelled = false;
    setLoading(true);
    setError(null);

    const params = { siteIds, fromDate, toDate };
    Promise.all([
      fetchAssetsOverview(params),
      fetchAssetsCondition(params),
      fetchAssetsCategory(params),
      fetchAssetsMaintenance(params),
    ])
      .then(([overview, condition, category, maintenance]) => {
        if (cancelled) return;
        setData({ overview, condition, category, maintenance });
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        setError(err instanceof Error ? err.message : "Failed to load assets dashboard data");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [enabled, siteIdsKey, fromDate, toDate]);

  return { data, loading, error };
}

// ============================================================================
// Audit
// ============================================================================

export interface AuditDashboardData {
  overview: AuditsOverviewData | null;
  assetCompliance: AuditsAssetComplianceData | null;
  execution: AuditsExecutionData | null;
  findings: AuditsFindingsData | null;
}

const EMPTY_AUDIT_DATA: AuditDashboardData = {
  overview: null,
  assetCompliance: null,
  execution: null,
  findings: null,
};

export function useAuditDashboardData(rawArgs: UseFmDashboardModuleArgs) {
  const { siteIds, fromDate, toDate, enabled } = useKeepAliveArgs(rawArgs);
  const [data, setData] = useState<AuditDashboardData>(EMPTY_AUDIT_DATA);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const siteIdsKey = siteIds.join(",");

  useEffect(() => {
    if (!enabled || siteIds.length === 0 || !fromDate || !toDate) return;
    let cancelled = false;
    setLoading(true);
    setError(null);

    const params = { siteIds, fromDate, toDate };
    Promise.all([
      fetchAuditsOverview(params),
      fetchAuditsAssetCompliance(params),
      fetchAuditsExecution(params),
      fetchAuditsFindings(params),
    ])
      .then(([overview, assetCompliance, execution, findings]) => {
        if (cancelled) return;
        setData({ overview, assetCompliance, execution, findings });
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        setError(err instanceof Error ? err.message : "Failed to load audit dashboard data");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [enabled, siteIdsKey, fromDate, toDate]);

  return { data, loading, error };
}

// ============================================================================
// AMC
// ============================================================================

export interface AmcDashboardData {
  overview: AmcOverviewData | null;
  expiry: AmcExpiryData | null;
  vendor: AmcVendorData | null;
  coverage: AmcCoverageData | null;
}

const EMPTY_AMC_DATA: AmcDashboardData = {
  overview: null,
  expiry: null,
  vendor: null,
  coverage: null,
};

export function useAmcDashboardData(rawArgs: UseFmDashboardModuleArgs) {
  const { siteIds, fromDate, toDate, enabled } = useKeepAliveArgs(rawArgs);
  const [data, setData] = useState<AmcDashboardData>(EMPTY_AMC_DATA);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const siteIdsKey = siteIds.join(",");

  useEffect(() => {
    if (!enabled || siteIds.length === 0 || !fromDate || !toDate) return;
    let cancelled = false;
    setLoading(true);
    setError(null);

    const params = { siteIds, fromDate, toDate };
    Promise.all([fetchAmcOverview(params), fetchAmcExpiry(params), fetchAmcVendor(params), fetchAmcCoverage(params)])
      .then(([overview, expiry, vendor, coverage]) => {
        if (cancelled) return;
        setData({ overview, expiry, vendor, coverage });
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        setError(err instanceof Error ? err.message : "Failed to load AMC dashboard data");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [enabled, siteIdsKey, fromDate, toDate]);

  return { data, loading, error };
}

// ============================================================================
// Checklists
// ============================================================================

export interface ChecklistsDashboardData {
  overview: ChecklistsOverviewData | null;
  compliance: ChecklistsComplianceData | null;
  trends: ChecklistsTrendsData | null;
  findings: ChecklistsFindingsData | null;
}

const EMPTY_CHECKLISTS_DATA: ChecklistsDashboardData = {
  overview: null,
  compliance: null,
  trends: null,
  findings: null,
};

export function useChecklistsDashboardData(rawArgs: UseFmDashboardModuleArgs) {
  const { siteIds, fromDate, toDate, enabled } = useKeepAliveArgs(rawArgs);
  const [data, setData] = useState<ChecklistsDashboardData>(EMPTY_CHECKLISTS_DATA);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const siteIdsKey = siteIds.join(",");

  useEffect(() => {
    if (!enabled || siteIds.length === 0 || !fromDate || !toDate) return;
    let cancelled = false;
    setLoading(true);
    setError(null);

    const params = { siteIds, fromDate, toDate };
    Promise.all([
      fetchChecklistsOverview(params),
      fetchChecklistsCompliance(params),
      fetchChecklistsTrends(params),
      fetchChecklistsFindings(params),
    ])
      .then(([overview, compliance, trends, findings]) => {
        if (cancelled) return;
        setData({ overview, compliance, trends, findings });
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        setError(err instanceof Error ? err.message : "Failed to load checklists dashboard data");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [enabled, siteIdsKey, fromDate, toDate]);

  return { data, loading, error };
}

// ============================================================================
// Inventory
// ============================================================================

export interface InventoryDashboardData {
  overview: InventoryOverviewData | null;
  stockHealth: InventoryStockHealthData | null;
  consumption: InventoryConsumptionData | null;
  operations: InventoryOperationsData | null;
}

const EMPTY_INVENTORY_DATA: InventoryDashboardData = {
  overview: null,
  stockHealth: null,
  consumption: null,
  operations: null,
};

export function useInventoryDashboardData(rawArgs: UseFmDashboardModuleArgs) {
  const { siteIds, fromDate, toDate, enabled } = useKeepAliveArgs(rawArgs);
  const [data, setData] = useState<InventoryDashboardData>(EMPTY_INVENTORY_DATA);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const siteIdsKey = siteIds.join(",");

  useEffect(() => {
    if (!enabled || siteIds.length === 0 || !fromDate || !toDate) return;
    let cancelled = false;
    setLoading(true);
    setError(null);

    const params = { siteIds, fromDate, toDate };
    // allSettled: one failing endpoint must not blank the overview cards (they only need the overview call).
    Promise.allSettled([
      fetchInventoryOverview(params),
      fetchInventoryStockHealth(params),
      fetchInventoryConsumption(params),
      fetchInventoryOperations(params),
    ])
      .then(([overviewResult, stockHealthResult, consumptionResult, operationsResult]) => {
        if (cancelled) return;
        setData({
          overview: overviewResult.status === "fulfilled" ? overviewResult.value : null,
          stockHealth: stockHealthResult.status === "fulfilled" ? stockHealthResult.value : null,
          consumption: consumptionResult.status === "fulfilled" ? consumptionResult.value : null,
          operations: operationsResult.status === "fulfilled" ? operationsResult.value : null,
        });

        const getFailure = (name: string, result: PromiseSettledResult<unknown>) => {
          if (result.status === "fulfilled") return null;
          const reason = result.reason instanceof Error ? result.reason.message : String(result.reason);
          return `${name}: ${reason}`;
        };
        const failures = [
          getFailure("overview", overviewResult),
          getFailure("stock health", stockHealthResult),
          getFailure("consumption", consumptionResult),
          getFailure("operations", operationsResult),
        ].filter((failure): failure is string => failure !== null);
        setError(failures.length ? `Some inventory data failed to load: ${failures.join("; ")}` : null);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [enabled, siteIdsKey, fromDate, toDate]);

  return { data, loading, error };
}

// ============================================================================
// Waste
// ============================================================================

export interface WasteDashboardData {
  overview: WasteOverviewData | null;
  breakdown: WasteBreakdownData | null;
  trend: WasteTrendData | null;
  vendor: WasteVendorData | null;
  records: unknown;
}

const EMPTY_WASTE_DATA: WasteDashboardData = {
  overview: null,
  breakdown: null,
  trend: null,
  vendor: null,
  records: null,
};

export function useWasteDashboardData(rawArgs: UseFmDashboardModuleArgs) {
  const { siteIds, fromDate, toDate, enabled } = useKeepAliveArgs(rawArgs);
  const [data, setData] = useState<WasteDashboardData>(EMPTY_WASTE_DATA);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const siteIdsKey = siteIds.join(",");

  useEffect(() => {
    if (!enabled || siteIds.length === 0 || !fromDate || !toDate) return;
    let cancelled = false;
    setLoading(true);
    setError(null);

    const params = { siteIds, fromDate, toDate };
    Promise.all([
      fetchWasteOverview(params),
      fetchWasteBreakdown(params),
      fetchWasteTrend(params),
      fetchWasteVendor(params),
      fetchWasteRecords(params),
    ])
      .then(([overview, breakdown, trend, vendor, records]) => {
        if (cancelled) return;
        setData({ overview, breakdown, trend, vendor, records });
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        setError(err instanceof Error ? err.message : "Failed to load waste dashboard data");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [enabled, siteIdsKey, fromDate, toDate]);

  return { data, loading, error };
}

// ============================================================================
// Attendance
// ============================================================================

export interface AttendanceDashboardData {
  overview: AttendanceOverviewData | null;
  department: AttendanceDepartmentData | null;
  trend: AttendanceTrendData | null;
  patterns: AttendancePatternsData | null;
  staffingGapVsBreach: AttendanceStaffingGapVsBreachData | null;
}

const EMPTY_ATTENDANCE_DATA: AttendanceDashboardData = {
  overview: null,
  department: null,
  trend: null,
  patterns: null,
  staffingGapVsBreach: null,
};

export function useAttendanceDashboardData(rawArgs: UseFmDashboardModuleArgs) {
  const { siteIds, fromDate, toDate, enabled } = useKeepAliveArgs(rawArgs);
  const [data, setData] = useState<AttendanceDashboardData>(EMPTY_ATTENDANCE_DATA);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const siteIdsKey = siteIds.join(",");

  useEffect(() => {
    if (!enabled || siteIds.length === 0 || !fromDate || !toDate) return;
    let cancelled = false;
    setLoading(true);
    setError(null);

    const params = { siteIds, fromDate, toDate };
    Promise.allSettled([
      fetchAttendanceOverview(params),
      fetchAttendanceDepartment(params),
      fetchAttendanceTrend(params),
      fetchAttendancePatterns(params),
      fetchAttendanceStaffingGapVsBreach(params),
    ])
      .then(([overviewResult, departmentResult, trendResult, patternsResult, staffingGapResult]) => {
        if (cancelled) return;
        setData({
          overview: overviewResult.status === "fulfilled" ? overviewResult.value : null,
          department: departmentResult.status === "fulfilled" ? departmentResult.value : null,
          trend: trendResult.status === "fulfilled" ? trendResult.value : null,
          patterns: patternsResult.status === "fulfilled" ? patternsResult.value : null,
          staffingGapVsBreach: staffingGapResult.status === "fulfilled" ? staffingGapResult.value : null,
        });

        const getFailure = (name: string, result: PromiseSettledResult<unknown>) => {
          if (result.status === "fulfilled") return null;
          const reason = result.reason instanceof Error ? result.reason.message : String(result.reason);
          return `${name}: ${reason}`;
        };
        const failures = [
          getFailure("overview", overviewResult),
          getFailure("department", departmentResult),
          getFailure("trend", trendResult),
          getFailure("patterns", patternsResult),
          getFailure("staffing gap vs breach", staffingGapResult),
        ].filter((failure): failure is string => failure !== null);
        setError(failures.length ? `Some attendance data failed to load: ${failures.join("; ")}` : null);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [enabled, siteIdsKey, fromDate, toDate]);

  return { data, loading, error };
}

// ============================================================================
// Survey
// ============================================================================

export interface SurveyDashboardData {
  overview: SurveyOverviewData | null;
  breakdown: SurveyBreakdownData | null;
}

const EMPTY_SURVEY_DATA: SurveyDashboardData = {
  overview: null,
  breakdown: null,
};

export function useSurveyDashboardData(rawArgs: UseFmDashboardModuleArgs & { surveyId?: number | string | null; csatPeriod?: SurveyCsatPeriod; trendPeriod?: SurveyCsatPeriod; timingPeriod?: SurveyCsatPeriod }) {
  const { siteIds, fromDate, toDate, enabled } = useKeepAliveArgs(rawArgs);
  const surveyId = rawArgs.surveyId ?? null;
  const csatPeriod = rawArgs.csatPeriod ?? "weekly";
  const trendPeriod = rawArgs.trendPeriod ?? "weekly";
  const timingPeriod = rawArgs.timingPeriod ?? "weekly";
  const [timing, setTiming] = useState<SurveyTimingData | null>(null);
  const [timingLoading, setTimingLoading] = useState(false);
  const [trend, setTrend] = useState<SurveyTrendPoint[]>([]);
  const [trendLoading, setTrendLoading] = useState(false);
  const [csatBreakdown, setCsatBreakdown] = useState<SurveyCsatBreakdownRow[]>([]);
  const [csatLoading, setCsatLoading] = useState(false);
  const [data, setData] = useState<SurveyDashboardData>(EMPTY_SURVEY_DATA);
  const [surveyTitles, setSurveyTitles] = useState<SurveyTitleOption[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const siteIdsKey = siteIds.join(",");

  // Dropdown options depend only on the sites, not on the date range or selected survey.
  useEffect(() => {
    if (!enabled || siteIds.length === 0) return;
    let cancelled = false;
    fetchSurveyTitles({ siteIds })
      .then((titles) => {
        if (!cancelled) setSurveyTitles(titles);
      })
      .catch(() => {
        if (!cancelled) setSurveyTitles([]);
      });
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [enabled, siteIdsKey]);

  useEffect(() => {
    if (!enabled || siteIds.length === 0 || !fromDate || !toDate) return;
    let cancelled = false;
    setLoading(true);
    setError(null);

    const params = { siteIds, fromDate, toDate };
    Promise.all([
      fetchSurveyOverview(params, surveyId),
      fetchSurveyBreakdown(params, surveyId),
    ])
      .then(([overview, breakdown]) => {
        if (cancelled) return;
        setData({ overview, breakdown });
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        setError(err instanceof Error ? err.message : "Failed to load survey dashboard data");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [enabled, siteIdsKey, fromDate, toDate, surveyId]);

  // The CSAT breakdown table has its own Weekly / Monthly / Yearly tab, so switching it refetches only this one call.
  useEffect(() => {
    if (!enabled || siteIds.length === 0 || !fromDate || !toDate) return;
    let cancelled = false;
    setCsatLoading(true);
    fetchSurveyWeeklyCsatBreakdown({ siteIds, fromDate, toDate }, surveyId, csatPeriod)
      .then((rows) => {
        if (!cancelled) setCsatBreakdown(rows);
      })
      .catch(() => {
        if (!cancelled) setCsatBreakdown([]);
      })
      .finally(() => {
        if (!cancelled) setCsatLoading(false);
      });
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [enabled, siteIdsKey, fromDate, toDate, surveyId, csatPeriod]);

  // The CSAT trend chart has its own Weekly / Monthly / Yearly tab, so switching it refetches only this one call.
  useEffect(() => {
    if (!enabled || siteIds.length === 0 || !fromDate || !toDate) return;
    let cancelled = false;
    setTrendLoading(true);
    fetchSurveyTrend({ siteIds, fromDate, toDate }, surveyId, trendPeriod)
      .then((rows) => {
        if (!cancelled) setTrend(rows);
      })
      .catch(() => {
        if (!cancelled) setTrend([]);
      })
      .finally(() => {
        if (!cancelled) setTrendLoading(false);
      });
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [enabled, siteIdsKey, fromDate, toDate, surveyId, trendPeriod]);

  // The response-timing chart has its own Weekly / Monthly / Yearly tab, so switching it refetches only this one call.
  useEffect(() => {
    if (!enabled || siteIds.length === 0 || !fromDate || !toDate) return;
    let cancelled = false;
    setTimingLoading(true);
    fetchSurveyTiming({ siteIds, fromDate, toDate }, surveyId, timingPeriod)
      .then((result) => {
        if (!cancelled) setTiming(result);
      })
      .catch(() => {
        if (!cancelled) setTiming(null);
      })
      .finally(() => {
        if (!cancelled) setTimingLoading(false);
      });
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [enabled, siteIdsKey, fromDate, toDate, surveyId, timingPeriod]);

  return { data, surveyTitles, csatBreakdown, csatLoading, trend, trendLoading, timing, timingLoading, loading, error };
}

// ============================================================================
// Vendor
// ============================================================================

export interface VendorDashboardData {
  overview: VendorOverviewData | null;
  performance: VendorPerformanceData | null;
  repeatIssues: VendorRepeatIssuesData | null;
  kycRisk: VendorKycRiskData | null;
  performanceTable: VendorPerformanceTableRow[];
  performanceScore: VendorPerformanceScoreData | null;
  onTimeCompletion: VendorOnTimeCompletionData | null;
  health: VendorHealthData | null;
  contractRenewals: VendorContractRenewalsData | null;
  responseTrend: VendorResponseTrendData | null;
  workflowBottlenecks: VendorWorkflowBottlenecksData | null;
  kycStatus: VendorKycStatusData | null;
}

const EMPTY_VENDOR_DATA: VendorDashboardData = {
  overview: null,
  performance: null,
  repeatIssues: null,
  kycRisk: null,
  performanceTable: [],
  performanceScore: null,
  onTimeCompletion: null,
  health: null,
  contractRenewals: null,
  responseTrend: null,
  workflowBottlenecks: null,
  kycStatus: null,
};

export function useVendorDashboardData(rawArgs: UseFmDashboardModuleArgs) {
  const { siteIds, fromDate, toDate, enabled } = useKeepAliveArgs(rawArgs);
  const [data, setData] = useState<VendorDashboardData>(EMPTY_VENDOR_DATA);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const siteIdsKey = siteIds.join(",");

  useEffect(() => {
    if (!enabled || siteIds.length === 0 || !fromDate || !toDate) return;
    let cancelled = false;
    setLoading(true);
    setError(null);

    const params = { siteIds, fromDate, toDate };
    Promise.all([
      fetchVendorOverview(params),
      fetchVendorPerformance(params),
      fetchVendorRepeatIssues(params),
      fetchVendorKycRisk(params),
      optional(fetchVendorPerformanceTable(params)),
      optional(fetchVendorPerformanceScore(params)),
      optional(fetchVendorOnTimeCompletion(params)),
      optional(fetchVendorHealth(params)),
      optional(fetchVendorContractRenewals(params)),
      optional(fetchVendorResponseTrend(params)),
      optional(fetchVendorWorkflowBottlenecks(params)),
      optional(fetchVendorKycStatus(params)),
    ])
      .then(
        ([
          overview,
          performance,
          repeatIssues,
          kycRisk,
          performanceTable,
          performanceScore,
          onTimeCompletion,
          health,
          contractRenewals,
          responseTrend,
          workflowBottlenecks,
          kycStatus,
        ]) => {
        if (cancelled) return;
        setData({
          overview,
          performance,
          repeatIssues,
          kycRisk,
          performanceTable: performanceTable ?? [],
          performanceScore,
          onTimeCompletion,
          health,
          contractRenewals,
          responseTrend,
          workflowBottlenecks,
          kycStatus,
        });
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        setError(err instanceof Error ? err.message : "Failed to load vendor dashboard data");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [enabled, siteIdsKey, fromDate, toDate]);

  return { data, loading, error };
}

// ============================================================================
// Permits (Safety module)
// ============================================================================

export interface PermitsDashboardData {
  overview: PermitsOverviewData | null;
  bottleneck: PermitsBottleneckData | null;
  detail: PermitsDetailData | null;
}

const EMPTY_PERMITS_DATA: PermitsDashboardData = {
  overview: null,
  bottleneck: null,
  detail: null,
};

export function usePermitsDashboardData(rawArgs: UseFmDashboardModuleArgs) {
  const { siteIds, fromDate, toDate, enabled } = useKeepAliveArgs(rawArgs);
  const [data, setData] = useState<PermitsDashboardData>(EMPTY_PERMITS_DATA);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const siteIdsKey = siteIds.join(",");

  useEffect(() => {
    if (!enabled || siteIds.length === 0 || !fromDate || !toDate) return;
    let cancelled = false;
    setLoading(true);
    setError(null);
    setData(EMPTY_PERMITS_DATA);

    const params = { siteIds, fromDate, toDate };
    Promise.all([fetchPermitsOverview(params), fetchPermitsBottleneck(params), fetchPermitsDetail(params)])
      .then(([overview, bottleneck, detail]) => {
        if (cancelled) return;
        setData({ overview, bottleneck, detail });
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        setData(EMPTY_PERMITS_DATA);
        setError(err instanceof Error ? err.message : "Failed to load permits dashboard data");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [enabled, siteIdsKey, fromDate, toDate]);

  return { data, loading, error };
}

// ============================================================================
// Incidents (Safety module)
// ============================================================================

export interface IncidentsDashboardData {
  kpis: IncidentKpisData | null;
  trend: IncidentsTrendData | null;
  analysis: IncidentsAnalysisData | null;
  hotspots: IncidentsHotspotsData | null;
}

const EMPTY_INCIDENTS_DATA: IncidentsDashboardData = {
  kpis: null,
  trend: null,
  analysis: null,
  hotspots: null,
};

export function useIncidentsDashboardData(rawArgs: UseFmDashboardModuleArgs) {
  const { siteIds, fromDate, toDate, enabled } = useKeepAliveArgs(rawArgs);
  const [data, setData] = useState<IncidentsDashboardData>(EMPTY_INCIDENTS_DATA);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const siteIdsKey = siteIds.join(",");

  useEffect(() => {
    if (!enabled || siteIds.length === 0 || !fromDate || !toDate) return;
    let cancelled = false;
    setLoading(true);
    setError(null);
    setData(EMPTY_INCIDENTS_DATA);

    const params = { siteIds, fromDate, toDate };
    Promise.all([
      fetchIncidentKpis(siteIds),
      fetchIncidentsTrend(params),
      fetchIncidentsAnalysis(params),
      fetchIncidentsHotspots(params),
    ])
      .then(([kpis, trend, analysis, hotspots]) => {
        if (cancelled) return;
        setData({ kpis, trend, analysis, hotspots });
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        setData(EMPTY_INCIDENTS_DATA);
        setError(err instanceof Error ? err.message : "Failed to load incidents dashboard data");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [enabled, siteIdsKey, fromDate, toDate]);

  return { data, loading, error };
}

// ============================================================================
// CRM
// ============================================================================

export interface CrmDashboardData {
  leaseOverview: FinanceRecord | FinanceRecord[] | null;
  eventsOverview: FinanceRecord | FinanceRecord[] | null;
  broadcastOverview: FinanceRecord | FinanceRecord[] | null;
  walletOverview: FinanceRecord | FinanceRecord[] | null;
  walletDistribution: FinanceRecord | FinanceRecord[] | null;
  walletTransactions: FinanceRecord | FinanceRecord[] | null;
  // AI-insight endpoints — see extractAiInsights() in fmDashboardAPI.ts for how these are read.
  customersInsight: AiInsightRecord | null;
  eventsInsight: AiInsightRecord | null;
}

const EMPTY_CRM_DATA: CrmDashboardData = {
  leaseOverview: null,
  eventsOverview: null,
  broadcastOverview: null,
  walletOverview: null,
  walletDistribution: null,
  walletTransactions: null,
  customersInsight: null,
  eventsInsight: null,
};

export function useCrmDashboardData(rawArgs: UseFmDashboardModuleArgs) {
  const { siteIds, fromDate, toDate, enabled } = useKeepAliveArgs(rawArgs);
  const [data, setData] = useState<CrmDashboardData>(EMPTY_CRM_DATA);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const siteIdsKey = siteIds.join(",");

  useEffect(() => {
    console.log("[useCrmDashboardData] enabled:", enabled, "siteIds:", siteIds, "fromDate:", fromDate, "toDate:", toDate);
    if (!enabled || siteIds.length === 0) {
      console.log("[useCrmDashboardData] Skipping: enabled=", enabled, "siteIds.length=", siteIds.length);
      return;
    }
    let cancelled = false;
    setLoading(true);
    setError(null);

    console.log("[useCrmDashboardData] Starting fetch with params:", { siteIds, fromDate, toDate });
    const params = { siteIds, fromDate, toDate };
    Promise.all([
      fetchCrmLeaseOverview(params),
      fetchCrmEventsOverview(params),
      fetchCrmBroadcastOverview(params),
      fetchCrmWalletOverview(params),
      fetchCrmWalletDistribution(params),
      fetchCrmWalletTransactions(params),
      fetchCustomersAiInsight(params),
      fetchEventsAiInsight(params),
    ])
      .then(
        ([
          leaseOverview,
          eventsOverview,
          broadcastOverview,
          walletOverview,
          walletDistribution,
          walletTransactions,
          customersInsight,
          eventsInsight,
        ]) => {
          if (cancelled) return;
          console.log("[useCrmDashboardData] Data loaded successfully:", {
            leaseOverview,
            eventsOverview,
            broadcastOverview,
            walletOverview,
            walletDistribution,
            walletTransactions,
            customersInsight,
            eventsInsight,
          });
          setData({
            leaseOverview,
            eventsOverview,
            broadcastOverview,
            walletOverview,
            walletDistribution,
            walletTransactions,
            customersInsight,
            eventsInsight,
          });
        }
      )
      .catch((err: unknown) => {
        if (cancelled) return;
        const errorMsg = err instanceof Error ? err.message : "Failed to load CRM dashboard data";
        console.error("[useCrmDashboardData] Error:", errorMsg, err);
        setError(errorMsg);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [enabled, siteIdsKey, fromDate, toDate]);

  return { data, loading, error };
}

// ============================================================================
// Finance
// ============================================================================
// See the file-header comment above fetchFinanceValue in fmDashboardAPI.ts —
// these 8 endpoints are each an independent resource (no shared `_overview`),
// and site_id is the only confirmed param (from_date/to_date are sent anyway
// for consistency with every other module, in case the backend accepts them).

export interface FinanceDashboardData {
  pendingApprovals: FinanceRecord | FinanceRecord[] | null;
  draftPrs: FinanceRecord | FinanceRecord[] | null;
  procurementPipeline: FinanceRecord | FinanceRecord[] | null;
  pendingValue: FinanceRecord | FinanceRecord[] | null;
  prSrSplit: FinanceRecord | FinanceRecord[] | null;
  overdueInvoices: FinanceRecord | FinanceRecord[] | null;
  approvalQueue: FinanceRecord | FinanceRecord[] | null;
  topPendingRecords: FinanceRecord | FinanceRecord[] | null;
  // Tile endpoints — see FM_Finance_API_Documentation.md §5.1
  kpiTiles: FinanceTilesResponse | null;
  gdnOverview: FinanceTilesResponse | null;
  procurementExtras: FinanceTilesResponse | null;
  walletOverview: FinanceTilesResponse | null;
  // AI-insight endpoints — see extractAiInsights() in fmDashboardAPI.ts for how these are read.
  financeAlertsInsight: AiInsightRecord | null;
  financialIntelligenceInsight: AiInsightRecord | null;
  billInformationInsight: AiInsightRecord | null;
  overdueInvoicesInsight: AiInsightRecord | null;
  approvalQueueInsight: AiInsightRecord | null;
  poWoGrnSesInsight: AiInsightRecord | null;
}

const EMPTY_FINANCE_DATA: FinanceDashboardData = {
  pendingApprovals: null,
  draftPrs: null,
  procurementPipeline: null,
  pendingValue: null,
  prSrSplit: null,
  overdueInvoices: null,
  approvalQueue: null,
  topPendingRecords: null,
  kpiTiles: null,
  gdnOverview: null,
  procurementExtras: null,
  walletOverview: null,
  financeAlertsInsight: null,
  financialIntelligenceInsight: null,
  billInformationInsight: null,
  overdueInvoicesInsight: null,
  approvalQueueInsight: null,
  poWoGrnSesInsight: null,
};

const settledValue = <T,>(r: PromiseSettledResult<T>): T | null => (r.status === "fulfilled" ? r.value : null);

export function useFinanceDashboardData(rawArgs: UseFmDashboardModuleArgs) {
  const { siteIds, fromDate, toDate, enabled } = useKeepAliveArgs(rawArgs);
  const [data, setData] = useState<FinanceDashboardData>(EMPTY_FINANCE_DATA);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const siteIdsKey = siteIds.join(",");

  // Card data: reacts to sites + the date picker. Each endpoint is independent — one failing (e.g. a
  // 404 on a backend without the newer Finance release) must not blank every other card, so the
  // error toast only fires when *every* request failed.
  useEffect(() => {
    if (!enabled || siteIds.length === 0) return;
    let cancelled = false;
    setLoading(true);
    setError(null);

    const params = { siteIds, fromDate, toDate };
    Promise.allSettled([
      fetchFinancePendingApprovals(params),
      fetchFinanceDraftPrs(params),
      fetchFinanceProcurementPipeline(params),
      fetchFinancePendingValue(params),
      fetchFinancePrSrSplit(params),
      fetchFinanceOverdueInvoices(params),
      fetchFinanceApprovalQueue(params),
      fetchFinanceTopPendingRecords(params),
      fetchFinanceKpiTiles(params),
      fetchFinanceGdnOverview(params),
      fetchFinanceProcurementExtras(params),
      fetchFinanceWalletOverview(params),
    ]).then((results) => {
      if (cancelled) return;
      const [
        pendingApprovals,
        draftPrs,
        procurementPipeline,
        pendingValue,
        prSrSplit,
        overdueInvoices,
        approvalQueue,
        topPendingRecords,
        kpiTiles,
        gdnOverview,
        procurementExtras,
        walletOverview,
      ] = results;
      setData((prev) => ({
        ...prev,
        pendingApprovals: settledValue(pendingApprovals),
        draftPrs: settledValue(draftPrs),
        procurementPipeline: settledValue(procurementPipeline),
        pendingValue: settledValue(pendingValue),
        prSrSplit: settledValue(prSrSplit),
        overdueInvoices: settledValue(overdueInvoices),
        approvalQueue: settledValue(approvalQueue),
        topPendingRecords: settledValue(topPendingRecords),
        kpiTiles: settledValue(kpiTiles),
        gdnOverview: settledValue(gdnOverview),
        procurementExtras: settledValue(procurementExtras),
        walletOverview: settledValue(walletOverview),
      }));
      const failures = results.filter((r): r is PromiseRejectedResult => r.status === "rejected");
      if (failures.length === results.length) {
        const reason = failures[0].reason;
        setError(reason instanceof Error ? reason.message : "Failed to load finance dashboard data");
      } else if (failures.length > 0) {
        console.warn(
          `[Finance] ${failures.length}/${results.length} endpoints failed:`,
          failures.map((f) => (f.reason instanceof Error ? f.reason.message : String(f.reason)))
        );
      }
      setLoading(false);
    });

    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [enabled, siteIdsKey, fromDate, toDate]);

  // AI insights: each call takes a few seconds and costs money, and none of them react to the date
  // picker (dates only go into the prompt) — so they load once per site selection, in the
  // background, and never block or fail the cards (FM_Finance_API_Documentation.md §7.3).
  useEffect(() => {
    if (!enabled || siteIds.length === 0) return;
    let cancelled = false;
    const params = { siteIds, fromDate, toDate };
    Promise.allSettled([
      fetchFinanceAlertsAiInsight(params),
      fetchFinancialIntelligenceAiInsight(params),
      fetchBillInformationAiInsight(params),
      fetchOverdueInvoicesAiInsight(params),
      fetchApprovalQueueAiInsight(params),
      fetchPoWoGrnSesAiInsight(params),
    ]).then(
      ([financeAlertsInsight, financialIntelligenceInsight, billInformationInsight, overdueInvoicesInsight, approvalQueueInsight, poWoGrnSesInsight]) => {
        if (cancelled) return;
        setData((prev) => ({
          ...prev,
          financeAlertsInsight: settledValue(financeAlertsInsight),
          financialIntelligenceInsight: settledValue(financialIntelligenceInsight),
          billInformationInsight: settledValue(billInformationInsight),
          overdueInvoicesInsight: settledValue(overdueInvoicesInsight),
          approvalQueueInsight: settledValue(approvalQueueInsight),
          poWoGrnSesInsight: settledValue(poWoGrnSesInsight),
        }));
      }
    );
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [enabled, siteIdsKey]);

  return { data, loading, error };
}

// ----------------------------------------------------------------------------
// Security — one request per endpoint in fm_security_dash.md, all independent
// ----------------------------------------------------------------------------

export type SecurityDashboardData = Partial<Record<SecurityEndpoint, SecurityResponse | null>>;
/** Per-endpoint failure message, so a card can say *which* call failed instead of just looking empty. */
export type SecurityDashboardErrors = Partial<Record<SecurityEndpoint, string>>;

export function useSecurityDashboardData(rawArgs: UseFmDashboardModuleArgs) {
  const { siteIds, fromDate, toDate, enabled } = useKeepAliveArgs(rawArgs);
  const [data, setData] = useState<SecurityDashboardData>({});
  const [errors, setErrors] = useState<SecurityDashboardErrors>({});
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const siteIdsKey = siteIds.join(",");

  useEffect(() => {
    if (!enabled || siteIds.length === 0) return;
    let cancelled = false;
    setLoading(true);
    setError(null);

    const params = { siteIds, fromDate, toDate };
    Promise.allSettled(SECURITY_ENDPOINTS.map((ep) => fetchSecurityEndpoint(ep, params))).then((results) => {
      if (cancelled) return;
      const nextData: SecurityDashboardData = {};
      const nextErrors: SecurityDashboardErrors = {};
      results.forEach((r, i) => {
        const ep = SECURITY_ENDPOINTS[i];
        if (r.status === "fulfilled") nextData[ep] = r.value;
        else nextErrors[ep] = r.reason instanceof Error ? r.reason.message : String(r.reason);
      });
      setData(nextData);
      setErrors(nextErrors);
      // Toast only when everything failed; partial failures are shown on the affected cards.
      if (Object.keys(nextErrors).length === results.length) {
        setError(Object.values(nextErrors)[0] ?? "Failed to load security dashboard data");
      }
      setLoading(false);
    });

    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [enabled, siteIdsKey, fromDate, toDate]);

  return { data, errors, loading, error };
}

// ----------------------------------------------------------------------------
// Utility — one request per endpoint in utility_api_documentation.md, all independent
// ----------------------------------------------------------------------------

export type UtilityDashboardData = Partial<Record<UtilityEndpoint, UtilityResponse | null>>;
export type UtilityDashboardErrors = Partial<Record<UtilityEndpoint, string>>;

export function useUtilityDashboardData(rawArgs: UseFmDashboardModuleArgs) {
  const { siteIds, fromDate, toDate, enabled } = useKeepAliveArgs(rawArgs);
  const [data, setData] = useState<UtilityDashboardData>({});
  const [errors, setErrors] = useState<UtilityDashboardErrors>({});
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const siteIdsKey = siteIds.join(",");

  useEffect(() => {
    if (!enabled || siteIds.length === 0) return;
    let cancelled = false;
    setLoading(true);
    setError(null);

    const params = { siteIds, fromDate, toDate };
    Promise.allSettled(UTILITY_ENDPOINTS.map((ep) => fetchUtilityEndpoint(ep, params))).then((results) => {
      if (cancelled) return;
      const nextData: UtilityDashboardData = {};
      const nextErrors: UtilityDashboardErrors = {};
      results.forEach((r, i) => {
        const ep = UTILITY_ENDPOINTS[i];
        if (r.status === "fulfilled") nextData[ep] = r.value;
        else nextErrors[ep] = r.reason instanceof Error ? r.reason.message : String(r.reason);
      });
      setData(nextData);
      setErrors(nextErrors);
      if (Object.keys(nextErrors).length === results.length) {
        setError(Object.values(nextErrors)[0] ?? "Failed to load utility dashboard data");
      }
      setLoading(false);
    });

    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [enabled, siteIdsKey, fromDate, toDate]);

  return { data, errors, loading, error };
}

export type VasDashboardData = Partial<Record<VasEndpoint, VasResponse | null>>;
export type VasDashboardErrors = Partial<Record<VasEndpoint, string>>;

export function useVasDashboardData(rawArgs: UseFmDashboardModuleArgs) {
  const { siteIds, fromDate, toDate, enabled } = useKeepAliveArgs(rawArgs);
  const [data, setData] = useState<VasDashboardData>({});
  const [errors, setErrors] = useState<VasDashboardErrors>({});
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const siteIdsKey = siteIds.join(",");

  useEffect(() => {
    if (!enabled || siteIds.length === 0) return;
    let cancelled = false;
    setLoading(true);
    setError(null);

    const params = { siteIds, fromDate, toDate };
    Promise.allSettled(VAS_ENDPOINTS.map((ep) => fetchVasEndpoint(ep, params))).then((results) => {
      if (cancelled) return;
      const nextData: VasDashboardData = {};
      const nextErrors: VasDashboardErrors = {};
      results.forEach((r, i) => {
        const ep = VAS_ENDPOINTS[i];
        if (r.status === "fulfilled") nextData[ep] = r.value;
        else nextErrors[ep] = r.reason instanceof Error ? r.reason.message : String(r.reason);
      });
      setData(nextData);
      setErrors(nextErrors);
      if (Object.keys(nextErrors).length === results.length) {
        setError(Object.values(nextErrors)[0] ?? "Failed to load VAS dashboard data");
      }
      setLoading(false);
    });

    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [enabled, siteIdsKey, fromDate, toDate]);

  return { data, errors, loading, error };
}
