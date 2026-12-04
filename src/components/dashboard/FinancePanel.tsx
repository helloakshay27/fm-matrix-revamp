import { useEffect, useRef, useMemo } from "react";
import { AlertTriangle, Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";
import {
  StatHeroCard,
  PieChartCard,
  BarChartCard,
  DataTableCard,
  TableBadge,
  StatListCard,
  ProgressListCard,
  type DataTableColumn,
  type TableBadgeTone,
} from "@/components/charts";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { SafetyGridSection, type SafetyGridItem } from "@/components/dashboard/SafetyGridSection";
import { ANALYTICS_PALETTE } from "@/styles/chartPalette";
import type { FinanceDashboardData } from "@/hooks/useFmDashboardData";
import { extractAiInsights, type FinanceTile, type FinanceTileOk, type FinanceTilesResponse } from "@/services/fmDashboardAPI";

// Finance module — binds the Finance API (FM_Finance_API_Documentation.md) across Overview, Procurement,
// Invoices, KPIs, GDN and Wallet. Tile endpoints are read by their `status` ("ok" vs "no_data"), never by a falsy value.
// #B8694A terra-dk, #798C5E sage, #9EC8BA teal, #CECBF6 lavender, #EDC488
// warning, #6B9BCC info, #108C72 success) — no new hex values introduced.
// Red/error tones are intentionally avoided throughout this module; the
// most-urgent tier uses the deeper terra-dk orange instead of red.

/** Small placeholder for a widget whose backing field the finance dashboard API doesn't provide (yet) or returned empty. */
export function EmptyStateCard({
  title,
  subtitle,
  message,
  className,
}: {
  title: string;
  subtitle?: string;
  message: string;
  className?: string;
}) {
  return (
    <Card className={cn("border-brand-border", className)}>
      <CardHeader className="pb-2">
        <CardTitle className="text-brand-body-3 font-semibold text-brand-text">{title}</CardTitle>
        {subtitle && <p className="text-brand-body-5 text-brand-text-light">{subtitle}</p>}
      </CardHeader>
      <CardContent>
        <p className="text-brand-body-5 text-brand-text-light">{message}</p>
      </CardContent>
    </Card>
  );
}

// --- Readers for the Finance API (FM_Finance_API_Documentation.md) ---
type FinanceRow = Record<string, unknown>;
type FinanceValue = FinanceRow | FinanceRow[] | null | undefined;

const NO_DATA_TEXT = "No data available";

function asRecord(value: FinanceValue): FinanceRow | undefined {
  return value && typeof value === "object" && !Array.isArray(value) ? (value as FinanceRow) : undefined;
}

function financeArray(value: FinanceValue): FinanceRow[] {
  if (Array.isArray(value)) return value;
  if (value && typeof value === "object") {
    for (const key of ["items", "data", "records", "top_pending_records", "invoices", "queue", "rows"]) {
      const nested = (value as FinanceRow)[key];
      if (Array.isArray(nested)) return nested as FinanceRow[];
    }
  }
  return [];
}

function toNumber(v: unknown): number | null {
  if (typeof v === "number" && Number.isFinite(v)) return v;
  if (typeof v === "string" && v.trim() !== "" && !Number.isNaN(Number(v))) return Number(v);
  return null;
}

function financeNumber(value: FinanceValue, keys: string[]): number | null {
  const rec = asRecord(value);
  if (!rec) return null;
  for (const key of keys) {
    const n = toNumber(rec[key]);
    if (n != null) return n;
  }
  return null;
}

function financeString(row: FinanceRow | undefined, keys: string[]): string | null {
  if (!row) return null;
  for (const key of keys) {
    const v = row[key];
    if (typeof v === "string" && v.trim() !== "") return v;
    if (typeof v === "number") return String(v);
  }
  return null;
}

/** The API sends plain rupee numbers — format them here (lakh / crore for large values). */
function formatInr(n: number): string {
  const abs = Math.abs(n);
  if (abs >= 1e7) return `₹${(n / 1e7).toFixed(2)} Cr`;
  if (abs >= 1e5) return `₹${(n / 1e5).toFixed(2)} L`;
  return `₹${n.toLocaleString("en-IN", { maximumFractionDigits: 0 })}`;
}

const formatCount = (n: number) => n.toLocaleString("en-IN");
const formatPercent = (n: number) => `${Number(n.toFixed(1))}%`;

function formatDate(raw: string | null): string {
  if (!raw) return "—";
  const d = new Date(raw);
  return Number.isNaN(d.getTime()) ? raw : d.toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" });
}

// --- Tile helpers: branch on `status`, never on a falsy value (a real 0 is "ok") ---
const getTile = (res: FinanceTilesResponse | null | undefined, name: string): FinanceTile | undefined => res?.tiles?.[name];
const isOk = (t: FinanceTile | undefined): t is FinanceTileOk => t?.status === "ok";
const tileNumber = (t: FinanceTile | undefined): number | null => (isOk(t) ? toNumber(t.value) : null);
const tileRec = (t: FinanceTile | undefined): FinanceRow | undefined => (isOk(t) ? (t as unknown as FinanceRow) : undefined);
const tileMessage = (t: FinanceTile | undefined): string =>
  t && t.status === "no_data" && t.message ? t.message : NO_DATA_TEXT;

/** Value + subtitle for a hero card backed by one tile. */
function heroFromTile(
  t: FinanceTile | undefined,
  loading: boolean,
  format: (n: number) => string,
  subtitle: string
): { value: string; subtitle: string } {
  const n = tileNumber(t);
  if (n != null) return { value: format(n), subtitle };
  if (!t && loading) return { value: "Loading…", subtitle };
  return { value: "—", subtitle: tileMessage(t) };
}

// Same ANALYTICS_PALETTE indices Maintenance's own age-tier bars draw from.
const INVOICE_AGEING_COLORS = [ANALYTICS_PALETTE[2], ANALYTICS_PALETTE[4], ANALYTICS_PALETTE[0], ANALYTICS_PALETTE[1]];
const BUCKET_LABELS: Record<string, string> = {
  "<30": "< 30 days",
  "30-60": "30–60 days",
  "60-90": "60–90 days",
  ">90": "> 90 days",
};

interface KpiStatusRow {
  kpi: string;
  status: string;
  tone: TableBadgeTone;
}

const KPI_STATUS_COLUMNS: DataTableColumn<KpiStatusRow>[] = [
  { key: "kpi", header: "KPI", render: (row) => row.kpi },
  { key: "status", header: "Status", render: (row) => <TableBadge tone={row.tone}>{row.status}</TableBadge> },
];

interface ApprovalQueueRow {
  id: string;
  type: "GRN" | "Material PR";
  supplier: string;
  amount: number | null;
  createdAt: string | null;
}

const APPROVAL_TYPE_STYLE: Record<ApprovalQueueRow["type"], React.CSSProperties> = {
  GRN: { backgroundColor: "#6B9BCC20", color: "#2a5f8f" },
  "Material PR": { backgroundColor: "#798C5E20", color: "#798C5E" },
};

function approvalRows(queue: FinanceRow | undefined): ApprovalQueueRow[] {
  const toRow = (type: ApprovalQueueRow["type"]) => (row: FinanceRow, idx: number): ApprovalQueueRow => ({
    id: financeString(row, ["reference", "id"]) ?? `${type} ${idx + 1}`,
    type,
    supplier: financeString(row, ["supplier_name", "supplier", "vendor_name"]) ?? "—",
    amount: toNumber(row["amount"]),
    createdAt: financeString(row, ["created_at", "date"]),
  });
  const grns = Array.isArray(queue?.pending_grns) ? (queue!.pending_grns as FinanceRow[]).map(toRow("GRN")) : [];
  const prs = Array.isArray(queue?.pending_material_prs)
    ? (queue!.pending_material_prs as FinanceRow[]).map(toRow("Material PR"))
    : [];
  return [...grns, ...prs].sort((a, b) => (a.createdAt ?? "").localeCompare(b.createdAt ?? ""));
}

interface PendingFinancialRecordRow {
  key: string;
  source: string;
  id: string;
  reference: string;
  name: string;
  status: string;
  date: string;
  amount: string;
  daysPending: string;
}

function financeTopPendingRow(row: FinanceRow, idx: number): PendingFinancialRecordRow {
  const source = financeString(row, ["source", "type"]) ?? "—";
  const id = financeString(row, ["id"]) ?? String(idx + 1);
  const amount = toNumber(row["amount"]);
  const days = toNumber(row["days_pending"]);
  return {
    key: `${source}-${id}-${idx}`,
    source,
    id,
    reference: financeString(row, ["reference", "reference_number", "ref_no"]) ?? "—",
    name: financeString(row, ["name", "supplier_name", "supplier"]) ?? "—",
    status: financeString(row, ["status"]) ?? "Pending",
    date: formatDate(financeString(row, ["date", "created_at"])),
    amount: amount != null ? formatInr(amount) : "—",
    daysPending: days != null ? `${days}d` : "—",
  };
}

const PENDING_FINANCIAL_RECORD_COLUMNS: DataTableColumn<PendingFinancialRecordRow>[] = [
  { key: "source", header: "Source", render: (row) => row.source },
  { key: "id", header: "ID", render: (row) => <span className="font-semibold text-brand-text">{row.id}</span> },
  { key: "reference", header: "Reference", render: (row) => row.reference },
  { key: "name", header: "Name", render: (row) => row.name },
  { key: "status", header: "Status", render: (row) => <TableBadge tone="amber">{row.status}</TableBadge> },
  { key: "date", header: "Date", render: (row) => row.date },
  { key: "amount", header: "Amount", render: (row) => row.amount },
  { key: "daysPending", header: "Days Pending", render: (row) => row.daysPending },
];

interface FinancePanelProps {
  activeSection: string;
  /** Live data for the Finance endpoints — null until loaded or if the dashboard's site scope isn't resolved yet. */
  data?: FinanceDashboardData | null;
  loading?: boolean;
  /** When set, renders only the cards the user has saved to My Dashboard, across all sections. */
  visibleKeys?: Set<string>;
}

export function FinancePanel({ activeSection, data, loading = false, visibleKeys }: FinancePanelProps) {
  const sectionRefs = useRef<Record<string, HTMLDivElement | null>>({});

  useEffect(() => {
    const el = sectionRefs.current[activeSection];
    el?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, [activeSection]);

  const show = (id: string) => !activeSection || !!visibleKeys || activeSection === id;
  const registerRef = (key: string) => (el: HTMLDivElement | null) => {
    sectionRefs.current[key] = el;
  };

  // --- Plain endpoints ---
  const overdue = asRecord(data?.overdueInvoices);
  const over90Count = financeNumber(overdue, ["total_overdue_count"]);
  const overdueAllAges = financeNumber(overdue, ["total_overdue_all_ages", "total_overdue_count"]);
  const overdueInvoiceRows = financeArray(overdue?.invoices as FinanceValue);

  const approvalQueue = asRecord(data?.approvalQueue);
  const approvalPending = financeNumber(approvalQueue, ["pending_count"]);
  const approvalQueueRows = useMemo(() => approvalRows(approvalQueue), [approvalQueue]);

  const draftPrsCount = financeNumber(data?.draftPrs, ["blank_status_count", "draft_count", "total", "count", "draft_prs_count"]);
  const draftPrsOldest = financeString(asRecord(data?.draftPrs), ["oldest_date", "oldest_created_at", "oldest_pr_date"]);

  const pendingValueRec = asRecord(data?.pendingValue);
  const pendingValueAmount = financeNumber(pendingValueRec, ["total_value", "total_amount", "value", "amount", "pending_value"]);
  const pendingValueCount = financeNumber(pendingValueRec, ["blank_status_count", "count", "total"]);

  const prSrRow = asRecord(data?.prSrSplit);
  const materialPrCount = financeNumber(prSrRow, ["material_pr_count"]);
  const serviceReqCount = financeNumber(prSrRow, ["service_pr_count", "service_requisition_count"]);

  const topPendingRows = useMemo(() => financeArray(data?.topPendingRecords).map(financeTopPendingRow), [data?.topPendingRecords]);

  // --- Tile endpoints ---
  const kpi = (name: string) => getTile(data?.kpiTiles, name);
  const extras = (name: string) => getTile(data?.procurementExtras, name);
  const gdn = (name: string) => getTile(data?.gdnOverview, name);
  const wallet = (name: string) => getTile(data?.walletOverview, name);

  const blockedGrnsTile = extras("blocked_grns");
  const blockedGrns = tileNumber(blockedGrnsTile);
  const totalGrns = toNumber(tileRec(blockedGrnsTile)?.total_grns);

  // Procurement pipeline: Material PR lane from procurement_pipeline, Service PR lane from the extras tile.
  const pipelineConversionTile = extras("pipeline_conversion");
  const pipelineStages = (() => {
    const stages = tileRec(pipelineConversionTile)?.stages;
    return Array.isArray(stages) ? (stages as FinanceRow[]) : [];
  })();
  const stageCount = (name: string) => toNumber(pipelineStages.find((s) => s.stage === name)?.count);
  const pipelineRec = asRecord(data?.procurementPipeline);
  const materialLaneRec = asRecord((pipelineRec?.material_pr ?? pipelineRec?.material_pr_to_po) as FinanceValue) ?? pipelineRec;
  const lane = (rec: FinanceRow | undefined, fallback?: { requested: number | null; approved: number | null }) => {
    const requested = financeNumber(rec, ["requested", "total"]) ?? fallback?.requested ?? null;
    const approved = financeNumber(rec, ["approved"]) ?? fallback?.approved ?? null;
    const pending = financeNumber(rec, ["pending"]);
    const rejected = financeNumber(rec, ["rejected"]);
    if (requested == null && approved == null && pending == null && rejected == null) return null;
    return { Requested: requested ?? 0, Approved: approved ?? 0, Pending: pending ?? 0, Rejected: rejected ?? 0 };
  };
  const materialLane = lane(materialLaneRec, { requested: stageCount("Requested"), approved: stageCount("Approved") });
  const serviceLane = lane(tileRec(extras("service_pr_lane")));
  const pipelineData = [
    materialLane ? { stage: "Material PR → PO", ...materialLane } : null,
    serviceLane ? { stage: "Service PR → WO", ...serviceLane } : null,
  ].filter((r): r is NonNullable<typeof r> => r !== null);
  const pipelineInsight = (() => {
    const conv = tileRec(pipelineConversionTile)?.conversions;
    if (!Array.isArray(conv) || conv.length === 0) return undefined;
    return (conv as FinanceRow[])
      .map((c) => `${c.from} → ${c.to}: ${toNumber(c.percent) != null ? formatPercent(toNumber(c.percent)!) : "—"}`)
      .join("  ·  ");
  })();

  const vendorTile = extras("vendor_concentration");
  const vendorRisk = (() => {
    const rec = tileRec(vendorTile);
    const rows = Array.isArray(rec?.rows) ? (rec!.rows as FinanceRow[]) : [];
    if (!rows.length) return { data: [] as { name: string; value: number }[], total: null as number | null };
    const seen = new Map<string, number>();
    const data = rows.map((r) => {
      const base = financeString(r, ["supplier"]) ?? "Unknown";
      const n = (seen.get(base) ?? 0) + 1;
      seen.set(base, n);
      return { name: n > 1 ? `${base} (${n})` : base, value: toNumber(r.percent) ?? 0 };
    });
    const others = toNumber(rec?.others_percent);
    if (others && others > 0) data.push({ name: "Others", value: others });
    return { data, total: toNumber(rec?.total_queue_amount) };
  })();

  const byDeptTile = extras("requisitions_by_department");
  const bySite = (() => {
    const rec = tileRec(byDeptTile);
    const siteBlock = asRecord(rec?.by_site as FinanceValue);
    if (!siteBlock || siteBlock.status !== "ok") return [];
    const rows = Array.isArray(siteBlock.rows) ? (siteBlock.rows as FinanceRow[]) : [];
    const grand = rows.reduce((sum, r) => sum + (toNumber(r.total) ?? 0), 0) || 1;
    return rows.map((r) => {
      const total = toNumber(r.total) ?? 0;
      return {
        label: financeString(r, ["site"]) ?? "Unknown site",
        value: `${total} (${toNumber(r.material_pr) ?? 0} PR · ${toNumber(r.service_pr) ?? 0} SR)`,
        percent: Math.round((total / grand) * 100),
      };
    });
  })();

  const ageingData = useMemo(() => {
    const raw = Array.isArray(overdue?.ageing_buckets) ? (overdue!.ageing_buckets as FinanceRow[]) : [];
    if (!raw.length) return [];
    const total = raw.reduce((sum, b) => sum + (toNumber(b.count) ?? 0), 0);
    if (total === 0) return [];
    return raw.map((b, idx) => {
      const key = String(b.bucket);
      const count = toNumber(b.count) ?? 0;
      return {
        bucket: `${key.replace("-", "–")}d`,
        label: BUCKET_LABELS[key] ?? key,
        count,
        percent: Math.round((count / total) * 100),
        color: INVOICE_AGEING_COLORS[idx % INVOICE_AGEING_COLORS.length],
      };
    });
  }, [overdue]);

  // --- AI insights (loaded once per site selection, in the background) ---
  const financeAlertsAi = extractAiInsights(data?.financeAlertsInsight);
  const financialIntelligenceAi = extractAiInsights(data?.financialIntelligenceInsight);
  const billInformationAi = extractAiInsights(data?.billInformationInsight);
  const overdueInvoicesAi = extractAiInsights(data?.overdueInvoicesInsight);
  const approvalQueueAi = extractAiInsights(data?.approvalQueueInsight);
  const poWoGrnSesAi = extractAiInsights(data?.poWoGrnSesInsight);

  const financeAlertChips = [
    over90Count != null ? `${formatCount(over90Count)} Invoices >90 Days` : null,
    blockedGrns != null ? `${formatCount(blockedGrns)} Blocked GRNs` : null,
    approvalPending != null ? `${formatCount(approvalPending)} Pending Approvals` : null,
    // No API exists for these two yet (doc §6.1) — shown honestly rather than invented.
    `Utility Bills Pending: ${NO_DATA_TEXT}`,
    `WO / Service PR API Errors: ${NO_DATA_TEXT}`,
  ].filter((c): c is string => c !== null);

  // --- Overview ---
  const approvalsHero = {
    value: approvalPending != null ? formatCount(approvalPending) : loading ? "Loading…" : "—",
    subtitle: approvalPending != null ? "GRN + Material PR · Your queue" : NO_DATA_TEXT,
  };
  const overdueHero = {
    value: overdueAllAges != null ? formatCount(overdueAllAges) : loading ? "Loading…" : "—",
    subtitle:
      overdueAllAges != null
        ? `${formatCount(over90Count ?? 0)} over 90 days · Immediate action`
        : NO_DATA_TEXT,
  };
  const draftHero = {
    value: draftPrsCount != null ? formatCount(draftPrsCount) : loading ? "Loading…" : "—",
    subtitle:
      draftPrsCount == null ? NO_DATA_TEXT : draftPrsOldest ? `Not submitted · Oldest: ${formatDate(draftPrsOldest)}` : "Not submitted",
  };
  const blockedHero = heroFromTile(
    blockedGrnsTile,
    loading,
    formatCount,
    totalGrns != null ? `of ${formatCount(totalGrns)} GRNs · awaiting approval` : "Awaiting approval"
  );

  const overviewItems: SafetyGridItem[] = [
    {
      key: "fin-pending-approvals",
      layout: { x: 0, y: 0, w: 3, h: 3, minW: 2, minH: 3 },
      content: (
        <StatHeroCard tone="purple" label="Pending Approvals" value={approvalsHero.value} accent="error" subtitle={approvalsHero.subtitle} className="h-full" />
      ),
    },
    {
      key: "fin-overdue-invoices",
      layout: { x: 3, y: 0, w: 3, h: 3, minW: 2, minH: 3 },
      content: (
        <StatHeroCard tone="teal" label="Overdue Invoices" value={overdueHero.value} accent="error" subtitle={overdueHero.subtitle} className="h-full" />
      ),
    },
    {
      key: "fin-draft-prs",
      layout: { x: 6, y: 0, w: 3, h: 3, minW: 2, minH: 3 },
      content: (
        <StatHeroCard tone="peach" label="Draft PRs" value={draftHero.value} accent="warning" subtitle={draftHero.subtitle} className="h-full" />
      ),
    },
    {
      key: "fin-blocked-grns",
      layout: { x: 9, y: 0, w: 3, h: 3, minW: 2, minH: 3 },
      content: (
        <StatHeroCard tone="blue" label="Blocked GRNs" value={blockedHero.value} accent="warning" subtitle={blockedHero.subtitle} className="h-full" />
      ),
    },
    ...(financialIntelligenceAi.headline || financialIntelligenceAi.items.length
      ? [
          {
            key: "fin-financial-intelligence",
            layout: { x: 0, y: 3, w: 12, h: 2, minW: 6, minH: 2, isResizable: false, isDraggable: false },
            content: (
              <div className="flex items-center gap-2 rounded-lg border border-brand bg-brand-light px-3 py-2 text-brand-body-5 text-brand-text h-full">
                <span className="flex-shrink-0">✨</span>
                <span>
                  <strong className="font-semibold">AI Insight — Financial Intelligence:</strong>{" "}
                  {financialIntelligenceAi.items[0] ?? financialIntelligenceAi.headline}
                </span>
              </div>
            ),
          },
        ]
      : []),
  ];

  // --- Procurement ---
  const pendingValueHero = (() => {
    if (pendingValueAmount != null)
      return {
        value: formatInr(pendingValueAmount),
        subtitle: pendingValueCount != null ? `${formatCount(pendingValueCount)} pending requisitions` : "Total pending requisition value",
      };
    return { value: loading ? "Loading…" : "—", subtitle: NO_DATA_TEXT };
  })();
  const budgetHero = heroFromTile(kpi("budget_utilization"), loading, formatPercent, "Of allocated procurement budget");
  const procScoreHero = heroFromTile(kpi("procurement_score"), loading, (n) => `${n}/100`, "Composite procurement performance score");

  const procurementItems: SafetyGridItem[] = [
    {
      key: "fin-proc-pipeline",
      layout: { x: 0, y: 0, w: 6, h: 7, minW: 4, minH: 5 },
      content:
        pipelineData.length > 0 ? (
          <BarChartCard
            title="Procurement Pipeline"
            subtitle="Material PR → PO  |  Service PR → WO · where is it stuck?"
            data={pipelineData}
            categoryKey="stage"
            orientation="horizontal"
            stacked
            series={[
              { dataKey: "Requested", name: "Requested" },
              { dataKey: "Approved", name: "Approved" },
              { dataKey: "Pending", name: "Pending" },
              { dataKey: "Rejected", name: "Rejected" },
            ]}
            insight={pipelineInsight}
            insightVariant="plain"
            className="h-full"
          />
        ) : (
          <EmptyStateCard
            title="Procurement Pipeline"
            subtitle="Material PR → PO  |  Service PR → WO"
            message={loading ? "Loading…" : NO_DATA_TEXT}
            className="h-full"
          />
        ),
    },
    {
      key: "fin-vendor-risk",
      layout: { x: 6, y: 0, w: 6, h: 7, minW: 4, minH: 5 },
      content:
        vendorRisk.data.length > 0 ? (
          <PieChartCard
            title="Vendor Payment Concentration Risk"
            subtitle="Share of pending spend by vendor"
            data={vendorRisk.data}
            centerLabel={vendorRisk.total != null ? formatInr(vendorRisk.total) : undefined}
            showInfoIcon
            className="h-full"
          />
        ) : (
          <EmptyStateCard
            title="Vendor Payment Concentration Risk"
            subtitle="Share of pending spend by vendor"
            message={loading ? "Loading…" : tileMessage(vendorTile)}
            className="h-full"
          />
        ),
    },
    {
      key: "fin-pr-sr-split",
      layout: { x: 0, y: 7, w: 3, h: 3, minW: 2, minH: 3 },
      content: (
        <StatHeroCard
          tone="purple"
          label="PR vs SR Split"
          value={
            materialPrCount != null && serviceReqCount != null
              ? `${formatCount(materialPrCount)} / ${formatCount(serviceReqCount)}`
              : loading
                ? "Loading…"
                : "—"
          }
          accent="neutral"
          subtitle={materialPrCount != null ? "Material PR vs Service PR" : NO_DATA_TEXT}
          className="h-full"
        />
      ),
    },
    {
      key: "fin-pending-value",
      layout: { x: 3, y: 7, w: 3, h: 3, minW: 2, minH: 3 },
      content: (
        <StatHeroCard tone="teal" label="Pending Requisition Value" value={pendingValueHero.value} accent="warning" subtitle={pendingValueHero.subtitle} className="h-full" />
      ),
    },
    {
      key: "fin-budget-util",
      layout: { x: 6, y: 7, w: 3, h: 3, minW: 2, minH: 3 },
      content: (
        <StatHeroCard tone="peach" label="Budget Utilization %" value={budgetHero.value} accent="neutral" subtitle={budgetHero.subtitle} className="h-full" />
      ),
    },
    {
      key: "fin-procurement-score",
      layout: { x: 9, y: 7, w: 3, h: 3, minW: 2, minH: 3 },
      content: (
        <StatHeroCard tone="blue" label="⭐ Procurement Efficiency Score" value={procScoreHero.value} accent="neutral" subtitle={procScoreHero.subtitle} className="h-full" />
      ),
    },
    {
      key: "fin-requisitions-by-dept",
      layout: { x: 0, y: 10, w: 12, h: 5, minW: 6, minH: 4 },
      content:
        bySite.length > 0 ? (
          <ProgressListCard
            title="Requisitions by Department / Site"
            subtitle="Where procurement demand is concentrated (by site)"
            sections={[{ rows: bySite }]}
            footnote={`Department-wise split: ${NO_DATA_TEXT.toLowerCase()}`}
            className="h-full"
          />
        ) : (
          <EmptyStateCard
            title="Requisitions by Department / Site"
            subtitle="Procurement demand distribution"
            message={loading ? "Loading…" : tileMessage(byDeptTile)}
            className="h-full"
          />
        ),
    },
    {
      key: "fin-po-wo-status",
      layout: { x: 0, y: 15, w: 12, h: 7, minW: 6, minH: 5 },
      content: (() => {
        const metricsTile = extras("po_wo_grn_ses_metrics");
        const metricStatus = isOk(metricsTile) ? "Available" : tileMessage(metricsTile);
        const metricTone: TableBadgeTone = isOk(metricsTile) ? "green" : "grey";
        const rows: KpiStatusRow[] = [
          { kpi: "PO/WO Completion Rate, Avg Processing Time", status: metricStatus, tone: metricTone },
          { kpi: "Vendor/Team Performance, SLA Compliance %", status: metricStatus, tone: metricTone },
          { kpi: "Goods vs Service Receipt Ratio, Vendor Fulfillment", status: metricStatus, tone: metricTone },
          {
            kpi: "GRN Pending / Blocked count",
            status:
              blockedGrns != null
                ? `${formatCount(blockedGrns)}${totalGrns != null ? ` of ${formatCount(totalGrns)}` : ""} GRNs blocked`
                : NO_DATA_TEXT,
            tone: blockedGrns ? "amber" : "grey",
          },
        ];
        return (
          <DataTableCard
            title="PO/WO & GRN/SES metrics"
            subtitle="Metrics appear here as soon as their data source is connected"
            columns={KPI_STATUS_COLUMNS}
            data={rows}
            getRowKey={(row) => row.kpi}
            insight={poWoGrnSesAi.items[0]}
            className="h-full no-drag"
          />
        );
      })(),
    },
  ];

  // --- Invoices ---
  const invoicesItems: SafetyGridItem[] = [
    {
      key: "fin-invoice-ageing",
      layout: { x: 0, y: 0, w: 6, h: 6, minW: 4, minH: 4 },
      content:
        ageingData.length > 0 ? (
          <BarChartCard
            title="Invoice Ageing"
            subtitle="Days outstanding — overdue distribution"
            data={ageingData}
            categoryKey="bucket"
            series={[{ dataKey: "count", name: "Invoices" }]}
            categoryColors={INVOICE_AGEING_COLORS}
            showInfoIcon
            className="h-full"
          />
        ) : (
          <EmptyStateCard
            title="Invoice Ageing"
            subtitle="Days outstanding"
            message={loading ? "Loading…" : "No overdue invoices."}
            className="h-full"
          />
        ),
    },
    {
      key: "fin-invoice-ageing-summary",
      layout: { x: 6, y: 0, w: 6, h: 6, minW: 4, minH: 4 },
      content:
        ageingData.length > 0 ? (
          <ProgressListCard
            title="Invoice Ageing Summary"
            subtitle="Overdue breakdown · escalation status"
            sections={[
              {
                rows: ageingData.map((item) => ({
                  label: item.label,
                  value: formatCount(item.count),
                  percent: item.percent,
                  color: item.color,
                })),
              },
            ]}
            className="h-full"
          />
        ) : (
          <EmptyStateCard
            title="Invoice Ageing Summary"
            subtitle="Overdue breakdown"
            message={loading ? "Loading…" : "No overdue invoices."}
            className="h-full"
          />
        ),
    },
    {
      key: "fin-invoices-over-90",
      layout: { x: 0, y: 6, w: 12, h: 4, minW: 6, minH: 3 },
      content:
        overdueInvoiceRows.length > 0 ? (
          <StatListCard
            title="Invoices over 90 days — named"
            subtitle={`${formatCount(over90Count ?? overdueInvoiceRows.length)} invoices · showing the ${overdueInvoiceRows.length} oldest`}
            rows={overdueInvoiceRows.map((row, idx) => {
              const amount = toNumber(row.total_amount);
              const days = toNumber(row.days_overdue);
              return {
                label: `${financeString(row, ["invoice_number", "id"]) ?? `#${idx + 1}`} · ${financeString(row, ["name_on_bill"]) ?? "Unknown"}${amount != null ? ` · ${formatInr(amount)}` : ""}`,
                badge: { tone: "terra" as const, label: days != null ? `${formatCount(days)} days` : "Overdue" },
              };
            })}
            maxRows={8}
            note={overdueInvoicesAi.items[0]}
            className="h-full"
          />
        ) : (
          <EmptyStateCard
            title="Invoices over 90 days — named"
            subtitle="Overdue invoices"
            message={loading ? "Loading…" : "No invoices over 90 days."}
            className="h-full"
          />
        ),
    },
    {
      key: "fin-approval-queue",
      layout: { x: 0, y: 10, w: 12, h: 7, minW: 6, minH: 5 },
      content: (
        <Card className="border-brand-border h-full overflow-auto">
          <CardHeader className="pb-2">
            <CardTitle className="text-brand-body-3 font-semibold text-brand-text">Your Approval Queue</CardTitle>
            <p className="text-brand-body-5 text-brand-text-light">
              {approvalQueue
                ? `${formatCount(approvalPending ?? 0)} pending · ${formatCount(financeNumber(approvalQueue, ["approved_count"]) ?? 0)} approved · ${formatCount(financeNumber(approvalQueue, ["rejected_count"]) ?? 0)} rejected`
                : "Items waiting on you — act today"}
            </p>
          </CardHeader>
          <CardContent>
            {approvalQueueRows.length ? (
              <div className="no-drag max-h-[320px] space-y-2 overflow-y-auto pr-1">
                {approvalQueueRows.map((row, idx) => (
                  <div key={`${row.type}-${row.id}-${idx}`} className="flex items-center gap-3 rounded-lg border border-brand-border px-3 py-2">
                    <span className="flex-shrink-0 rounded-full px-2.5 py-1 text-[10px] font-semibold" style={APPROVAL_TYPE_STYLE[row.type]}>
                      {row.type}
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="text-brand-body-4 font-semibold text-brand-text">{row.id}</div>
                      <div className="truncate text-brand-body-5 text-brand-text-light">{row.supplier}</div>
                    </div>
                    <div className="flex-shrink-0 text-right">
                      <div className="text-brand-body-5 font-semibold text-brand-text">{row.amount != null ? formatInr(row.amount) : "—"}</div>
                      <div className="text-brand-caption text-brand-text-light">{formatDate(row.createdAt)}</div>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-brand-body-5 text-brand-text-light">{loading ? "Loading…" : "Nothing waiting in your approval queue."}</p>
            )}
            {approvalQueueAi.items[0] && (
              <p className="text-brand-body-5 text-brand-text-light leading-relaxed mt-3">{approvalQueueAi.items[0]}</p>
            )}
          </CardContent>
        </Card>
      ),
    },
    {
      key: "fin-pending-financial-records",
      layout: { x: 0, y: 17, w: 12, h: 6, minW: 6, minH: 4 },
      content:
        topPendingRows.length > 0 ? (
          <DataTableCard
            title="Top Pending Financial Records"
            subtitle="Pending status only · Sorted by oldest first"
            columns={PENDING_FINANCIAL_RECORD_COLUMNS}
            data={topPendingRows}
            getRowKey={(row) => row.key}
            className="h-full no-drag"
          />
        ) : (
          <EmptyStateCard
            title="Top Pending Financial Records"
            subtitle="Pending status only · Sorted by oldest first"
            message={loading ? "Loading…" : "No pending financial records."}
            className="h-full no-drag"
          />
        ),
    },
  ];

  // --- KPIs ---
  const spendPeriod = asRecord(data?.kpiTiles?.spend_period as FinanceValue);
  const spendPeriodLabel =
    spendPeriod && spendPeriod.from_date && spendPeriod.to_date
      ? `${formatDate(String(spendPeriod.from_date))} – ${formatDate(String(spendPeriod.to_date))}`
      : "Selected period";
  const opexTile = kpi("monthly_opex");
  const opexHero = heroFromTile(opexTile, loading, formatInr, spendPeriodLabel);
  const capexHero = heroFromTile(kpi("annual_capex"), loading, formatInr, "FY allocation");
  const pendingInvTile = kpi("pending_invoices");
  const pendingInvHero = heroFromTile(
    pendingInvTile,
    loading,
    formatCount,
    typeof tileRec(pendingInvTile)?.site_scope_note === "string" ? String(tileRec(pendingInvTile)?.site_scope_note) : "All invoices · not site-specific"
  );
  const utilityHero = heroFromTile(kpi("utility_cost"), loading, formatInr, "Electricity + DG this month");
  const vendorDueTile = kpi("vendor_payments_due");
  const approvedPoCount = toNumber(tileRec(vendorDueTile)?.approved_po_count);
  const vendorDueHero = heroFromTile(
    vendorDueTile,
    loading,
    formatInr,
    approvedPoCount != null ? `${formatCount(approvedPoCount)} approved POs` : "Outstanding to vendors"
  );
  const procSpendHero = heroFromTile(kpi("procurement_spend"), loading, formatInr, spendPeriodLabel);
  const savingsHero = heroFromTile(kpi("cost_savings"), loading, formatInr, "Realised procurement savings");
  const riskHero = heroFromTile(kpi("financial_risk_score"), loading, (n) => `${n}/100`, "Composite financial risk");
  const driversTile = kpi("financial_risk_drivers");
  const opexSeries = (() => {
    const series = asRecord(tileRec(opexTile)?.series as FinanceValue);
    const labels = Array.isArray(series?.labels) ? (series!.labels as string[]) : [];
    const values = Array.isArray(series?.values) ? (series!.values as number[]) : [];
    return labels.map((month, i) => ({ month, spend: toNumber(values[i]) ?? 0 }));
  })();

  const kpisItems: SafetyGridItem[] = [
    { key: "fin-opex", layout: { x: 0, y: 0, w: 3, h: 3, minW: 2, minH: 3 }, content: <StatHeroCard tone="purple" label="Monthly OPEX" value={opexHero.value} accent="neutral" subtitle={opexHero.subtitle} className="h-full" /> },
    { key: "fin-capex", layout: { x: 3, y: 0, w: 3, h: 3, minW: 2, minH: 3 }, content: <StatHeroCard tone="teal" label="Annual CAPEX" value={capexHero.value} accent="neutral" subtitle={capexHero.subtitle} className="h-full" /> },
    { key: "fin-budget-utilization", layout: { x: 6, y: 0, w: 3, h: 3, minW: 2, minH: 3 }, content: <StatHeroCard tone="peach" label="Budget Utilization" value={budgetHero.value} accent="neutral" subtitle={budgetHero.subtitle} className="h-full" /> },
    { key: "fin-pending-invoices", layout: { x: 9, y: 0, w: 3, h: 3, minW: 2, minH: 3 }, content: <StatHeroCard tone="blue" label="Pending Invoices" value={pendingInvHero.value} accent="error" subtitle={pendingInvHero.subtitle} className="h-full" /> },
    { key: "fin-utility-cost", layout: { x: 0, y: 3, w: 3, h: 3, minW: 2, minH: 3 }, content: <StatHeroCard tone="purple" label="Utility Cost" value={utilityHero.value} accent="warning" subtitle={utilityHero.subtitle} className="h-full" /> },
    { key: "fin-vendor-payments-due", layout: { x: 3, y: 3, w: 3, h: 3, minW: 2, minH: 3 }, content: <StatHeroCard tone="teal" label="Vendor Payments Due" value={vendorDueHero.value} accent="warning" subtitle={vendorDueHero.subtitle} className="h-full" /> },
    { key: "fin-procurement-spend", layout: { x: 6, y: 3, w: 3, h: 3, minW: 2, minH: 3 }, content: <StatHeroCard tone="peach" label="Procurement Spend" value={procSpendHero.value} accent="neutral" subtitle={procSpendHero.subtitle} className="h-full" /> },
    { key: "fin-cost-savings", layout: { x: 9, y: 3, w: 3, h: 3, minW: 2, minH: 3 }, content: <StatHeroCard tone="blue" label="Cost Savings" value={savingsHero.value} accent="neutral" subtitle={savingsHero.subtitle} className="h-full" /> },
    { key: "fin-risk-score", layout: { x: 0, y: 6, w: 4, h: 3, minW: 2, minH: 3 }, content: <StatHeroCard tone="purple" label="Financial Risk Score" value={riskHero.value} accent="warning" subtitle={riskHero.subtitle} className="h-full" /> },
    {
      key: "fin-risk-drivers",
      layout: { x: 4, y: 6, w: 4, h: 3, minW: 2, minH: 3 },
      content: <StatHeroCard tone="teal" label="What is driving the risk score" value="—" accent="neutral" subtitle={isOk(driversTile) ? "See drivers" : tileMessage(driversTile)} className="h-full" />,
    },
    {
      key: "fin-approval-backlog",
      layout: { x: 8, y: 6, w: 4, h: 3, minW: 2, minH: 3 },
      content: (
        <StatHeroCard
          tone="peach"
          label="Financial Approval Backlog"
          value={approvalPending != null ? formatCount(approvalPending) : loading ? "Loading…" : "—"}
          accent="warning"
          subtitle={approvalPending != null ? "Pending approvals in queue" : NO_DATA_TEXT}
          className="h-full"
        />
      ),
    },
    ...(opexSeries.length > 1
      ? [
          {
            key: "fin-opex-trend",
            layout: { x: 0, y: 9, w: 12, h: 6, minW: 6, minH: 4 },
            content: (
              <BarChartCard
                title="Monthly OPEX trend"
                subtitle={`Procurement spend per month · ${spendPeriodLabel}`}
                data={opexSeries}
                categoryKey="month"
                series={[{ dataKey: "spend", name: "Spend (₹)" }]}
                className="h-full"
              />
            ),
          },
        ]
      : []),
  ];

  // --- GDN ---
  const gdnHero = (name: string, subtitle: string) => heroFromTile(gdn(name), loading, formatCount, subtitle);
  const gdnDispatched = gdnHero("dispatched", "Goods dispatched from site");
  const gdnApproved = gdnHero("approved", "GDN approved by SI");
  const gdnPending = gdnHero("pending", "Awaiting approval");
  const gdnRejected = gdnHero("rejected", "Requires re-submission");
  const totalGdns = toNumber(data?.gdnOverview?.total_gdns);
  const gdnItems: SafetyGridItem[] = [
    {
      key: "fin-gdn-label",
      layout: { x: 0, y: 0, w: 12, h: 1, minW: 6, minH: 1, isResizable: false, isDraggable: false },
      content: (
        <div className="text-brand-caption font-bold text-brand-text-light uppercase tracking-wide pb-1 border-b border-brand-border">
          GDN — Goods Dispatch Notes{totalGdns != null ? ` · ${formatCount(totalGdns)} total` : ""}
        </div>
      ),
    },
    { key: "fin-gdn-dispatched", layout: { x: 0, y: 1, w: 3, h: 3, minW: 2, minH: 3 }, content: <StatHeroCard tone="purple" label="Dispatched" value={gdnDispatched.value} accent="neutral" subtitle={gdnDispatched.subtitle} className="h-full" /> },
    { key: "fin-gdn-approved", layout: { x: 3, y: 1, w: 3, h: 3, minW: 2, minH: 3 }, content: <StatHeroCard tone="teal" label="Approved" value={gdnApproved.value} accent="neutral" subtitle={gdnApproved.subtitle} className="h-full" /> },
    { key: "fin-gdn-pending", layout: { x: 6, y: 1, w: 3, h: 3, minW: 2, minH: 3 }, content: <StatHeroCard tone="peach" label="Pending" value={gdnPending.value} accent="warning" subtitle={gdnPending.subtitle} className="h-full" /> },
    { key: "fin-gdn-rejected", layout: { x: 9, y: 1, w: 3, h: 3, minW: 2, minH: 3 }, content: <StatHeroCard tone="blue" label="Rejected" value={gdnRejected.value} accent="neutral" subtitle={gdnRejected.subtitle} className="h-full" /> },
    ...(billInformationAi.items[0]
      ? [
          {
            key: "fin-gdn-bill-info",
            layout: { x: 0, y: 4, w: 12, h: 2, minW: 6, minH: 2, isResizable: false, isDraggable: false },
            content: (
              <div className="flex items-center gap-2 rounded-lg border border-brand-border bg-white px-3 py-2 text-brand-body-5 text-brand-text-light h-full">
                <span className="flex-shrink-0">ℹ</span>
                <span>
                  <strong className="font-semibold text-brand-text">Bill Information:</strong> {billInformationAi.items[0]}
                </span>
              </div>
            ),
          },
        ]
      : []),
  ];

  // --- Wallet ---
  const walletUsersTile = wallet("wallet_users");
  const walletUsersRec = tileRec(walletUsersTile);
  const walletUsersHero = heroFromTile(
    walletUsersTile,
    loading,
    formatCount,
    walletUsersRec && toNumber(walletUsersRec.total_wallets) != null
      ? `${formatPercent(toNumber(walletUsersRec.percent_used) ?? 0)} of ${formatCount(toNumber(walletUsersRec.total_wallets)!)} wallets in use`
      : "Active wallet accounts"
  );
  const walletBalanceHero = heroFromTile(wallet("total_wallet_balance"), loading, formatInr, "Reconciled wallet balance");
  const loyaltyTile = wallet("loyalty_points_available");
  const loyaltyHero = heroFromTile(
    loyaltyTile,
    loading,
    formatCount,
    typeof tileRec(loyaltyTile)?.scope_note === "string" ? String(tileRec(loyaltyTile)?.scope_note) : "Available loyalty balance"
  );
  const redeemedHero = heroFromTile(wallet("points_redeemed"), loading, formatCount, "Redeemed to date");
  const byTenantTile = wallet("wallet_balance_by_tenant");
  const byTenantRows = (() => {
    const rows = tileRec(byTenantTile)?.rows;
    if (!Array.isArray(rows)) return [];
    return (rows as FinanceRow[]).map((r, idx) => ({
      label: financeString(r, ["tenant"]) ?? `Tenant ${idx + 1}`,
      value: formatInr(toNumber(r.balance) ?? 0),
      percent: Math.round(toNumber(r.percent) ?? 0),
    }));
  })();
  const walletActionTile = wallet("wallet_action_required");

  const walletItems: SafetyGridItem[] = [
    {
      key: "fin-wallet-label",
      layout: { x: 0, y: 0, w: 12, h: 1, minW: 6, minH: 1, isResizable: false, isDraggable: false },
      content: (
        <div className="text-brand-caption font-bold text-brand-text-light uppercase tracking-wide pb-1 border-b border-brand-border">
          Wallet — Tenant Financial Transactions
        </div>
      ),
    },
    { key: "fin-wallet-users", layout: { x: 0, y: 1, w: 3, h: 3, minW: 2, minH: 3 }, content: <StatHeroCard tone="purple" label="Wallet Users" value={walletUsersHero.value} accent="neutral" subtitle={walletUsersHero.subtitle} className="h-full" /> },
    { key: "fin-wallet-balance", layout: { x: 3, y: 1, w: 3, h: 3, minW: 2, minH: 3 }, content: <StatHeroCard tone="teal" label="Total Wallet Balance" value={walletBalanceHero.value} accent="neutral" subtitle={walletBalanceHero.subtitle} className="h-full" /> },
    { key: "fin-loyalty-points", layout: { x: 6, y: 1, w: 3, h: 3, minW: 2, minH: 3 }, content: <StatHeroCard tone="peach" label="Loyalty Points Available" value={loyaltyHero.value} accent="neutral" subtitle={loyaltyHero.subtitle} className="h-full" /> },
    { key: "fin-points-redeemed", layout: { x: 9, y: 1, w: 3, h: 3, minW: 2, minH: 3 }, content: <StatHeroCard tone="blue" label="Points Redeemed" value={redeemedHero.value} accent="neutral" subtitle={redeemedHero.subtitle} className="h-full" /> },
    {
      key: "fin-wallet-by-tenant",
      layout: { x: 0, y: 4, w: 6, h: 6, minW: 4, minH: 4 },
      content:
        byTenantRows.length > 0 ? (
          <ProgressListCard
            title="Wallet Balance by Tenant"
            subtitle="Top tenants by wallet balance"
            sections={[{ rows: byTenantRows }]}
            className="h-full"
          />
        ) : (
          <EmptyStateCard
            title="Wallet Balance by Tenant"
            subtitle="Tenant wallet breakdown"
            message={loading ? "Loading…" : tileMessage(byTenantTile)}
            className="h-full"
          />
        ),
    },
    {
      key: "fin-wallet-action",
      layout: { x: 6, y: 4, w: 6, h: 6, minW: 4, minH: 4 },
      content: (
        <EmptyStateCard
          title="Wallet Action Required"
          subtitle="Engagement & broadcast recommendations"
          message={loading ? "Loading…" : tileMessage(walletActionTile)}
          className="h-full"
        />
      ),
    },
  ];

  return (
    <div className="space-y-4">
      {/* Finance Alerts strip */}
      <div className="rounded-lg bg-brand-light px-5 py-4">
        <div className="flex items-center gap-2 text-brand-body-5 font-bold uppercase tracking-wide text-brand mb-3">
          <AlertTriangle className="w-3.5 h-3.5" />
          Finance Alerts
        </div>
        <div className="flex flex-wrap gap-2">
          {financeAlertChips.map((alert) => (
            <span
              key={alert}
              className="rounded-full bg-white px-3 py-1.5 text-brand-body-5 font-semibold text-brand border border-brand/40"
            >
              {alert}
            </span>
          ))}
        </div>
        {financeAlertsAi.headline && (
          <p className="text-brand-body-5 text-brand-text-light mt-3">{financeAlertsAi.headline}</p>
        )}
      </div>

      {show("Overview") && (
      <div ref={registerRef("Overview")} className="scroll-mt-24">
        <SafetyGridSection
          storageKey="financeOverviewGridLayout"
          items={overviewItems}
          moduleKey="finance"
          subTab="Overview"
          visibleKeys={visibleKeys}
        />
      </div>
      )}

      {show("Procurement") && (
      <div ref={registerRef("Procurement")} className="scroll-mt-24">
        <SafetyGridSection
          storageKey="financeProcurementGridLayout"
          items={procurementItems}
          moduleKey="finance"
          subTab="Procurement"
          visibleKeys={visibleKeys}
        />
      </div>
      )}

      {show("Invoices") && (
      <div ref={registerRef("Invoices")} className="scroll-mt-24">
        <SafetyGridSection
          storageKey="financeInvoicesGridLayout-v2"
          items={invoicesItems}
          moduleKey="finance"
          subTab="Invoices"
          visibleKeys={visibleKeys}
        />
      </div>
      )}

      {show("KPIs") && (
      <div ref={registerRef("KPIs")} className="scroll-mt-24">
        <SafetyGridSection
          storageKey="financeKpisGridLayout-v2"
          items={kpisItems}
          moduleKey="finance"
          subTab="KPIs"
          visibleKeys={visibleKeys}
        />
      </div>
      )}

      {show("GDN") && (
      <div ref={registerRef("GDN")} className="scroll-mt-24">
        <SafetyGridSection
          storageKey="financeGdnGridLayout"
          items={gdnItems}
          moduleKey="finance"
          subTab="GDN"
          visibleKeys={visibleKeys}
        />
      </div>
      )}

      {show("Wallet") && (
      <div ref={registerRef("Wallet")} className="scroll-mt-24">
        <SafetyGridSection
          storageKey="financeWalletGridLayout"
          items={walletItems}
          moduleKey="finance"
          subTab="Wallet"
          visibleKeys={visibleKeys}
        />
      </div>
      )}
    </div>
  );
}
