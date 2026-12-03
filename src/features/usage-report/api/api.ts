/**
 * Unified Dashboard API Client
 *
 * Implements:
 * 1. PostHog Adoption Analytics Endpoints
 * 2. FM Matrix Non-AI Endpoints (CRM & Finance)
 * 3. Dynamic Site / Project Lookup
 */

import { getBaseUrl, getToken, getUser } from '../../../utils/auth';
import { fetchGet, runExportJob, type ExportPhase } from './exportJob';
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
  HiSocietyAccount,
  SocietyAccountsQuery,
  SocietyAccountsResult,
  SocietyAccountsBySociety,
} from './types';
import { analyticsAuthHeaders } from './analyticsAuth';
import { withoutContact } from '../data/mask';

// ==========================================
// 1. PostHog Adoption API Client
// ==========================================

function getPosthogApiBase(): string {
  if (
    typeof window !== 'undefined' &&
    (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1')
  ) {
    return '/posthog-api';
  }
  return (
    (import.meta as any).env?.VITE_FM_ADOPTION_API_URL ||
    (import.meta as any).env?.VITE_POSTHOG_API_URL ||
    localStorage.getItem('posthog_api_url') ||
    'https://posthog-api.lockated.com'
  );
}

/**
 * Each dashboard has its own adoption API in posthog_backend (see its config/routes.rb), and that API
 * fixes on the server which app's events it reads, so no app_id / project_code is sent. A dashboard
 * names its API with `filters.apiPath`.
 */
export const ADOPTION_API = {
  runwalConnect: 'residential/runwal/connect',
  runwalEnterprise: 'residential/runwal/enterprise',
  runwalCp: 'residential/runwal/cp',
  godrej: 'residential/godrej',
  kraheja: 'residential/kraheja',
  lacircle: 'residential/lacircle',
  kalpataru: 'residential/kalpataru',
  mypiramal: 'residential/mypiramal',
  artesia: 'residential/artesia',
  sunteck: 'residential/sunteck',
  suncity: 'residential/suncity',
  hiSociety: 'residential/hi_society',
  lockated: 'commercial/lockated',
  smartsecure: 'commercial/smartsecure',
  quikgate: 'commercial/quikgate',
  accounting: 'commercial/accounting',
  fm: 'commercial/fm',
  vi: 'commercial/vi',
  patm: 'commercial/patm',
  calendar: 'commercial/calendar',
  club: 'commercial/club',
  pulse: 'commercial/pulse',
  lease: 'commercial/lease',
} as const;

export type AdoptionApiPath = (typeof ADOPTION_API)[keyof typeof ADOPTION_API];

/** The Runwal dashboard serves two apps from one page: ?app_id=35 is Enterprise, anything else Connect. */
export const runwalApiPath = (appId?: string | null): AdoptionApiPath =>
  appId === '35' ? ADOPTION_API.runwalEnterprise : ADOPTION_API.runwalConnect;

function adoptionUrl(filters: Pick<DashboardFilters, 'apiPath'>, endpoint: string, query: string): string {
  if (!filters.apiPath) {
    throw new Error('This dashboard has no adoption API yet');
  }
  const base = getPosthogApiBase();
  const cleanBase = base.endsWith('/') ? base.slice(0, -1) : base;
  return `${cleanBase}/${filters.apiPath}/adoption/${endpoint}?${query}`;
}

/**
 * The open dashboard's app_id / project_code, kept in memory rather than in the browser URL so the
 * codes are never shown or shared in a link. A dashboard pins its own scope (useEnsureAppId /
 * useEnsureProjectCode / pinDashboardScope); an old link that still carries ?app_id= or
 * ?project_code= is read once and then removed from the address bar (stripScopeFromUrl).
 */
const pinnedScope: { appId: string | null; projectCode: string | null; pinned: boolean } = {
  appId: null,
  projectCode: null,
  pinned: false,
};

export function pinDashboardScope(scope: { appId?: string | null; projectCode?: string | null }): void {
  pinnedScope.appId = scope.appId ?? null;
  pinnedScope.projectCode = scope.projectCode ?? null;
  pinnedScope.pinned = true;
}

export function clearDashboardScope(): void {
  pinnedScope.appId = null;
  pinnedScope.projectCode = null;
  pinnedScope.pinned = false;
}

const SCOPE_PARAMS = ['app_id', 'appId', 'project_code', 'projectCode'];

function readUrlParam(...names: string[]): string | null {
  try {
    if (typeof window === 'undefined') return null;
    const params = new URLSearchParams(window.location.search);
    for (const name of names) {
      const value = params.get(name);
      if (value) return value;
    }
  } catch {
    /* no URL */
  }
  return null;
}

/** Removes app_id / project_code from the address bar without reloading or adding history. */
export function stripScopeFromUrl(): void {
  try {
    if (typeof window === 'undefined') return;
    const url = new URL(window.location.href);
    if (!SCOPE_PARAMS.some((name) => url.searchParams.has(name))) return;
    SCOPE_PARAMS.forEach((name) => url.searchParams.delete(name));
    window.history.replaceState(window.history.state, '', url.toString());
  } catch {
    /* no URL */
  }
}

/** The dashboard's app_id: the pinned scope, else an old link's ?app_id= (before it is stripped). */
export function getAppIdFromUrl(): string | null {
  return pinnedScope.pinned ? pinnedScope.appId : readUrlParam('app_id', 'appId');
}

/** The dashboard's project_code: the pinned scope, else an old link's ?project_code=. */
export function getProjectCodeFromUrl(): string | null {
  return pinnedScope.pinned ? pinnedScope.projectCode : readUrlParam('project_code', 'projectCode');
}

export function getDynamicTenantUrl(): string {
  const baseUrl = localStorage.getItem('baseUrl') || '';
  return baseUrl.replace(/^https?:\/\//, '').replace(/\/+$/, '');
}

function getDeviceParams(dev?: DashboardFilters['devPlatform']): Record<string, string> {
  if (dev === 'ios') return { device_type: 'Mobile', os: 'ios' };
  if (dev === 'android') return { device_type: 'Mobile', os: 'Android' };
  return { device_type: 'Mobile' };
}

/** What an adoption request reads off the filters. The download is also called with just these. */
type AdoptionQueryFilters = Pick<DashboardFilters, 'apiPath' | 'from' | 'to'> &
  Partial<Pick<DashboardFilters, 'devPlatform' | 'deviceType' | 'includeAnonymous' | 'displayView' | 'societyIds' | 'scopeSiteIds' | 'anyDevice'>>;

function buildPosthogQuery(filters: AdoptionQueryFilters, extra: Record<string, any> = {}): string {
  const parts: string[] = [];

  // const tenantUrl = (filters.url || getDynamicTenantUrl()).replace(/^https?:\/\//, '').replace(/\/+$/, '');
  // parts.push(`base_url=${encodeURIComponent(tenantUrl)}`);

  if (filters.from) parts.push(`from=${encodeURIComponent(filters.from)}`);
  if (filters.to) parts.push(`to=${encodeURIComponent(filters.to)}`);

  const deviceParams = getDeviceParams(filters.devPlatform);
  if (filters.deviceType) {
    deviceParams.device_type = filters.deviceType;
  }
  // Web and phone apps: "All" platforms counts every device (iOS / Android still mean phones).
  if (filters.anyDevice && (!filters.devPlatform || filters.devPlatform === 'all')) {
    delete deviceParams.device_type;
  }
  for (const [k, v] of Object.entries(deviceParams)) {
    parts.push(`${k}=${encodeURIComponent(v)}`);
  }

  if (filters.includeAnonymous) {
    parts.push('include_anonymous=1');
  }

  // Percentages unrounded: the dashboards show them cut to two decimals (pct2), never rounded.
  parts.push('exact=1');

  // Sent unescaped (matches the site_id convention below) — the value is
  // always a plain digit or comma-separated digits, e.g. "0,1".
  if (filters.displayView) parts.push(`display_view=${filters.displayView}`);

  // The society dropdown (Runwal Connect / Realty): one or many Hi Society society ids, comma-separated.
  const societyIds = (filters.societyIds || []).filter(Boolean);
  if (societyIds.length) parts.push(`society_id=${societyIds.map(encodeURIComponent).join(',')}`);

  // The site dropdown (site-wise dashboards): one or many site ids, comma-separated.
  const scopeSiteIds = (filters.scopeSiteIds || []).filter(Boolean);
  if (scopeSiteIds.length) parts.push(`site_id=${scopeSiteIds.map(encodeURIComponent).join(',')}`);

  for (const [k, v] of Object.entries(extra)) {
    if (v !== undefined && v !== null && v !== '') {
      parts.push(`${encodeURIComponent(k)}=${encodeURIComponent(String(v))}`);
    }
  }

  return parts.join('&');
}

async function getPosthog<T>(filters: DashboardFilters, endpoint: string, queryStr: string): Promise<T> {
  const url = adoptionUrl(filters, endpoint, queryStr);

  const response = await fetch(url, {
    method: 'GET',
    headers: {
      Accept: 'application/json',
      ...analyticsAuthHeaders(),
    },
  });

  if (!response.ok) {
    throw new Error(`Usage API error (${response.status}): ${response.statusText || 'Failed to fetch'}`);
  }

  return response.json() as Promise<T>;
}

export const fetchTrafficSession = (filters: DashboardFilters) =>
  getPosthog<TrafficSessionResponse>(filters, 'traffic_session', buildPosthogQuery(filters));

export const fetchUsageAndDistribution = (filters: DashboardFilters) =>
  getPosthog<UsageDistributionResponse>(filters, 'usage_and_distribution', buildPosthogQuery(filters));

export const fetchAdoptionEngagement = (filters: DashboardFilters) =>
  getPosthog<AdoptionEngagementResponse>(
    filters, 'adoption_engagement',
    buildPosthogQuery(filters, {
      licensed_seats: filters.licensedSeats || undefined,
    })
  );

export const fetchAdoptionTrend = (filters: DashboardFilters) =>
  getPosthog<AdoptionTrendResponse>(filters, 'adoption_trend', buildPosthogQuery(filters, { weeks: 8 }));

export const fetchGrowth = (filters: DashboardFilters) =>
  getPosthog<GrowthResponse>(filters, 'growth', buildPosthogQuery(filters, { weeks: 6 }));

export const fetchRetention = (filters: DashboardFilters) =>
  getPosthog<RetentionResponse>(filters, 'retention', buildPosthogQuery(filters, { weeks: 8 }));

export const fetchRoles = (filters: DashboardFilters) =>
  getPosthog<RolesResponse>(filters, 'roles', buildPosthogQuery(filters));

export const fetchModules = (filters: DashboardFilters, module?: string | null) =>
  getPosthog<ModulesResponse>(filters, 'modules', buildPosthogQuery(filters, { module: module || undefined }));

export const fetchWorkflowUsage = (
  filters: DashboardFilters,
  module?: string | null,
  subModule?: string | null
) =>
  getPosthog<WorkflowUsageResponse>(
    filters, 'workflow_usage',
    buildPosthogQuery(filters, {
      module: module || undefined,
      sub_module: subModule || undefined,
    })
  );

// ==========================================
// User journeys (Workflow Usage, Runwal Connect / Realty): person -> sessions -> steps.
// Every request carries the page's filters (dates, platform, Post Sales / Post Possession, society).
// ==========================================

// No email or phone ever reaches the page: dropped here if an API still sends one (../data/mask).
export const fetchUserJourneys = (filters: DashboardFilters, p: UserJourneyListParams = {}) =>
  getPosthog<UserJourneysResponse>(
    filters, 'user_journeys',
    buildPosthogQuery(filters, { q: p.q || undefined, sort: p.sort, dir: p.dir, page: p.page, per_page: p.perPage })
  ).then((r) => (r && Array.isArray(r.people) ? { ...r, people: r.people.map(withoutContact) } : r));

export const fetchUserJourneySessions = (filters: DashboardFilters, user: string) =>
  getPosthog<UserJourneySessionsResponse>(
    filters, 'user_journey_sessions', buildPosthogQuery(filters, { user })
  ).then((r) => (r && r.person ? { ...r, person: withoutContact(r.person) } : r));

export const fetchUserJourneySteps = (filters: DashboardFilters, user: string, session: string) =>
  getPosthog<UserJourneyStepsResponse>(
    filters, 'user_journey_steps', buildPosthogQuery(filters, { user, session })
  );

/** The live activity log: one row per event, newest first. No `from`/`to` = today. */
// ==========================================
// Sign-ups (Adoption & Engagement, Runwal Connect / Realty): Hi Society's Manage Users
// ==========================================

const ACCOUNTS_PER_PAGE = 1000;
const ACCOUNTS_MAX_PAGES = 50;
/** IST, as the dashboard's dates are. */
const istDayStart = (d: string) => `${d}T00:00:00+05:30`;
const istDayEnd = (d: string) => `${d}T23:59:59+05:30`;

/**
 * The query string for Manage Users' account list. The API reads only these forms: ransack's q[...] (its
 * from_date / to_date are ignored), q[id_society_in][] once per society, and display_view by Hi Society's
 * own names.
 */
export function societyAccountsParams(q: SocietyAccountsQuery, page: number, perPage = ACCOUNTS_PER_PAGE): URLSearchParams {
  const params = new URLSearchParams({ page: String(page), per_page: String(perPage) });
  q.societyIds.forEach((id) => params.append('q[id_society_in][]', id));
  if (q.from) params.set('q[created_at_gteq]', istDayStart(q.from));
  params.set('q[created_at_lteq]', istDayEnd(q.to));
  if (q.displayView) params.set('q[display_view_eq]', q.displayView);
  return params;
}

/** The fields of a Manage Users account the dashboard uses; nothing else is kept (no email or mobile). */
const accountFields = (a: any): HiSocietyAccount => ({
  id: a?.id,
  id_user: a?.id_user ?? null,
  id_society: a?.id_society ?? null,
  created_at: a?.created_at ?? null,
  approve: a?.approve ?? null,
  display_view: a?.display_view ?? null,
  full_name: a?.full_name ?? null,
  block_no: a?.block_no ?? null,
  flat_no: a?.flat_no ?? null,
  resident_type: a?.resident_type ?? null,
  app_downloaded: a?.app_downloaded
    ? { any_app_downloaded: !!a.app_downloaded.any_app_downloaded, ios: !!a.app_downloaded.ios, android: !!a.app_downloaded.android }
    : null,
});

/** Page sizes to fall back to when Hi Society does not answer a page (each divides the one before). */
const ACCOUNTS_PAGE_SIZES = [ACCOUNTS_PER_PAGE, 500, 250];

/**
 * A Hi Society request that failed. The browser says only "Failed to fetch" when no answer can be read: the
 * server, or the gateway in front of it, gave up on a slow request (a gateway's time-out page carries no
 * CORS headers, so the page cannot read it), or the connection dropped. `seconds` says how long it waited.
 */
export class HiSocietyRequestError extends Error {
  constructor(public what: string, public status: number | null, public seconds: number) {
    super(
      status != null
        ? `Hi Society answered ${status} to ${what} after ${seconds} s`
        : `Hi Society gave no answer to ${what} (${seconds} s${seconds >= 25 ? ', most likely its time limit' : ', network error'})`
    );
  }
}

/** fetch() that turns a failure into a HiSocietyRequestError (5xx and no answer can be tried again). */
async function hiSocietyFetch(url: string, init: RequestInit, what: string): Promise<Response> {
  const t0 = Date.now();
  const secs = () => Math.round((Date.now() - t0) / 1000);
  let res: Response;
  try {
    res = await fetch(url, init);
  } catch (e) {
    if ((e as Error)?.name === 'AbortError') throw e;
    throw new HiSocietyRequestError(what, null, secs());
  }
  if (!res.ok) throw new HiSocietyRequestError(what, res.status, secs());
  return res;
}
const retryable = (e: unknown) => e instanceof HiSocietyRequestError && (e.status == null || e.status >= 500);

/**
 * Every account matching the query, from Hi Society's Manage Users (GET /crm/admin/user_societies.json,
 * the call its Manage Users page makes), read 1,000 a page. Hi Society answers only for the society
 * selected in its own header: the society ids narrow within it, they cannot reach another society.
 *
 * A big society can take a page past Hi Society's time limit (each page also works out its Manage Users
 * dashboard counts). A page that gets no answer, or a 5xx, is asked for again in smaller pages (500, then
 * 250), from the same account on; only when the smallest page fails too does the read fail.
 */
export async function fetchSocietyAccounts(q: SocietyAccountsQuery): Promise<SocietyAccountsResult> {
  const base = (getBaseUrl() || '').replace(/\/+$/, '');
  const token = getToken() || localStorage.getItem('token') || '';
  if (!base || !token) throw new Error('Not signed in to Hi Society');
  const accounts: HiSocietyAccount[] = [];
  let total = 0;
  let size = 0; // index into ACCOUNTS_PAGE_SIZES
  let page = 1;
  for (let request = 0; request < ACCOUNTS_MAX_PAGES * 4; request++) {
    const perPage = ACCOUNTS_PAGE_SIZES[size];
    let data: any;
    try {
      const res = await hiSocietyFetch(
        `${base}/crm/admin/user_societies.json?${societyAccountsParams(q, page, perPage).toString()}`,
        { headers: { Accept: 'application/json', Authorization: `Bearer ${token}` } },
        `the accounts list (page ${page}, ${perPage} a page)`
      );
      data = await res.json();
    } catch (e) {
      if (retryable(e) && size < ACCOUNTS_PAGE_SIZES.length - 1) {
        // The pages before this one were full, so the same accounts start at this page of the smaller size.
        size += 1;
        page = ((page - 1) * perPage) / ACCOUNTS_PAGE_SIZES[size] + 1;
        continue;
      }
      throw e;
    }
    // Only the fields the dashboard uses are kept: Manage Users also sends each person's email, mobile
    // and a nested user record (with their API key), which must not be kept in the page at all.
    const rows: HiSocietyAccount[] = (Array.isArray(data?.user_societies) ? data.user_societies : []).map(accountFields);
    if (accounts.length === 0) total = Number(data?.pagination?.total_count) || rows.length;
    accounts.push(...rows);
    const pages = Number(data?.pagination?.total_pages) || 1;
    if (page >= pages || rows.length === 0) break;
    page += 1;
  }
  return { accounts, total };
}

/** The user's user-society id in a society: from the society list, else the list Hi Society's header saved. */
export function userSocietyIdFor(societyId: string): string | null {
  const known = userSocietyIds.get(societyId);
  if (known) return known;
  try {
    const list = JSON.parse(localStorage.getItem('hiSocietyApprovedSocieties') || '[]');
    const hit = Array.isArray(list)
      ? list.find((s: any) => String(s?.id_society ?? s?.society?.id ?? '') === societyId)
      : null;
    return hit?.id != null ? String(hit.id) : null;
  } catch {
    return null;
  }
}

/**
 * The society selected in Hi Society (the one Manage Users answers for), from what its header saved: the
 * user-society id it chose, looked up in the user's societies. null if unknown.
 */
export function headerSocietyId(): string | null {
  try {
    const chosen = localStorage.getItem('selectedUserSociety') || sessionStorage.getItem('selectedUserSociety');
    if (!chosen) return null;
    const list = JSON.parse(localStorage.getItem('hiSocietyApprovedSocieties') || '[]');
    const hit = Array.isArray(list) ? list.find((s: any) => String(s?.id) === chosen) : null;
    const id = hit ? hit.id_society ?? hit.society?.id : null;
    if (id != null) return String(id);
    for (const [society, userSociety] of userSocietyIds) if (userSociety === chosen) return society;
    return localStorage.getItem('selectedSocietyId') || sessionStorage.getItem('selectedSocietyId') || null;
  } catch {
    return null;
  }
}

/**
 * Hi Society keeps one selected society per user on its server, and Manage Users answers for that one. So
 * every switch and every read that depends on it runs one at a time, through this queue: two at once could
 * read one society's accounts while the other has switched away.
 */
let hiSocietyQueue: Promise<unknown> = Promise.resolve();
function hiSocietyExclusive<T>(task: () => Promise<T>): Promise<T> {
  const run = hiSocietyQueue.then(task, task);
  hiSocietyQueue = run.catch(() => undefined);
  return run;
}

async function switchSocietyNow(societyId: string): Promise<void> {
  const userSocietyId = userSocietyIdFor(societyId);
  if (!userSocietyId) throw new Error('You are not a member of this society in Hi Society');
  const base = (getBaseUrl() || '').replace(/\/+$/, '');
  const token = getUser()?.spree_api_key || getToken() || localStorage.getItem('token') || '';
  if (!base || !token) throw new Error('Not signed in to Hi Society');
  const query = new URLSearchParams({ token, user_society_id: userSocietyId });
  const url = `${base}/change_user_society.json?${query.toString()}`;
  const init = { headers: { Accept: 'application/json' } };
  // Asked once more when Hi Society gives no answer or a 5xx: the switch is quick and safe to repeat.
  await hiSocietyFetch(url, init, 'the society switch').catch((e) => {
    if (!retryable(e)) throw e;
    return hiSocietyFetch(url, init, 'the society switch');
  });
  for (const store of [localStorage, sessionStorage]) {
    store.setItem('selectedUserSociety', userSocietyId);
    store.setItem('selectedSocietyId', societyId);
  }
}

/**
 * Makes `societyId` the society selected in Hi Society, exactly as Hi Society's header does when the user
 * switches society: GET /change_user_society.json?token=&user_society_id=, then the same saved choice in
 * local and session storage. Manage Users answers for that society from then on, on every Hi Society page.
 */
export const switchHiSocietySociety = (societyId: string): Promise<void> =>
  hiSocietyExclusive(() => switchSocietyNow(societyId));

/**
 * The accounts of each chosen society, from Manage Users. It answers only for the society selected in Hi
 * Society, so this selects each society in turn (as Hi Society's header does) and reads it:
 *   one society   - it stays selected in Hi Society afterwards, as if picked in the header;
 *   several / all - one after another, then Hi Society is put back on the society it was on before.
 * Each society is read once, every account up to `to`; the accounts from `from` are those of them created
 * on or after `from` (the same list Manage Users gives with created_at_gteq, without a second read). A
 * society that cannot be read (not a member, an error) is reported, the others still are.
 */
export function fetchAccountsBySociety(
  q: SocietyAccountsQuery,
  opts: { signal?: AbortSignal; onProgress?: (done: number, total: number) => void } = {}
): Promise<SocietyAccountsBySociety> {
  return hiSocietyExclusive(async () => {
    const before = headerSocietyId();
    const several = q.societyIds.length > 1;
    const societies: SocietyAccountsBySociety['societies'] = [];
    try {
      for (const [i, id] of q.societyIds.entries()) {
        if (opts.signal?.aborted) throw new DOMException('Cancelled', 'AbortError');
        opts.onProgress?.(i, q.societyIds.length);
        try {
          if (headerSocietyId() !== id) await switchSocietyNow(id);
          const upTo = await fetchSocietyAccounts({ ...q, societyIds: [id], from: undefined });
          const fromMs = q.from ? Date.parse(istDayStart(q.from)) : -Infinity;
          const inRange = upTo.accounts.filter((a) => a.created_at != null && Date.parse(a.created_at) >= fromMs);
          societies.push({ societyId: id, upTo: upTo.accounts, inRange, error: null });
        } catch (e) {
          if (!several) throw e;
          societies.push({ societyId: id, upTo: [], inRange: [], error: e instanceof Error ? e.message : String(e) });
        }
      }
      opts.onProgress?.(q.societyIds.length, q.societyIds.length);
    } finally {
      // Several societies: leave Hi Society where it was.
      if (several && before && headerSocietyId() !== before) await switchSocietyNow(before).catch(() => undefined);
    }
    return { societies };
  });
}

export const fetchRecentActiveUsers = (filters: DashboardFilters, limit = 10) =>
  getPosthog<RecentActiveUsersResponse>(
    filters, 'recent_active_users',
    buildPosthogQuery(filters, { limit })
  ).then((r) => (r && Array.isArray(r.users) ? { ...r, users: r.users.map(withoutContact) } : r));

/** What to call a user in an activity row: their name, else their user id (never an email). */
export const activityUserLabel = (u: { user_name?: string | null; user_id?: string | null }): string =>
  u.user_name || (u.user_id ? `user ${u.user_id}` : 'anonymous');

/**
 * Downloads the `.xlsx` workbook of every event each user did, with the
 * dashboard's own filters and date range applied (uncapped), and saves it via
 * a throwaway anchor. The server makes the file in the background
 * (see ./exportJob): `onPhase` reports its progress for the loader.
 */
export async function downloadActiveUsersExport(
  filters: AdoptionQueryFilters,
  onPhase?: (phase: ExportPhase) => void,
): Promise<void> {
  const url = adoptionUrl(filters, 'active_users_export', buildPosthogQuery(filters));

  // The server already builds the finished workbook (bold header, column widths),
  // so save it as-is. Re-reading it with SheetJS here multiplied a large export
  // roughly tenfold in browser memory.
  const { blob, filename: serverName } = await runExportJob({
    exportUrl: url,
    adoptionUrl: url.slice(0, url.indexOf('/active_users_export')),
    get: fetchGet({ method: 'GET', headers: { Accept: '*/*', ...analyticsAuthHeaders() } }),
    onPhase,
  });
  const filenameWithoutExtension = (serverName
    || `user_activity_${filters.from || 'today'}_to_${filters.to || 'today'}`)
    .replace(/\.(?:csv|json|xls|xlsx)$/i, '');
  const filename = `${filenameWithoutExtension}.xlsx`;

  const blobUrl = window.URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = blobUrl;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  // Revoking straight away can cancel the download in Safari.
  setTimeout(() => window.URL.revokeObjectURL(blobUrl), 1000);
}

// ==========================================
// 2. FM Matrix Backend API Client
// ==========================================

export const getApiBaseUrl = (): string => {
  const envVite = (import.meta as any).env?.VITE_API_BASE_URL;
  if (envVite) return envVite;

  const envNext = (import.meta as any).env?.NEXT_PUBLIC_API_BASE_URL;
  if (envNext) return envNext;

  const authBase = getBaseUrl();
  if (authBase) return authBase;

  return 'http://localhost:3000';
};

/**
 * Fetch the logged-in user's account details and return their site_id.
 * Used as the dynamic site filter for every dashboard API call now that
 * there's no manual site picker in the UI — the dashboard always scopes
 * to the current user's own site, fetched fresh rather than hardcoded.
 */
export async function fetchUserAccountSiteId(): Promise<string | null> {
  const token = getToken() || localStorage.getItem('token') || '';
  if (!token) return null;

  const baseUrl = getApiBaseUrl();
  const cleanBase = baseUrl.endsWith('/') ? baseUrl.slice(0, -1) : baseUrl;

  const response = await fetch(`${cleanBase}/api/users/account.json`, {
    method: 'GET',
    headers: { Authorization: `Bearer ${token}`, Accept: 'application/json' },
  });

  if (!response.ok) {
    throw new Error(`Account API error (${response.status}): ${response.statusText || 'Failed to fetch'}`);
  }

  const data = await response.json();
  return data?.site_id != null ? String(data.site_id) : null;
}

async function getFm<T>(
  path: string,
  params: {
    token?: string;
    [key: string]: any;
  } = {}
): Promise<T> {
  const query = new URLSearchParams();
  const token = params.token || getToken() || localStorage.getItem('token') || '';

  if (token) query.set('token', token);

  for (const [key, value] of Object.entries(params)) {
    if (key !== 'token' && value !== undefined && value !== null && value !== '') {
      query.set(key, String(value));
    }
  }

  const projectCode = getProjectCodeFromUrl();
  if (projectCode) {
    query.set('project_code', projectCode);
  } else {
    const appId = getAppIdFromUrl();
    if (appId) query.set('app_id', appId);
  }

  // const baseUrl = getApiBaseUrl();
  // const cleanBase = baseUrl.endsWith('/') ? baseUrl.slice(0, -1) : baseUrl;
  // const cleanPath = path.startsWith('/') ? path : `/${path}`;
  const url = `https://posthog-api.lockated.com/fm${path}?${query.toString()}`;

  const response = await fetch(url, {
    method: 'GET',
    headers: { Accept: 'application/json', ...analyticsAuthHeaders() },
  });

  if (!response.ok) {
    throw new Error(`FM API error (${response.status}): ${response.statusText || 'Failed to fetch'}`);
  }

  return response.json() as Promise<T>;
}

// CRM Endpoints (Non-AI)
export const fetchLeaseOverview = (token: string) =>
  getFm<LeaseOverviewData>('/fm_dashboard/crm/lease_overview.json', { token });

export const fetchEventsOverview = (token: string) =>
  getFm<EventsOverviewData>('/fm_dashboard/crm/events_overview.json', { token });

export const fetchBroadcastOverview = (token: string) =>
  getFm<BroadcastOverviewData>('/fm_dashboard/crm/broadcast_overview.json', { token });

export const fetchWalletOverview = (token: string) =>
  getFm<WalletOverviewData>('/fm_dashboard/crm/wallet_overview.json', { token });

export const fetchWalletDistribution = (token: string) =>
  getFm<WalletDistributionData>('/fm_dashboard/crm/wallet_distribution.json', { token });

export const fetchWalletTransactions = (token: string) =>
  getFm<WalletTransactionsData>('/fm_dashboard/crm/wallet_transactions.json', { token });

// Finance Endpoints (Non-AI)
export const fetchPendingApprovals = (token: string) =>
  getFm<PendingApprovalsData>('/fm_dashboard/procurement/pending_approvals.json', { token });

export const fetchDraftPrs = (token: string) =>
  getFm<DraftPrsData>('/fm_dashboard/requisitions/draft_prs.json', { token });

export const fetchProcurementPipeline = (token: string) =>
  getFm<ProcurementPipelineData>('/fm_dashboard/procurement/procurement_pipeline.json', { token });

export const fetchPendingRequisitionValue = (token: string) =>
  getFm<PendingRequisitionValueData>('/fm_dashboard/requisitions/pending_value.json', { token });

export const fetchPrSrSplit = (token: string) =>
  getFm<PrSrSplitData>('/fm_dashboard/procurement/pr_sr_split.json', { token });

export const fetchOverdueInvoices = (token: string) =>
  getFm<OverdueInvoicesData>('/fm_dashboard/invoices/overdue_invoices.json', { token });

export const fetchApprovalQueue = (token: string) =>
  getFm<ApprovalQueueData>('/fm_dashboard/approvals/approval_queue.json', { token });

export const fetchTopPendingRecords = (token: string) =>
  getFm<TopPendingRecordsData>('/fm_dashboard/approvals/top_pending_records.json', { token });

// ==========================================
// 3. Dynamic Site Lookup
// ==========================================

const DEFAULT_RUNWAL_SITES: SiteLookupItem[] = [
  { id: '1', name: 'Runwal Bliss' },
  { id: '2', name: 'Runwal Forests' },
  { id: '3', name: 'Runwal Pinnacle' },
  { id: '4', name: 'Runwal Gardens' },
  { id: '5', name: 'Runwal Sanctuary' },
  { id: '6', name: 'Runwal 25 Hour Life' },
  { id: '7', name: 'Runwal Avenue' },
];

/**
 * The logged-in user's societies, from the same API the Hi Society header's society dropdown uses
 * (`/user_approved_societies.json`), one entry per society (a user with two flats in one society is listed
 * once). `id` is the society id (id_society), which the analytics API filters on as society_id.
 * Falls back to the list the header saved (hiSocietyApprovedSocieties) when the call fails.
 */
/** Society id -> the user's own user-society id in it (what /change_user_society takes), from the society list. */
const userSocietyIds = new Map<string, string>();

export async function fetchUserSocieties(): Promise<SiteLookupItem[]> {
  const toItems = (raw: any[]): SiteLookupItem[] => {
    const seen = new Map<string, SiteLookupItem>();
    for (const s of raw) {
      const id = String(s?.id_society ?? s?.society?.id ?? '');
      if (!id || seen.has(id)) continue;
      seen.set(id, { id, name: s?.society?.building_name || s?.building_name || `Society ${id}` });
      if (s?.id != null) userSocietyIds.set(id, String(s.id));
    }
    return [...seen.values()].sort((a, b) => a.name.localeCompare(b.name));
  };
  const cached = (): SiteLookupItem[] => {
    try {
      const raw = JSON.parse(localStorage.getItem('hiSocietyApprovedSocieties') || '[]');
      return Array.isArray(raw) ? toItems(raw) : [];
    } catch {
      return [];
    }
  };

  const base = (getBaseUrl() || '').replace(/\/+$/, '');
  const token = getToken() || localStorage.getItem('token') || '';
  if (!base || !token) return cached();
  const query = new URLSearchParams({ token });
  const orgId = localStorage.getItem('org_id');
  if (orgId) query.set('organization_id', orgId);
  try {
    const res = await fetch(`${base}/user_approved_societies.json?${query.toString()}`, {
      headers: { Accept: 'application/json' },
    });
    if (!res.ok) return cached();
    const data = await res.json();
    const items = toItems(data?.user_societies || []);
    return items.length ? items : cached();
  } catch {
    return cached();
  }
}

export async function fetchAllowedSites(): Promise<SiteLookupItem[]> {
  const user = getUser();
  let userId = user?.id || localStorage.getItem('user_id') || localStorage.getItem('userId');
  
  if (!userId) {
    try {
      const uStr = localStorage.getItem('user');
      if (uStr) userId = JSON.parse(uStr)?.id;
      const accStr = localStorage.getItem('hiSocietyAccount');
      if (!userId && accStr) userId = JSON.parse(accStr)?.id || JSON.parse(accStr)?.user?.id;
    } catch {}
  }

  const baseUrl = getApiBaseUrl();
  const token = getToken() || localStorage.getItem('token') || localStorage.getItem('spree_api_key') || '';
  const cleanBase = baseUrl ? (baseUrl.endsWith('/') ? baseUrl.slice(0, -1) : baseUrl) : '';

  const headers: Record<string, string> = {
    Accept: 'application/json',
  };
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  // Frontend guard: on localhost, avoid failing 3 remote CORS preflights to runwal-cp-api
  const isLocalDev =
    typeof window !== 'undefined' &&
    (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1');

  if (isLocalDev && cleanBase.includes('runwal-cp-api.lockated.com')) {
    try {
      const cached =
        localStorage.getItem('sites') ||
        localStorage.getItem('allowed_sites') ||
        localStorage.getItem('hiSocietyApprovedSocieties');
      if (cached) {
        const parsed = JSON.parse(cached);
        const raw = Array.isArray(parsed) ? parsed : parsed.sites || parsed.user_societies || [];
        if (Array.isArray(raw) && raw.length > 0) {
          return raw.map((s: any) => ({
            id: String(s.id_society || s.society?.id || s.id),
            name: s.name || s.site_name || s.building_name || s.society?.building_name || `Site ${s.id}`,
            organization_id: s.organization_id,
            company_id: s.company_id,
          }));
        }
      }
    } catch {}
    return DEFAULT_RUNWAL_SITES;
  }

  // 1. Try /pms/sites/allowed_sites.json
  if (cleanBase && userId) {
    try {
      const query = new URLSearchParams();
      if (token) query.set('token', token);
      query.set('user_id', String(userId));
      const projectCodeAllowed = getProjectCodeFromUrl();
      if (projectCodeAllowed) {
        query.set('project_code', projectCodeAllowed);
      } else {
        const appIdAllowed = getAppIdFromUrl();
        if (appIdAllowed) query.set('app_id', appIdAllowed);
      }

      const res = await fetch(`${cleanBase}/pms/sites/allowed_sites.json?${query.toString()}`, {
        method: 'GET',
        headers,
      });

      if (res.ok) {
        const data = await res.json();
        const raw = Array.isArray(data) ? data : data.sites || data.data || [];
        if (Array.isArray(raw) && raw.length > 0) {
          return raw.map((s: any) => ({
            id: String(s.id),
            name: s.name || s.site_name || s.building_name || `Site ${s.id}`,
            organization_id: s.organization_id,
            company_id: s.company_id,
          }));
        }
      }
    } catch (e) {
      console.warn('Could not fetch from /pms/sites/allowed_sites.json', e);
    }
  }

  // 2. Fallback to /pms/sites.json
  if (cleanBase) {
    try {
      const orgId = localStorage.getItem('org_id') || localStorage.getItem('organization_id');
      const query = new URLSearchParams();
      if (token) query.set('token', token);
      if (orgId) query.set('organization_id', orgId);
      const projectCodeSites = getProjectCodeFromUrl();
      if (projectCodeSites) {
        query.set('project_code', projectCodeSites);
      } else {
        const appIdSites = getAppIdFromUrl();
        if (appIdSites) query.set('app_id', appIdSites);
      }

      const res = await fetch(`${cleanBase}/pms/sites.json?${query.toString()}`, {
        method: 'GET',
        headers,
      });

      if (res.ok) {
        const data = await res.json();
        const raw = Array.isArray(data) ? data : data.sites || data.data || [];
        if (Array.isArray(raw) && raw.length > 0) {
          return raw.map((s: any) => ({
            id: String(s.id),
            name: s.name || s.site_name || s.building_name || `Site ${s.id}`,
            organization_id: s.organization_id,
            company_id: s.company_id,
          }));
        }
      }
    } catch (e) {
      console.warn('Could not fetch from /pms/sites.json', e);
    }
  }

  // 3. Fallback to /societies/user_approved_societies.json
  if (cleanBase && token) {
    try {
      const projectCodeSocieties = getProjectCodeFromUrl();
      const appIdSocieties = projectCodeSocieties ? null : getAppIdFromUrl();
      const societiesQuery = `token=${encodeURIComponent(token)}${
        projectCodeSocieties
          ? `&project_code=${encodeURIComponent(projectCodeSocieties)}`
          : appIdSocieties
          ? `&app_id=${encodeURIComponent(appIdSocieties)}`
          : ''
      }`;
      const res = await fetch(`${cleanBase}/societies/user_approved_societies.json?${societiesQuery}`, {
        method: 'GET',
        headers,
      });

      if (res.ok) {
        const data = await res.json();
        const raw = data.user_societies || data.societies || [];
        if (Array.isArray(raw) && raw.length > 0) {
          return raw.map((s: any) => ({
            id: String(s.id_society || s.society?.id || s.id),
            name: s.society?.building_name || s.building_name || s.name || `Society ${s.id}`,
            organization_id: s.organization_id,
          }));
        }
      }
    } catch {}
  }

  // 4. Check cached societies in localStorage
  try {
    const cachedApproved = localStorage.getItem('hiSocietyApprovedSocieties');
    if (cachedApproved) {
      const parsed = JSON.parse(cachedApproved);
      if (Array.isArray(parsed) && parsed.length > 0) {
        return parsed.map((s: any) => ({
          id: String(s.id_society || s.society?.id || s.id),
          name: s.society?.building_name || s.building_name || s.name || `Society ${s.id}`,
        }));
      }
    }

    const cachedAccount = localStorage.getItem('hiSocietyAccount');
    if (cachedAccount) {
      const parsed = JSON.parse(cachedAccount);
      const rmSocieties = parsed.rm_societies || (parsed.society ? [parsed.society] : []);
      if (Array.isArray(rmSocieties) && rmSocieties.length > 0) {
        return rmSocieties.map((s: any) => ({
          id: String(s.society_id || s.id),
          name: s.building_name || s.name || `Society ${s.id}`,
        }));
      }
    }

    const cachedSites = localStorage.getItem('sites') || localStorage.getItem('allowed_sites');
    if (cachedSites) {
      const parsed = JSON.parse(cachedSites);
      const raw = Array.isArray(parsed) ? parsed : parsed.sites || [];
      if (Array.isArray(raw) && raw.length > 0) {
        return raw.map((s: any) => ({
          id: String(s.id),
          name: s.name || s.site_name || `Site ${s.id}`,
        }));
      }
    }
  } catch {}

  // 5. Default fallback to tenant projects so dashboard never fails
  return DEFAULT_RUNWAL_SITES;
}

