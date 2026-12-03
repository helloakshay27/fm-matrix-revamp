import React, { useState } from 'react';
import { DashboardFilters, SiteLookupItem } from '../../api/types';
import { KpiTile } from '../common/KpiTile';
import { Card } from '../common/Card';
import { ModuleNav, formatModuleName } from '../workflow/ModuleNav';
import { WorkflowFunnel } from '../workflow/WorkflowFunnel';
import { AllScreensTable, EntryScreensTable } from '../workflow/ScreensTable';
import { ErrorState } from '../common/DashboardStates';
import { UserJourneysCard } from '../workflow/UserJourneysCard';
import { FunnelSkeleton, TableSkeleton } from '../common/Skeleton';
import { pct2 } from '../../data/constants';
import { deltaText, previousCoverage } from '../../data/previousPeriod';
import {
  useModuleTree,
  useSubModuleTree,
  useWorkflowUsage,
  useTrafficSession,
} from '../../hooks/useDashboardAnalytics';

interface WorkflowUsagePageProps {
  filters: DashboardFilters;
  benchmarks: Record<string, number | null>;
  onBenchmarkChange: (id: string, value: number | null) => void;
  sitesSettled?: boolean;
  isRefreshing?: boolean;
  /** The User journeys card at the bottom (the residential dashboards), with the society names to show. */
  showUserJourneys?: boolean;
  societies?: SiteLookupItem[];
  /** The page's date range label ("Last 30 days"), shown in the journeys card. */
  rangeLabel?: string;
  /** The journeys card's Society column; false where the app stamps no society (Runwal CP, My Piramal, Kalpataru, site-wise apps). */
  journeySocieties?: boolean;
}

export const WorkflowUsagePage: React.FC<WorkflowUsagePageProps> = ({
  filters,
  benchmarks,
  onBenchmarkChange,
  sitesSettled = true,
  isRefreshing = false,
  showUserJourneys = false,
  societies = [],
  rangeLabel,
  journeySocieties = true,
}) => {

  const [selectedModule, setSelectedModule] = useState<string | null>(null);
  const [selectedSubModule, setSelectedSubModule] = useState<string | null>(null);

  const {
    data: moduleTreeData,
    isLoading: isModulesLoading,
  } = useModuleTree(filters, sitesSettled);
  const moduleHierarchy = moduleTreeData?.modules;
  const hasModuleHierarchy = !!moduleHierarchy?.length;
  const moduleList = hasModuleHierarchy ? moduleHierarchy : moduleTreeData?.tree || [];
  // null = All Modules (the per-module overview). Defaulting to the first module and its first screen
  // narrowed every first view to one screen, whose derived funnel is often empty.
  const activeModule = selectedModule;
  const selectedNode = moduleList.find((module) => (module.key ?? module.name) === activeModule);

  const {
    data: subModuleTreeData,
    isLoading: isSubModulesLoading,
  } = useSubModuleTree(filters, activeModule, sitesSettled && !hasModuleHierarchy);
  const subModuleList = hasModuleHierarchy
    ? selectedNode?.sub_modules || []
    : subModuleTreeData?.tree || [];
  // null = the whole selected module.
  const activeSubModule = selectedSubModule;

  const {
    data: wfData,
    isLoading: isWfLoading,
    isError: isWfError,
    error: wfError,
    refetch: refetchWf,
  } = useWorkflowUsage(
    filters,
    activeModule,
    activeSubModule,
    sitesSettled && (!activeModule || hasModuleHierarchy || !isSubModulesLoading)
  );

  const handleSelectModule = (moduleName: string | null) => {
    setSelectedModule(moduleName);
    setSelectedSubModule(null);
  };

  const selectedSubModuleName = subModuleList.find(
    (subModule) => (subModule.key ?? subModule.name) === activeSubModule
  )?.name;

  const isWfActiveLoading = isWfLoading || isRefreshing;
  const isModulesActiveLoading = isModulesLoading || isRefreshing;

  const kpis = wfData?.kpis;
  // What the changes vs prev compare against (the filter bar's own query, no extra request).
  const { data: trafficForCoverage } = useTrafficSession(filters, sitesSettled);
  const coverage = previousCoverage(trafficForCoverage);

  // Adoption KPI
  const fAdopt = kpis?.f_adopt?.value;
  const fAdoptDisplay =
    fAdopt != null
      ? pct2(fAdopt)
      : isWfActiveLoading
      ? '...'
      : '—';
  const fAdoptDelta = deltaText(kpis?.f_adopt?.delta_pct, coverage);

  // Completion KPI
  const fComp = kpis?.f_comp?.value;
  const fCompDisplay =
    fComp != null
      ? pct2(fComp)
      : isWfActiveLoading
      ? '...'
      : '—';
  const fCompDelta = deltaText(kpis?.f_comp?.delta_pct, coverage);

  // Biggest Step Drop
  const fStep = kpis?.f_step?.value;
  const fStepDisplay =
    fStep != null
      ? pct2(fStep)
      : isWfActiveLoading
      ? '...'
      : '—';

  // Volume KPI
  const fVol = kpis?.f_vol?.value;
  const fVolDisplay =
    fVol != null
      ? fVol.toLocaleString()
      : isWfActiveLoading
      ? '...'
      : '—';

  const funnelList = wfData?.funnel || [];
  const moduleFunnels = wfData?.module_funnels || [];
  const flowsList = wfData?.flows || [];
  const entryScreensList = wfData?.entry_screens || [];

  return (
    <section className="page on" id="pgFlows">
      <div className="section-head">
        <h2>Workflow Usage</h2>
        <span className="sd">
          Customer completion of key business workflows per module, step-by-step completion funnel, and entry screen behavior.
        </span>
      </div>

      <ModuleNav
        modules={moduleList}
        subModules={subModuleList}
        selectedModule={activeModule}
        selectedSubModule={activeSubModule}
        onSelectModule={handleSelectModule}
        onSelectSubModule={setSelectedSubModule}
        isLoading={isModulesActiveLoading}
        isSubModulesLoading={isSubModulesLoading}
      />

      {isWfError && (
        <div style={{ marginBottom: '16px' }}>
          <ErrorState
            title="Failed to load Workflow Usage metrics"
            error={wfError}
            onRetry={() => refetchWf()}
          />
        </div>
      )}

      <div className="tiles" style={{ gridTemplateColumns: 'repeat(4, 1fr)' }}>
        <KpiTile
          id="wfAdoption"
          infoKey="F1"
          label="Workflow Adoption"
          val={fAdoptDisplay}
          dir={fAdoptDelta.dir}
          delta={fAdoptDelta.text}
          raw={fAdopt != null ? (fAdopt) : undefined}
          unit="%"
          goodUp={true}
          benchmark={benchmarks.wfAdoption}
          onBenchmarkChange={onBenchmarkChange}
          isLoading={isWfActiveLoading}
        />
        <KpiTile
          id="wfCompletion"
          infoKey="F2"
          label="Completion Rate"
          val={fCompDisplay}
          dir={fCompDelta.dir}
          delta={fCompDelta.text}
          raw={fComp != null ? (fComp) : undefined}
          unit="%"
          goodUp={true}
          benchmark={benchmarks.wfCompletion}
          onBenchmarkChange={onBenchmarkChange}
          isLoading={isWfActiveLoading}
        />
        <KpiTile
          infoKey="F3"
          label="Biggest Step Drop"
          val={fStepDisplay}
          dir="dn"
          delta={null}
          sub="highest single drop-off"
          noTarget={true}
          isLoading={isWfActiveLoading}
        />
        <KpiTile
          infoKey="F4"
          label="Usage Volume"
          val={fVolDisplay}
          dir="up"
          delta="this period"
          sub="users who completed"
          noTarget={true}
          isLoading={isWfActiveLoading}
        />
      </div>

      <Card
        id="card-wfFunnel"
        infoKey="chart.funnel"
        eyebrow="Workflow funnel (real event sequence)"
        title={`${selectedSubModuleName ? formatModuleName(selectedSubModuleName) : selectedNode?.name ? formatModuleName(selectedNode.name) : activeModule ? formatModuleName(activeModule) : moduleFunnels.length > 0 ? 'All Modules' : 'All Workflows'}${wfData?.funnel_workflow ? ` · ${wfData.funnel_workflow.name}` : ''} — completion funnel`}
        purpose="Shows step-by-step completion and drop-off for the selected workflow, using real instrumented usage event sequences."
        style={{ margin: '16px 0' }}
      >
        {isWfActiveLoading ? (
          <FunnelSkeleton steps={4} />
        ) : moduleFunnels.length > 0 ? (
          <div className="tbl-wrap">
            <table className="pathtbl">
              <thead>
                <tr>
                  <th>Module</th>
                  <th className="num">Started</th>
                  <th className="num">Completed</th>
                  <th className="num">Completion</th>
                  <th className="num">Biggest Drop</th>
                </tr>
              </thead>
              <tbody>
                {moduleFunnels.map((f) => (
                  <tr key={f.key}>
                    <td className="strong">{f.name}</td>
                    <td className="num">{f.started.toLocaleString()}</td>
                    <td className="num">{f.completed.toLocaleString()}</td>
                    <td className="num">{f.completion_pct == null ? "–" : pct2(f.completion_pct)}</td>
                    <td className="num">{pct2(f.biggest_drop_pct)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <WorkflowFunnel funnel={funnelList} />
        )}
      </Card>

      <Card
        id="card-allScreens"
        infoKey="chart.screens"
        eyebrow="All screens & flows"
        title="All screens in this module"
        purpose="Every screen path inside this module with users, events, sessions and completion rate."
        style={{ marginTop: '12px' }}
      >
        {isWfActiveLoading ? (
          <TableSkeleton rows={4} cols={5} />
        ) : (
          <AllScreensTable flows={flowsList} />
        )}
      </Card>

      <Card
        id="card-entryScreens"
        infoKey="chart.entries"
        eyebrow="Top entry screens"
        title="Session entry screens"
        purpose="The first screen property seen in each session — visitors, screen views, and bounce rate."
        style={{ marginTop: '12px' }}
      >
        {isWfActiveLoading ? (
          <TableSkeleton rows={4} cols={4} />
        ) : (
          <EntryScreensTable entryScreens={entryScreensList} />
        )}
      </Card>

      {showUserJourneys && (
        <UserJourneysCard filters={filters} societies={societies} rangeLabel={rangeLabel} enabled={sitesSettled}
                          showSociety={journeySocieties} />
      )}
    </section>
  );
};
