/**
 * Unified React Query Hooks for Runwal Dashboard
 *
 * Implements cached data fetching with automatic cache retention
 */

import { keepPreviousData, useQuery } from '@tanstack/react-query';
import {
  fetchTrafficSession,
  fetchUsageAndDistribution,
  fetchAdoptionEngagement,
  fetchAdoptionTrend,
  fetchGrowth,
  fetchRetention,
  fetchRoles,
  fetchModules,
  fetchWorkflowUsage,
  fetchRecentActiveUsers,
  fetchAllowedSites,
  fetchUserSocieties,
  fetchUserJourneys,
  fetchUserJourneySessions,
  fetchUserJourneySteps,
  fetchUserAccountSiteId,
  fetchLeaseOverview,
  fetchEventsOverview,
  fetchBroadcastOverview,
  fetchWalletOverview,
  fetchWalletDistribution,
  fetchWalletTransactions,
  fetchPendingApprovals,
  fetchDraftPrs,
  fetchProcurementPipeline,
  fetchPendingRequisitionValue,
  fetchPrSrSplit,
  fetchOverdueInvoices,
  fetchApprovalQueue,
  fetchTopPendingRecords,
  fetchAccountsBySociety,
} from '../api/api';
import {
  DashboardFilters,
  TrafficSessionResponse,
  UsageDistributionResponse,
  AdoptionEngagementResponse,
  AdoptionTrendResponse,
  GrowthResponse,
  RetentionResponse,
  RolesResponse,
  ModulesResponse,
  WorkflowUsageResponse,
  RecentActiveUsersResponse,
  SiteLookupItem,
  LeaseOverviewData,
  EventsOverviewData,
  BroadcastOverviewData,
  WalletOverviewData,
  WalletDistributionData,
  WalletTransactionsData,
  PendingApprovalsData,
  DraftPrsData,
  ProcurementPipelineData,
  PendingRequisitionValueData,
  PrSrSplitData,
  OverdueInvoicesData,
  ApprovalQueueData,
  TopPendingRecordsData,
  UserJourneyListParams,
  UserJourneysResponse,
  UserJourneySessionsResponse,
  UserJourneyStepsResponse,
  SocietyAccountsQuery,
  SocietyAccountsBySociety,
} from '../api/types';
import { liveRefetchInterval } from '../api/liveRefresh';

export const CACHE_CONFIG = {
  staleTime: 5 * 60 * 1000, // 5 minutes
  gcTime: 30 * 60 * 1000, // 30 minutes
  refetchOnWindowFocus: false,
  refetchInterval: liveRefetchInterval, // live numbers while the page is on screen (api/liveRefresh)
};

const commonKey = (f: DashboardFilters) => [
  // Each dashboard's own API: without it, two dashboards with the same dates shared cached answers.
  f.apiPath || '',
  f.url || '',
  f.from,
  f.to,
  f.siteIds.join(','),
  f.devPlatform,
  f.displayView || '',
  f.projectCode || '',
  f.appId || '',
  f.deviceType || '',
  f.includeAnonymous ? 'anon' : '',
  (f.societyIds || []).join(','),
  (f.scopeSiteIds || []).join(','),
  f.anyDevice ? 'any-device' : '',
];

// ==========================================
// Sites Hook
// ==========================================

/** The logged-in user's societies for the society dropdown (Runwal Connect / Realty). */
export function useUserSocieties(enabled = true) {
  return useQuery<SiteLookupItem[]>({
    queryKey: ['hi-society-user-societies'],
    queryFn: fetchUserSocieties,
    enabled,
    staleTime: 10 * 60 * 1000,
    refetchOnWindowFocus: false,
  });
}

export function useDashboardSites() {
  const query = useQuery<SiteLookupItem[]>({
    queryKey: ['dashboard-sites'],
    queryFn: fetchAllowedSites,
    ...CACHE_CONFIG,
  });

  const sites = query.data ?? [];
  const sitesSettled = !query.isLoading && !query.isFetching;
  const allSiteIds = sites.map((s) => s.id);

  return {
    ...query,
    sites,
    sitesSettled,
    allSiteIds,
  };
}

// ==========================================
// Logged-in user's own site_id (from /api/users/account.json)
// ==========================================

export function useUserAccountSiteId() {
  return useQuery<string | null>({
    queryKey: ['user-account-site-id'],
    queryFn: fetchUserAccountSiteId,
    staleTime: Infinity, // site_id doesn't change without re-login
    gcTime: 30 * 60 * 1000,
    refetchOnWindowFocus: false,
  });
}

// ==========================================
// Usage Analytics Hooks (9 Endpoints)
// ==========================================

export function useTrafficSession(filters: DashboardFilters, enabled: boolean = true) {
  return useQuery<TrafficSessionResponse>({
    queryKey: ['fm-adoption', 'traffic_session', ...commonKey(filters)],
    queryFn: () => fetchTrafficSession(filters),
    enabled,
    ...CACHE_CONFIG,
  });
}

export function useUsageAndDistribution(filters: DashboardFilters, enabled: boolean = true) {
  return useQuery<UsageDistributionResponse>({
    queryKey: ['fm-adoption', 'usage_and_distribution', ...commonKey(filters)],
    queryFn: () => fetchUsageAndDistribution(filters),
    enabled,
    ...CACHE_CONFIG,
  });
}

export function useAdoptionEngagement(filters: DashboardFilters, enabled: boolean = true) {
  return useQuery<AdoptionEngagementResponse>({
    queryKey: [
      'fm-adoption',
      'adoption_engagement',
      ...commonKey(filters),
      String(filters.licensedSeats ?? ''),
    ],
    queryFn: () => fetchAdoptionEngagement(filters),
    enabled,
    ...CACHE_CONFIG,
  });
}

export function useAdoptionTrend(filters: DashboardFilters, enabled: boolean = true) {
  return useQuery<AdoptionTrendResponse>({
    queryKey: [
      'fm-adoption',
      'adoption_trend',
      // Every filter, the dashboard's API included: without them two dashboards (or two societies)
      // shared one cached answer.
      ...commonKey(filters),
    ],
    queryFn: () => fetchAdoptionTrend(filters),
    enabled,
    ...CACHE_CONFIG,
  });
}

export function useGrowth(filters: DashboardFilters, enabled: boolean = true) {
  return useQuery<GrowthResponse>({
    queryKey: [
      'fm-adoption',
      'growth',
      // Every filter, the dashboard's API included: without them two dashboards (or two societies)
      // shared one cached answer.
      ...commonKey(filters),
    ],
    queryFn: () => fetchGrowth(filters),
    enabled,
    ...CACHE_CONFIG,
  });
}

export function useRetention(filters: DashboardFilters, enabled: boolean = true) {
  return useQuery<RetentionResponse>({
    queryKey: [
      'fm-adoption',
      'retention',
      // Every filter, the dashboard's API included: without them two dashboards (or two societies)
      // shared one cached answer.
      ...commonKey(filters),
    ],
    queryFn: () => fetchRetention(filters),
    enabled,
    ...CACHE_CONFIG,
  });
}

export function useRoles(filters: DashboardFilters, enabled: boolean = true) {
  return useQuery<RolesResponse>({
    queryKey: ['fm-adoption', 'roles', ...commonKey(filters)],
    queryFn: () => fetchRoles(filters),
    enabled,
    ...CACHE_CONFIG,
  });
}

/** Sidebar "Recent Activity" log — one row per event, newest first, refreshed while the tab is open. */
export function useRecentActiveUsers(filters: DashboardFilters, enabled: boolean = true, limit = 10) {
  return useQuery<RecentActiveUsersResponse>({
    queryKey: ['fm-adoption', 'recent_active_users', ...commonKey(filters), limit],
    queryFn: () => fetchRecentActiveUsers(filters, limit),
    enabled,
    ...CACHE_CONFIG,
    staleTime: 0,
    // A live log of the newest events (not distinct users): refreshed every 15 s.
    refetchInterval: 15 * 1000,
  });
}

export function useModuleTree(filters: DashboardFilters, enabled: boolean = true) {
  return useQuery<ModulesResponse>({
    queryKey: ['fm-adoption', 'modules_tree', ...commonKey(filters)],
    queryFn: () => fetchModules(filters, null),
    enabled,
    ...CACHE_CONFIG,
  });
}

export function useSubModuleTree(
  filters: DashboardFilters,
  module: string | null,
  enabled: boolean = true
) {
  return useQuery<ModulesResponse>({
    queryKey: ['fm-adoption', 'submodules_tree', ...commonKey(filters), module || ''],
    queryFn: () => fetchModules(filters, module),
    enabled: enabled && !!module,
    ...CACHE_CONFIG,
  });
}

export function useWorkflowUsage(
  filters: DashboardFilters,
  module?: string | null,
  subModule?: string | null,
  enabled: boolean = true
) {
  return useQuery<WorkflowUsageResponse>({
    queryKey: [
      'fm-adoption',
      'workflow_usage',
      ...commonKey(filters),
      module || '',
      subModule || '',
    ],
    queryFn: () => fetchWorkflowUsage(filters, module, subModule),
    enabled,
    ...CACHE_CONFIG,
  });
}

// ==========================================
// FM Matrix Hooks (CRM & Finance)
// ==========================================

export function useLeaseOverview(filters: DashboardFilters, enabled: boolean = true) {
  const isEnabled = enabled && !!filters.token;
  return useQuery<LeaseOverviewData>({
    queryKey: ['fm-dashboard', 'lease-overview', filters.token],
    queryFn: () => fetchLeaseOverview(filters.token),
    enabled: isEnabled,
    ...CACHE_CONFIG,
  });
}

export function useEventsOverview(filters: DashboardFilters, enabled: boolean = true) {
  const isEnabled = enabled && !!filters.token;
  return useQuery<EventsOverviewData>({
    queryKey: ['fm-dashboard', 'events-overview', filters.token],
    queryFn: () => fetchEventsOverview(filters.token),
    enabled: isEnabled,
    ...CACHE_CONFIG,
  });
}

export function useBroadcastOverview(filters: DashboardFilters, enabled: boolean = true) {
  const isEnabled = enabled && !!filters.token;
  return useQuery<BroadcastOverviewData>({
    queryKey: ['fm-dashboard', 'broadcast-overview', filters.token],
    queryFn: () => fetchBroadcastOverview(filters.token),
    enabled: isEnabled,
    ...CACHE_CONFIG,
  });
}

export function useWalletOverview(filters: DashboardFilters, enabled: boolean = true) {
  const isEnabled = enabled && !!filters.token;
  return useQuery<WalletOverviewData>({
    queryKey: ['fm-dashboard', 'wallet-overview', filters.token],
    queryFn: () => fetchWalletOverview(filters.token),
    enabled: isEnabled,
    ...CACHE_CONFIG,
  });
}

export function useWalletDistribution(filters: DashboardFilters, enabled: boolean = true) {
  const isEnabled = enabled && !!filters.token;
  return useQuery<WalletDistributionData>({
    queryKey: ['fm-dashboard', 'wallet-distribution', filters.token],
    queryFn: () => fetchWalletDistribution(filters.token),
    enabled: isEnabled,
    ...CACHE_CONFIG,
  });
}

export function useWalletTransactions(filters: DashboardFilters, enabled: boolean = true) {
  const isEnabled = enabled && !!filters.token;
  return useQuery<WalletTransactionsData>({
    queryKey: ['fm-dashboard', 'wallet-transactions', filters.token],
    queryFn: () => fetchWalletTransactions(filters.token),
    enabled: isEnabled,
    ...CACHE_CONFIG,
  });
}

export function usePendingApprovals(filters: DashboardFilters, enabled: boolean = true) {
  const isEnabled = enabled && !!filters.token;
  return useQuery<PendingApprovalsData>({
    queryKey: ['fm-dashboard', 'pending-approvals', filters.token],
    queryFn: () => fetchPendingApprovals(filters.token),
    enabled: isEnabled,
    ...CACHE_CONFIG,
  });
}

export function useDraftPrs(filters: DashboardFilters, enabled: boolean = true) {
  const isEnabled = enabled && !!filters.token;
  return useQuery<DraftPrsData>({
    queryKey: ['fm-dashboard', 'draft-prs', filters.token],
    queryFn: () => fetchDraftPrs(filters.token),
    enabled: isEnabled,
    ...CACHE_CONFIG,
  });
}

export function useProcurementPipeline(filters: DashboardFilters, enabled: boolean = true) {
  const isEnabled = enabled && !!filters.token;
  return useQuery<ProcurementPipelineData>({
    queryKey: ['fm-dashboard', 'procurement-pipeline', filters.token],
    queryFn: () => fetchProcurementPipeline(filters.token),
    enabled: isEnabled,
    ...CACHE_CONFIG,
  });
}

export function usePendingRequisitionValue(filters: DashboardFilters, enabled: boolean = true) {
  const isEnabled = enabled && !!filters.token;
  return useQuery<PendingRequisitionValueData>({
    queryKey: ['fm-dashboard', 'pending-requisition-value', filters.token],
    queryFn: () => fetchPendingRequisitionValue(filters.token),
    enabled: isEnabled,
    ...CACHE_CONFIG,
  });
}

export function usePrSrSplit(filters: DashboardFilters, enabled: boolean = true) {
  const isEnabled = enabled && !!filters.token;
  return useQuery<PrSrSplitData>({
    queryKey: ['fm-dashboard', 'pr-sr-split', filters.token],
    queryFn: () => fetchPrSrSplit(filters.token),
    enabled: isEnabled,
    ...CACHE_CONFIG,
  });
}

export function useOverdueInvoices(filters: DashboardFilters, enabled: boolean = true) {
  const isEnabled = enabled && !!filters.token;
  return useQuery<OverdueInvoicesData>({
    queryKey: ['fm-dashboard', 'overdue-invoices', filters.token],
    queryFn: () => fetchOverdueInvoices(filters.token),
    enabled: isEnabled,
    ...CACHE_CONFIG,
  });
}

export function useApprovalQueue(filters: DashboardFilters, enabled: boolean = true) {
  const isEnabled = enabled && !!filters.token;
  return useQuery<ApprovalQueueData>({
    queryKey: ['fm-dashboard', 'approval-queue', filters.token],
    queryFn: () => fetchApprovalQueue(filters.token),
    enabled: isEnabled,
    ...CACHE_CONFIG,
  });
}

export function useTopPendingRecords(filters: DashboardFilters, enabled: boolean = true) {
  const isEnabled = enabled && !!filters.token;
  return useQuery<TopPendingRecordsData>({
    queryKey: ['fm-dashboard', 'top-pending-records', filters.token],
    queryFn: () => fetchTopPendingRecords(filters.token),
    enabled: isEnabled,
    ...CACHE_CONFIG,
  });
}

// ==========================================
// User journeys (Workflow Usage, Runwal Connect / Realty)
// ==========================================

const JOURNEY_CACHE = { staleTime: 60 * 1000, gcTime: 10 * 60 * 1000, refetchOnWindowFocus: false } as const;

export function useUserJourneys(filters: DashboardFilters, params: UserJourneyListParams, enabled = true) {
  return useQuery<UserJourneysResponse>({
    queryKey: ['fm-adoption', 'user_journeys', ...commonKey(filters), params.q || '', params.sort || '', params.dir || '', params.page || 1],
    queryFn: () => fetchUserJourneys(filters, params),
    enabled,
    placeholderData: keepPreviousData,
    ...JOURNEY_CACHE,
  });
}

export function useUserJourneySessions(filters: DashboardFilters, user: string | null, enabled = true) {
  return useQuery<UserJourneySessionsResponse>({
    queryKey: ['fm-adoption', 'user_journey_sessions', ...commonKey(filters), user || ''],
    queryFn: () => fetchUserJourneySessions(filters, user as string),
    enabled: enabled && !!user,
    ...JOURNEY_CACHE,
  });
}

export function useUserJourneySteps(filters: DashboardFilters, user: string | null, session: string | null, enabled = true) {
  return useQuery<UserJourneyStepsResponse>({
    queryKey: ['fm-adoption', 'user_journey_steps', ...commonKey(filters), user || '', session || ''],
    queryFn: () => fetchUserJourneySteps(filters, user as string, session as string),
    enabled: enabled && !!user && !!session,
    ...JOURNEY_CACHE,
  });
}

// Downloads & sign-ups (Adoption & Engagement, Runwal Connect / Realty): each chosen society's Manage Users
// accounts. Reading several societies means selecting each in Hi Society in turn, so it is kept for 5 minutes.
export function useAccountsBySociety(
  q: SocietyAccountsQuery,
  enabled = true,
  onProgress?: (done: number, total: number) => void
) {
  return useQuery<SocietyAccountsBySociety>({
    queryKey: ['hi-society-accounts', q.societyIds.join(','), q.from || '', q.to, q.displayView || ''],
    queryFn: ({ signal }) => fetchAccountsBySociety(q, { signal, onProgress }),
    enabled,
    placeholderData: keepPreviousData,
    staleTime: 5 * 60 * 1000,
    gcTime: 15 * 60 * 1000,
    refetchOnWindowFocus: false,
    retry: false,
  });
}
