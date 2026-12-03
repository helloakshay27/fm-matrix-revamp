/**
 * One usage dashboard, any app: the same report as Runwal Connect / Realty for every other dashboard in this
 * app (Godrej, K Raheja, La Circle, My Piramal, Kalpataru, Artesia, Sunteck, Suncity, Hi Society, and the
 * site-wise Lockated, SmartSecure, QuikGate, Accounting). Downloads & sign-ups (Runwal only) is not part of it.
 *
 *   - one scrollable report (Traffic & Session, Adoption & Engagement, Workflow Usage), the left navigation
 *     fixed and jumping to each section
 *   - Recent activity at the top right, with a loader while its Excel download is made
 *   - the view (dates, platform, society or site, section) kept across a refresh
 *   - every people number opens the people behind it; user journeys under Workflow Usage
 *   - previous-period notes, percentages to two decimals (cut), no email / phone / site id anywhere
 *
 * Residential dashboards narrow by society (the apps that stamp it, `scope: 'society'`); commercial ones by
 * site (`scope: 'site'`); apps that stamp neither have no picker (`scope: 'none'`).
 */
import React, { useEffect, useMemo, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { PageId, DevicePlatform } from './types';
import { BM_DEFAULTS } from './data/constants';
import { loadView, presetRange, saveView } from './data/savedView';
import { DashboardProvider } from './context/DashboardContext';
import { InfoPopover } from './components/common/InfoPopover';
import { TopBar } from './components/common/TopBar';
import { SideBar } from './components/common/SideBar';
import { FilterBar } from './components/common/FilterBar';
import { PreviousPeriodNote } from './components/common/PreviousPeriodNote';
import { ReportSection, useReportNav } from './components/common/ReportSection';
import { RecentActivityButton } from './components/common/RecentActivityButton';
import { previousCoverage } from './data/previousPeriod';
import { TrafficSessionPage } from './components/pages/TrafficSessionPage';
import { AdoptionEngagementPage } from './components/pages/AdoptionEngagementPage';
import { WorkflowUsagePage } from './components/pages/WorkflowUsagePage';
import { useUserSocieties, useTrafficSession } from './hooks/useDashboardAnalytics';
import { fetchAllowedSites, type AdoptionApiPath } from './api/api';
import type { DashboardFilters, SiteLookupItem } from './api/types';
import { getToken, getUser } from '../../utils/auth';
import './styles/dashboard.css';

export interface UsageReportConfig {
  /** Saved view and theme key, e.g. "godrej". */
  key: string;
  /** This dashboard's own analytics API (ADOPTION_API). */
  apiPath: AdoptionApiPath;
  /** Top bar title and the name in the left navigation. */
  title: string;
  brandName: string;
  brandMini: string;
  brandSub: string;
  /** Which picker narrows the numbers: the user's societies, their sites, or none. */
  scope: 'society' | 'site' | 'none';
  /** Used on the web as well as phones: "All" platforms counts web visits too. */
  anyDevice?: boolean;
  /**
   * An API that answers only for given sites (FM): "All Sites" then sends every site of the user, and nothing
   * is asked for until the user's sites are known.
   */
  requireSite?: boolean;
  /** The sites to pick from (scope 'site'); the user's allowed sites by default. */
  fetchSites?: () => Promise<{ id: string | number; name: string }[]>;
  /** Anything else this app's requests need (appId, includeAnonymous, …). */
  filterExtras?: Partial<DashboardFilters>;
  adoptionSubtitle?: string;
}

const userLabel = () => {
  try {
    const u: any = getUser() || JSON.parse(localStorage.getItem('user') || 'null');
    const name = [u?.firstname, u?.lastname].filter(Boolean).join(' ') || u?.name;
    return { name: name || 'Logged-in User', role: u?.lock_role?.display_name || u?.lock_role?.name || u?.user_type || 'Analytics Admin' };
  } catch {
    return { name: 'Logged-in User', role: 'Analytics Admin' };
  }
};

function UsageReportContent({ config }: { config: UsageReportConfig }) {
  const queryClient = useQueryClient();
  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    try {
      const saved = localStorage.getItem('runwal-theme');
      if (saved === 'dark' || saved === 'light') return saved;
    } catch {}
    return typeof window !== 'undefined' && window.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  });
  const [isNavCollapsed, setIsNavCollapsed] = useState<boolean>(() => {
    try {
      return localStorage.getItem('runwal-nav') === 'collapsed';
    } catch {
      return false;
    }
  });
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    try {
      localStorage.setItem('runwal-theme', theme);
    } catch {}
  }, [theme]);
  const toggleNav = () =>
    setIsNavCollapsed((prev) => {
      try {
        localStorage.setItem('runwal-nav', !prev ? 'collapsed' : 'open');
      } catch {}
      return !prev;
    });

  // The view picked before a refresh: dates, platform, society or site, section.
  const [savedView] = useState(() => loadView(config.key));
  const report = useReportNav(savedView.page);
  const activePage: PageId = report.active;
  const [devPlatform, setDevPlatform] = useState<DevicePlatform>(savedView.dev);
  const [rangeDays, setRangeDays] = useState(savedView.range.days);
  const [rangeLabel, setRangeLabel] = useState(savedView.range.label);
  const [rangeFrom, setRangeFrom] = useState(savedView.range.from);
  const [rangeTo, setRangeTo] = useState(savedView.range.to);
  const [rangeIsCustom, setRangeIsCustom] = useState(savedView.range.custom);
  const [benchmarks, setBenchmarks] = useState<Record<string, number | null>>({ ...BM_DEFAULTS });

  // Society picker (residential): the user's Hi Society societies, "all" = every society.
  const societiesQ = useUserSocieties(config.scope === 'society');
  const societies: SiteLookupItem[] = config.scope === 'society' ? societiesQ.data || [] : [];
  const [selectedSocietyId, setSelectedSocietyId] = useState<string>(config.scope === 'society' ? savedView.societyId : 'all');
  useEffect(() => {
    if (config.scope !== 'society' || societiesQ.isLoading || selectedSocietyId === 'all') return;
    if (!societies.some((s) => s.id === selectedSocietyId)) setSelectedSocietyId('all');
  }, [config.scope, societiesQ.isLoading, societies, selectedSocietyId]);

  // Site picker (commercial): the user's sites, "all" = every site.
  const sitesQ = useQuery<SiteLookupItem[]>({
    queryKey: ['usage-report-sites', config.key],
    queryFn: async () => ((await (config.fetchSites || fetchAllowedSites)()) || []).map((s) => ({ id: String(s.id), name: s.name })),
    enabled: config.scope === 'site',
    staleTime: 10 * 60 * 1000,
    refetchOnWindowFocus: false,
  });
  const sites = config.scope === 'site' ? sitesQ.data || [] : [];
  const [selectedSiteId, setSelectedSiteId] = useState<string>(config.scope === 'site' ? savedView.siteId || 'all' : 'all');
  useEffect(() => {
    if (config.scope !== 'site' || sitesQ.isLoading || selectedSiteId === 'all') return;
    if (!sites.some((s) => s.id === selectedSiteId)) setSelectedSiteId('all');
  }, [config.scope, sitesQ.isLoading, sites, selectedSiteId]);

  useEffect(() => {
    saveView(config.key, {
      range: { days: rangeDays, label: rangeLabel, from: rangeFrom, to: rangeTo, custom: rangeIsCustom },
      dev: devPlatform,
      societyId: selectedSocietyId,
      siteId: selectedSiteId,
      segment: 'all',
      page: activePage,
    });
  }, [config.key, rangeDays, rangeLabel, rangeFrom, rangeTo, rangeIsCustom, devPlatform, selectedSocietyId, selectedSiteId, activePage]);

  const filters: DashboardFilters = useMemo(
    () => ({
      siteIds: [],
      from: rangeFrom,
      to: rangeTo,
      token: getToken() || localStorage.getItem('token') || '',
      devPlatform,
      licensedSeats: null,
      module: null,
      subModule: null,
      apiPath: config.apiPath,
      anyDevice: config.anyDevice,
      societyIds: config.scope === 'society' && selectedSocietyId !== 'all' ? [selectedSocietyId] : [],
      scopeSiteIds:
        config.scope !== 'site' ? [] : selectedSiteId !== 'all' ? [selectedSiteId] : config.requireSite ? sites.map((s) => s.id) : [],
      ...config.filterExtras,
    }),
    [rangeFrom, rangeTo, devPlatform, config, selectedSocietyId, selectedSiteId, sites]
  );

  // An API that needs sites waits for the user's sites; with none there is nothing to show.
  const sitesSettled = !config.requireSite || (sitesQ.isSuccess && sites.length > 0);
  const noSites = !!config.requireSite && sitesQ.isFetched && sites.length === 0;
  const { data: trafficData, isFetching: isTrafficFetching, isError: isTrafficError } = useTrafficSession(filters, sitesSettled);

  const [isRefreshing, setIsRefreshing] = useState(false);
  const handleRefresh = async () => {
    if (isRefreshing) return;
    setIsRefreshing(true);
    try {
      await queryClient.resetQueries({ queryKey: ['fm-adoption'] });
    } finally {
      setIsRefreshing(false);
    }
  };

  const user = useMemo(userLabel, []);

  return (
    <div className={`posthog-dashboard-root ${isNavCollapsed ? 'nav-collapsed' : ''}`} data-theme={theme}>
      <TopBar
        title={config.title}
        theme={theme}
        onToggleTheme={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
        isNavCollapsed={isNavCollapsed}
        onToggleNav={toggleNav}
        userName={user.name}
        userRole={user.role}
        userEmail=""
        orgName={config.title}
        isFetching={isTrafficFetching}
        actions={<RecentActivityButton filters={filters} sitesSettled={sitesSettled} />}
      />

      <div className="shell">
        <SideBar
          activePage={activePage}
          onSelectPage={report.goTo}
          brandName={config.brandName}
          brandMini={config.brandMini}
          brandSub={config.brandSub}
        />

        <main className="main">
          <div className="page-head">
            <h2 id="pageTitle">Usage report</h2>
          </div>

          <FilterBar
            range={rangeDays}
            rangeIsCustom={rangeIsCustom}
            rangeLabel={rangeLabel}
            rangeFrom={rangeFrom}
            rangeTo={rangeTo}
            onSetRange={(days, label) => {
              const r = presetRange(days);
              setRangeDays(days);
              setRangeLabel(label);
              setRangeFrom(r.from);
              setRangeTo(r.to);
              setRangeIsCustom(false);
            }}
            onSetCustomRange={(from, to, days, label) => {
              setRangeDays(days);
              setRangeLabel(label);
              setRangeFrom(from);
              setRangeTo(to);
              setRangeIsCustom(true);
            }}
            sites={sites}
            selectedSiteId={selectedSiteId}
            onSelectSite={setSelectedSiteId}
            isSitesLoading={sitesQ.isLoading}
            showSiteFilter={config.scope === 'site'}
            showSocietyFilter={config.scope === 'society'}
            societies={societies}
            selectedSocietyId={selectedSocietyId}
            onSelectSociety={setSelectedSocietyId}
            isSocietiesLoading={societiesQ.isLoading}
            dev={devPlatform}
            onSelectDev={setDevPlatform}
            prev
            onTogglePrev={() => {}}
            onRefresh={handleRefresh}
            isRefreshing={isRefreshing}
            recentlyOnlineCount={trafficData?.tiles?.recently_online || 0}
            isFetching={isTrafficFetching}
            isError={isTrafficError}
            generatedAt={trafficData?.meta?.generated_at}
          />

          {noSites && (
            <div className="prev-note" role="note">
              No sites were found for this login, and this dashboard counts usage per site: there is nothing to show.
            </div>
          )}

          <PreviousPeriodNote coverage={previousCoverage(trafficData)} />

          <ReportSection id="pgTraffic" mounted={report.isMounted('pgTraffic')} onSeen={report.markSeen}>
            <TrafficSessionPage
              filters={filters}
              showPrev
              benchmarks={benchmarks}
              onBenchmarkChange={(id, v) => setBenchmarks((b) => ({ ...b, [id]: v }))}
              sitesSettled={sitesSettled}
              isRefreshing={isRefreshing}
            />
          </ReportSection>

          <ReportSection id="pgAdopt" mounted={report.isMounted('pgAdopt')} onSeen={report.markSeen}>
            <AdoptionEngagementPage
              filters={filters}
              benchmarks={benchmarks}
              onBenchmarkChange={(id, v) => setBenchmarks((b) => ({ ...b, [id]: v }))}
              sitesSettled={sitesSettled}
              showPrev
              isRefreshing={isRefreshing}
              subtitle={config.adoptionSubtitle}
            />
          </ReportSection>

          <ReportSection id="pgFlows" mounted={report.isMounted('pgFlows')} onSeen={report.markSeen}>
            <WorkflowUsagePage
              filters={filters}
              benchmarks={benchmarks}
              onBenchmarkChange={(id, v) => setBenchmarks((b) => ({ ...b, [id]: v }))}
              sitesSettled={sitesSettled}
              isRefreshing={isRefreshing}
              showUserJourneys
              societies={societies}
              rangeLabel={rangeLabel}
              journeySocieties={config.scope === 'society'}
            />
          </ReportSection>
        </main>
      </div>

      <InfoPopover />
    </div>
  );
}

export const UsageReportDashboard: React.FC<{ config: UsageReportConfig }> = ({ config }) => (
  <DashboardProvider>
    <UsageReportContent config={config} />
  </DashboardProvider>
);

export default UsageReportDashboard;
