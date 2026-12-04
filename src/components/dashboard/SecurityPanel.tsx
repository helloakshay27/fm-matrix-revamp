import { AlertTriangle } from "lucide-react";
import {
  StatHeroCard,
  BarChartCard,
  PieChartCard,
  StatListCard,
  ProgressListCard,
  type StatListRow,
  type TableBadgeTone,
} from "@/components/charts";
import { VEDA_COLORS, VEDA_PIE_PROPS } from "@/styles/vedaTheme";
import { gridItem, ModuleSection, useSectionScroll } from "@/components/dashboard/moduleGrid";
import { EmptyStateCard } from "@/components/dashboard/FinancePanel";
import {
  pay,
  find,
  num,
  rows,
  valueKey,
  labelKeyOf,
  numericKeysOf,
  humanize,
  fmt,
  labelled,
  type Row,
} from "@/components/dashboard/securityData";
import type { SecurityDashboardData, SecurityDashboardErrors } from "@/hooks/useFmDashboardData";
import type { SecurityEndpoint } from "@/services/fmDashboardAPI";

// Security module — binds fm_security_dash.md (Gate Passes, Patrol, Visitors, Vehicles). Values come from the
// API only: a field the response doesn't carry renders "—" (never an invented number), and a card whose
// endpoint failed says so. Chart colours follow the same Veda palette as the Maintenance tabs.
const { purple, blue, growth, warning, danger, olive } = VEDA_COLORS;

interface SecurityPanelProps {
  activeSection: string;
  visibleKeys?: Set<string>;
  data?: SecurityDashboardData;
  errors?: SecurityDashboardErrors;
  loading?: boolean;
}

const pct = (v: number | null) => (v == null ? "—" : `${Number(v.toFixed(1))}%`);
const isPctKey = (k: string) => /percent|pct|rate|compliance/i.test(k);
const toneFor = (v: number): TableBadgeTone => (v >= 80 ? "green" : v >= 50 ? "amber" : "red");

/** Every numeric scalar of a payload (two levels deep) as list rows — for endpoints with no fixed schema. */
function flatten(p: unknown): { label: string; value: number }[] {
  const out: { label: string; value: number }[] = [];
  const walk = (o: unknown, depth: number) => {
    if (!o || typeof o !== "object" || Array.isArray(o) || depth > 2) return;
    Object.entries(o as Row).forEach(([k, v]) => {
      if (typeof v === "number" && Number.isFinite(v) && !/(^|_)id$/i.test(k)) out.push({ label: humanize(k), value: v });
      else walk(v, depth + 1);
    });
  };
  walk(p, 0);
  return out;
}

export function SecurityPanel({ activeSection, visibleKeys, data = {}, errors = {}, loading = false }: SecurityPanelProps) {
  const registerRef = useSectionScroll(activeSection);

  /** Why a card is empty: still loading, every backing call failed, or the period simply has no data. */
  const emptyMessage = (...eps: SecurityEndpoint[]): string => {
    if (eps.every((e) => data[e] === undefined)) {
      const failed = eps.map((e) => errors[e]).find(Boolean);
      if (failed) return `Couldn't load this card — ${failed}`;
      if (loading) return "Loading…";
    }
    return "No data available for the selected period";
  };
  const empty = (title: string, subtitle: string | undefined, ...eps: SecurityEndpoint[]) => (
    <EmptyStateCard title={title} subtitle={subtitle} message={emptyMessage(...eps)} className="h-full" />
  );
  const heroValue = (v: string, eps: SecurityEndpoint[]) =>
    v !== "—" ? v : eps.every((e) => data[e] === undefined) && loading ? "Loading…" : "—";

  // ---------------------------------------------------------------- Gate passes
  const gpOverview = pay(data, "gatepass_overview");
  const gpRecon = pay(data, "gatepass_reconciliation");
  // gatepass_reconciliation → { inward_count, outward_returnable_count, outward_non_returnable_count,
  //   outward_not_specified_count, unmatched_count, reconciliation_count, gate_passes: [...] }
  const reconInward = num(gpRecon, [/^inwardcount$/]);
  const reconReturnable = num(gpRecon, [/^outwardreturnablecount$/]);
  const reconNonReturnable = num(gpRecon, [/^outwardnonreturnablecount$/]);
  const reconNotSpecified = num(gpRecon, [/^outwardnotspecifiedcount$/]);
  const reconSplit = [reconReturnable, reconNonReturnable, reconNotSpecified];
  const reconOutward = reconSplit.some((v) => v != null) ? reconSplit.reduce<number>((t, v) => t + (v ?? 0), 0) : null;
  const gpInward = reconInward ?? num(gpOverview, [/^(total)?inward(count|passes)?$/, /inward/]);
  const gpOutward = reconOutward ?? num(gpOverview, [/^(total)?outward(count|passes)?$/, /outward/]);
  const gpUnmatched = num(gpRecon, [/^unmatchedcount$/, /unmatched/, /notreturned|pendingreturn|outstanding/]) ?? num(gpOverview, [/unmatched/]);
  const gpTotal =
    num(gpOverview, [/^(total)?(gate)?pass(es)?(count)?$/, /^total/]) ??
    (gpInward != null || gpOutward != null ? (gpInward ?? 0) + (gpOutward ?? 0) : null);
  // gatepass_overview → { total_gate_passes, approval_status: { approved_count, pending_count, rejected_count, draft_count, … },
  //   returnable_vs_non_returnable: { returnable_count, non_returnable_count, not_specified_count, …_percent } }
  const approvalSection = find(gpOverview, [/^approvalstatus$/]);
  const gpApproved = num(approvalSection, [/^approvedcount$/, /^approved$/]);
  const gpPending = num(approvalSection, [/^pendingcount$/, /^pending$/]);
  const gpRejected = num(approvalSection, [/^rejectedcount$/, /^rejected$/]);
  const gpDraft = num(approvalSection, [/^draftcount$/, /^draft$/]);
  const retSection = find(gpOverview, [/^returnablevsnonreturnable$/]);
  const gpReturnable = num(retSection, [/^returnablecount$/]) ?? reconReturnable;
  const gpNonReturnable = num(retSection, [/^nonreturnablecount$/]) ?? reconNonReturnable;
  const gpNotSpecified = num(retSection, [/^notspecifiedcount$/]) ?? reconNotSpecified;

  const reconBars = [
    { label: "Inward", value: gpInward ?? 0, color: blue },
    ...(reconOutward != null
      ? [
          { label: "Outward · Returnable", value: reconReturnable ?? 0, color: growth },
          { label: "Outward · Non-returnable", value: reconNonReturnable ?? 0, color: olive },
          { label: "Outward · Not specified", value: reconNotSpecified ?? 0, color: warning },
        ]
      : [{ label: "Outward", value: gpOutward ?? 0, color: growth }]),
    { label: "Unmatched", value: gpUnmatched ?? 0, color: danger },
  ];
  const gpCategories = labelled(rows(pay(data, "gatepass_category_wise_material_movement")), [/count|total|quantity|passes/]);
  const gpCatMax = Math.max(1, ...gpCategories.map((c) => c.value));
  const trendRows = rows(pay(data, "gatepass_inward_vs_outward_trend"));
  const trendLabel = trendRows.length ? labelKeyOf(trendRows) : "name";
  const trendKeys = numericKeysOf(trendRows, trendLabel);
  const trendInKey = trendKeys.find((k) => /inward/i.test(k));
  const trendOutKey = trendKeys.find((k) => /outward/i.test(k));
  const trendSeriesKeys = [trendInKey, trendOutKey].filter(Boolean) as string[];

  // ---------------------------------------------------------------- Patrol
  const pOverview = pay(data, "patrolling_overview");
  const pPlanned = num(pOverview, [/^(total)?(planned|scheduled)(patrols?)?(count)?$/, /planned|scheduled/, /^total(patrols?)?$/]);
  const pCompleted = num(pOverview, [/^completed(patrols?)?(count)?$/, /completed/]);
  const pMissed = num(pOverview, [/^missed/, /missed/]) ?? (pPlanned != null && pCompleted != null ? Math.max(pPlanned - pCompleted, 0) : null);
  const pCompliance =
    num(pOverview, [/compliance/, /completion(rate|pct|percent|percentage)/, /^(completion|success)/]) ??
    (pPlanned && pCompleted != null ? (pCompleted / pPlanned) * 100 : null);

  const sevPayload = pay(data, "patrolling_incident_severity");
  // patrolling_incident_severity → { incidents_found: {count}, tickets_via_patrol: {count},
  //   ticket_incident_link: { total_responses, responses_with_ticket, responses_with_incident },
  //   incident_severity: { total, levels: [{ severity, count, percent }], unspecified } }
  const sevSection = find(sevPayload, [/^incidentseverity$/]);
  const sevRows = labelled(rows(sevSection, /^levels$/), [/count/]);
  const sevUnspecified = num(sevSection, [/^unspecified$/]) ?? 0;
  const incidentsFound = num(find(sevPayload, [/^incidentsfound$/]), [/count/]);
  const incidentsTotal = sevPayload === undefined ? null : incidentsFound ?? num(sevSection, [/^total$/]) ?? (sevRows.length ? sevRows.reduce((t, r) => t + r.value, 0) : null);
  const ticketsFromSeverity = num(find(sevPayload, [/^ticketsviapatrol$/]), [/count/]);
  const linkSection = find(sevPayload, [/^ticketincidentlink$/]);
  const linkTotal = num(linkSection, [/^totalresponses$/]);
  const linkTickets = num(linkSection, [/^responseswithticket$/]);
  const linkIncidents = num(linkSection, [/^responseswithincident$/]);
  const tcPayload = pay(data, "patrolling_tickets_by_category");
  const tcRows = labelled(rows(tcPayload), [/count|total|tickets/]);
  const ticketsViaPatrol = ticketsFromSeverity ?? (tcPayload === undefined ? null : num(tcPayload, [/^total/]) ?? tcRows.reduce((t, r) => t + r.value, 0));

  const shiftRows = rows(pay(data, "patrolling_completion_by_shift"));
  const shiftLabel = shiftRows.length ? labelKeyOf(shiftRows) : "name";
  const shiftNumeric = numericKeysOf(shiftRows, shiftLabel);
  const shiftDoneKey = shiftNumeric.find((k) => /complet|done/i.test(k)) ?? shiftNumeric[0];
  const shiftPlanKey = shiftNumeric.find((k) => /planned|scheduled|total/i.test(k) && k !== shiftDoneKey);
  const shiftSeries = [shiftDoneKey, shiftPlanKey].filter(Boolean) as string[];

  const pTrend = labelled(rows(pay(data, "patrolling_trend")), [/percent|pct|rate|completion/]);
  const pTrendIsPct = pTrend.length > 0 && !!pTrend[0].key && isPctKey(pTrend[0].key);

  const guardRows = rows(pay(data, "patrolling_guard_performance"));
  const guardLabel = guardRows.length ? labelKeyOf(guardRows) : "name";
  const guardNumeric = numericKeysOf(guardRows, guardLabel);
  const guardPctKey = guardNumeric.find(isPctKey);
  const guardDoneKey = guardNumeric.find((k) => /complet|done/i.test(k));
  const guardPlanKey = guardNumeric.find((k) => /planned|scheduled|total/i.test(k) && k !== guardDoneKey);
  const guardListRows: StatListRow[] = guardRows.map((r) => {
    const label = String(r[guardLabel] ?? "—");
    if (guardPctKey && typeof r[guardPctKey] === "number") {
      const v = r[guardPctKey] as number;
      return { label, badge: { tone: toneFor(v), label: pct(v) } };
    }
    if (guardDoneKey && guardPlanKey) {
      const done = Number(r[guardDoneKey] ?? 0);
      const plan = Number(r[guardPlanKey] ?? 0);
      return { label, badge: { tone: plan ? toneFor((done / plan) * 100) : "grey", label: `${done}/${plan}` } };
    }
    const first = guardNumeric[0];
    return { label, value: first ? fmt(Number(r[first])) : "—" };
  });

  const locationRows = labelled(rows(pay(data, "patrolling_location_analysis")), [/count|total|patrols|visits/]);

  // ---------------------------------------------------------------- Visitors
  const vOverview = pay(data, "visitors_overview");
  const vExpected = num(vOverview, [/^expected/, /expected/]);
  const vUnexpected = num(vOverview, [/^unexpected/, /unexpected/]);
  const vRejected = num(vOverview, [/rejected/]);
  const vApproved = num(vOverview, [/approved/]);
  const vPending = num(vOverview, [/pending/]);
  // visitors_overview → { visitors_today, total_visitors, expected_visitors, unexpected_visitors, blacklisted_visitors, rejected_visitors }
  const vBlacklisted = num(vOverview, [/^blacklistedvisitors$/, /blacklist/]);
  const vTotal =
    num(vOverview, [/^visitorstoday$/, /^totalvisitors$/, /^(total)?visitors?(today|count)?$/, /^total/]) ??
    (vExpected != null || vUnexpected != null ? (vExpected ?? 0) + (vUnexpected ?? 0) : null);

  const tpPayload = pay(data, "visitors_trend_and_peak_hours");
  const hasPeak = find(tpPayload, [/peak|hour/]) !== undefined;
  let vTrendRows = rows(tpPayload, /trend|daily|monthly|weekly/);
  if (!vTrendRows.length && !hasPeak) vTrendRows = rows(tpPayload);
  const vTrend = labelled(vTrendRows, [/visitors|total|count/]);
  const vPeak = labelled(hasPeak ? rows(tpPayload, /peak|hour/) : [], [/visitors|total|count/]);

  const bdPayload = pay(data, "visitors_breakdown");
  const hasCompanies = find(bdPayload, [/compan/]) !== undefined;
  // visitors_breakdown → { total_visitors, visitors_by_category: { guest: { total, by_purpose: [{ purpose, count, percent }] },
  //   support_staff: { total, by_category: [{ category, count, percent }] } }, approval_status: { statuses: [{ status, count, percent }] } }
  const guestSection = find(bdPayload, [/^guest$/]);
  const guestTotal = num(guestSection, [/^total$/]);
  const guestRows = labelled(rows(guestSection, /^bypurpose$/), [/count/]);
  const staffSection = find(bdPayload, [/^supportstaff$/]);
  const staffVisitorsTotal = num(staffSection, [/^total$/]);
  const staffVisitorRows = labelled(rows(staffSection, /^bycategory$/), [/count/]);
  const approvalStatuses = labelled(rows(find(bdPayload, [/^approvalstatus$/]), /^statuses$/), [/count/]).filter((r) => r.value > 0);
  // Dedicated endpoint first (/fm_dashboard/visitors/top_visiting_companies.json); the breakdown response is the fallback.
  const topCompaniesPayload = pay(data, "top_visiting_companies");
  const vCompaniesDedicated = labelled(rows(topCompaniesPayload), [/count|visitors|visits|total/]);
  const vCompanies = vCompaniesDedicated.length ? vCompaniesDedicated : labelled(hasCompanies ? rows(bdPayload, /compan/) : [], [/visitors|total|count|visits/]);

  const ioPayload = pay(data, "visitors_inside_vs_exited");
  const vInside = num(ioPayload, [/inside|checkedin|present/]);
  const vExited = num(ioPayload, [/exited|checkedout|outside|left/]);

  // Dedicated endpoint (/fm_dashboard/visitors/guest_vehicle_host_concentration.json); the overview response is the fallback.
  const hostPayload = pay(data, "guest_vehicle_host_concentration");
  const hostDedicated = labelled(rows(hostPayload), [/count|vehicles|visitors|total/]);
  const hostRows = hostDedicated.length ? hostDedicated : labelled(rows(vOverview, /host/), [/count|visitors|vehicles|total/]);
  const hostTotal = hostRows.reduce((t, r) => t + r.value, 0);
  const hostTop = hostRows.reduce<(typeof hostRows)[number] | null>((best, r) => (!best || r.value > best.value ? r : best), null);

  // ---------------------------------------------------------------- Vehicles
  const insPayload = pay(data, "vehicle_insurance_status");
  // vehicle_insurance_status → { total_vehicles, expired_count, expiring_soon_count, valid_count, not_available_count,
  //   vehicles: [{ vehicle_number, vehicle_type, category, insurance_expiry, days_overdue, status, … }] }
  const insTotal = num(insPayload, [/^totalvehicles$/]);
  const insExpired = num(insPayload, [/^expiredcount$/]);
  const insExpiringSoon = num(insPayload, [/^expiringsooncount$/]);
  const insValid = num(insPayload, [/^validcount$/]);
  const insNotAvailable = num(insPayload, [/^notavailablecount$/]);
  const insVehicles = rows(insPayload, /^vehicles$/)
    .map((r) => ({ label: String(r.vehicle_number ?? r.registration_number ?? "—"), value: Number(r.days_overdue ?? 0) }))
    .filter((r) => r.value > 0)
    .sort((x, y) => y.value - x.value);
  const expiredVehicles = insExpired ?? insVehicles.length;
  const insSubtitle = [
    insExpired != null ? `${fmt(insExpired)} expired` : null,
    insExpiringSoon != null ? `${fmt(insExpiringSoon)} expiring soon` : null,
    insValid != null ? `${fmt(insValid)} valid` : null,
    insNotAvailable ? `${fmt(insNotAvailable)} not available` : null,
  ]
    .filter(Boolean)
    .join(" · ");


  // ---------------------------------------------------------------- Staff (no dedicated endpoint in the mapping)
  const staffTotal = num(pay(data, "patrolling_ticket_link_and_staff"), [/^(total)?(security)?staff(count)?$/]);
  const staffExpired = num(pay(data, "patrolling_ticket_link_and_staff"), [/expired/]);

  // ---------------------------------------------------------------- Alerts (derived from the loaded data)
  const alerts: string[] = [];
  if (pCompliance != null && pCompliance < 50) alerts.push(`Patrol compliance at ${pct(pCompliance)}`);
  if (pMissed) alerts.push(`${fmt(pMissed)} missed patrols`);
  if (gpUnmatched) alerts.push(`${fmt(gpUnmatched)} returnable passes unmatched`);
  if (expiredVehicles > 0) alerts.push(`${fmt(expiredVehicles)} vehicles with expired insurance`);
  if (staffExpired) alerts.push(`${fmt(staffExpired)} expired staff credentials`);
  (Object.keys(errors) as SecurityEndpoint[]).forEach((ep) => alerts.push(`${humanize(ep)} unavailable`));

  const gateItems = [
    gridItem(
      "sec-alerts",
      0,
      0,
      12,
      2,
      <div className="h-full rounded-2xl bg-[#F5F4F0] px-5 py-3">
        <div className="mb-2 flex items-center gap-2 text-[11px] font-bold uppercase tracking-wide text-[#1A1A18]">
          <AlertTriangle className="h-3.5 w-3.5" /> Security Alerts
        </div>
        <div className="flex flex-wrap gap-2">
          {alerts.length ? (
            alerts.map((alert) => (
              <span key={alert} className="rounded-full bg-white px-3 py-1 text-[11px] font-semibold text-[#1A1A18]">
                {alert}
              </span>
            ))
          ) : (
            <span className="text-[12px] text-[rgba(26,26,24,0.48)]">{loading ? "Loading…" : "No active alerts for the selected period"}</span>
          )}
        </div>
      </div>
    ),
    gridItem(
      "sec-patrol-kpi",
      0,
      2,
      3,
      3,
      <StatHeroCard
        tone="peach"
        label="Patrol Compliance"
        value={heroValue(pct(pCompliance), ["patrolling_overview"])}
        accent="error"
        subtitle={pCompleted != null && pPlanned != null ? `${fmt(pCompleted)} of ${fmt(pPlanned)} patrols completed` : emptyMessage("patrolling_overview")}
        progress={pCompliance ?? undefined}
        className="h-full"
      />
    ),
    gridItem(
      "sec-visitors-kpi",
      3,
      2,
      3,
      3,
      <StatHeroCard
        tone="purple"
        label="Visitors Today"
        value={heroValue(fmt(vTotal), ["visitors_overview"])}
        accent="neutral"
        subtitle={vExpected != null || vUnexpected != null ? `${fmt(vExpected)} expected · ${fmt(vUnexpected)} unexpected` : emptyMessage("visitors_overview")}
        className="h-full"
      />
    ),
    gridItem(
      "sec-passes-kpi",
      6,
      2,
      3,
      3,
      <StatHeroCard
        tone="teal"
        label="Gate Passes"
        value={heroValue(fmt(gpTotal), ["gatepass_overview"])}
        accent="info"
        subtitle={gpInward != null || gpOutward != null ? `${fmt(gpInward)} inward · ${fmt(gpOutward)} outward${gpUnmatched != null ? ` · ${fmt(gpUnmatched)} unmatched` : ""}` : emptyMessage("gatepass_overview")}
        className="h-full"
      />
    ),
    gridItem(
      "sec-staff-kpi",
      9,
      2,
      3,
      3,
      <StatHeroCard
        tone="blue"
        label="Security Staff"
        value={heroValue(fmt(staffTotal), ["patrolling_ticket_link_and_staff"])}
        accent="warning"
        subtitle={staffExpired != null ? `${fmt(staffExpired)} expired credentials` : "Staff count isn't in the API response"}
        className="h-full"
      />
    ),
    gridItem(
      "sec-reconcile",
      0,
      5,
      12,
      6,
      gpInward == null && gpOutward == null && gpUnmatched == null ? (
        empty("Gate Pass Reconciliation", "Inward · Outward · Unmatched", "gatepass_overview", "gatepass_reconciliation")
      ) : (
        <BarChartCard
          title="Gate Pass Reconciliation"
          subtitle={gpUnmatched != null ? `${fmt(gpUnmatched)} returnable passes unmatched — potential asset loss` : "Inward · Outward · Unmatched"}
          data={reconBars.map((b) => ({ kind: b.label, count: b.value }))}
          categoryKey="kind"
          series={[{ dataKey: "count", name: "Passes" }]}
          categoryColors={reconBars.map((b) => b.color)}
          insight={gpUnmatched ? `Track whether the ${fmt(gpUnmatched)} unmatched passes are growing, not just the static count.` : undefined}
          className="h-full overflow-auto"
        />
      )
    ),
    // Hidden for now — Invoice completion gap has no endpoint in the Security API collection yet.
    // gridItem(
    //   "sec-invoice-gap",
    //   7,
    //   5,
    //   5,
    //   6,
    //   <EmptyStateCard
    //     title="Invoice completion gap"
    //     subtitle="Material entering with no invoice closure"
    //     message="No endpoint exists for this card in the Security API collection yet."
    //     className="h-full"
    //   />
    // ),
    gridItem(
      "sec-approval",
      0,
      11,
      6,
      6,
      gpApproved == null && gpPending == null && gpRejected == null ? (
        empty("Gate Pass Approval Status", "Approved · Pending · Rejected", "gatepass_overview")
      ) : (
        <PieChartCard
          {...VEDA_PIE_PROPS}
          title="Gate Pass Approval Status"
          subtitle="Approved · Pending · Rejected"
          showInfoIcon
          data={[
            { name: "Approved", value: gpApproved ?? 0 },
            { name: "Pending", value: gpPending ?? 0 },
            { name: "Rejected", value: gpRejected ?? 0 },
            ...(gpDraft ? [{ name: "Draft", value: gpDraft }] : []),
          ]}
          centerLabel={fmt(gpTotal ?? (gpApproved ?? 0) + (gpPending ?? 0) + (gpRejected ?? 0) + (gpDraft ?? 0))}
          className="h-full overflow-auto"
        />
      )
    ),
    gridItem(
      "sec-returnable",
      6,
      11,
      6,
      6,
      gpReturnable == null && gpNonReturnable == null && gpNotSpecified == null ? (
        empty("Returnable vs Non-Returnable", "Material movement type", "gatepass_overview", "gatepass_reconciliation")
      ) : (
        <PieChartCard
          {...VEDA_PIE_PROPS}
          title="Returnable vs Non-Returnable"
          subtitle="Material movement type"
          data={[
            { name: "Returnable", value: gpReturnable ?? 0 },
            { name: "Non-returnable", value: gpNonReturnable ?? 0 },
            ...(gpNotSpecified ? [{ name: "Not specified", value: gpNotSpecified }] : []),
          ]}
          centerLabel={fmt((gpReturnable ?? 0) + (gpNonReturnable ?? 0) + (gpNotSpecified ?? 0))}
          className="h-full overflow-auto"
        />
      )
    ),
    gridItem(
      "sec-categories",
      0,
      17,
      6,
      5,
      gpCategories.length === 0 ? (
        empty("Category-wise Material Movement", undefined, "gatepass_category_wise_material_movement")
      ) : (
        <ProgressListCard
          title="Category-wise Material Movement"
          className="h-full overflow-auto"
          sections={[
            {
              rows: gpCategories.map((c, i) => ({
                label: c.label,
                value: fmt(c.value),
                percent: Math.round((c.value / gpCatMax) * 100),
                color: [blue, purple, warning, olive][i % 4],
              })),
            },
          ]}
        />
      )
    ),
    gridItem(
      "sec-io-trend",
      6,
      17,
      6,
      5,
      trendRows.length === 0 || trendSeriesKeys.length === 0 ? (
        empty("Inward vs Outward Trend", undefined, "gatepass_inward_vs_outward_trend")
      ) : (
        <BarChartCard
          title="Inward vs Outward Trend"
          data={trendRows.map((r) => ({
            label: String(r[trendLabel] ?? "—"),
            ...Object.fromEntries(trendSeriesKeys.map((k) => [k, Number(r[k] ?? 0)])),
          }))}
          categoryKey="label"
          stacked
          series={trendSeriesKeys.map((k) => ({ dataKey: k, name: /inward/i.test(k) ? "Inward" : "Outward" }))}
          seriesColors={[blue, growth]}
          className="h-full overflow-auto"
        />
      )
    ),
  ];

  const patrolItems = [
    gridItem("sec-planned", 0, 0, 4, 3, <StatHeroCard tone="purple" label="Planned Patrols" value={heroValue(fmt(pPlanned), ["patrolling_overview"])} accent="neutral" subtitle="Scheduled this period" className="h-full" />),
    gridItem(
      "sec-completed",
      4,
      0,
      4,
      3,
      <StatHeroCard tone="teal" label="Completed Patrols" value={heroValue(fmt(pCompleted), ["patrolling_overview"])} accent="success" subtitle={pCompliance != null ? `${pct(pCompliance)} completion rate` : emptyMessage("patrolling_overview")} progress={pCompliance ?? undefined} className="h-full" />
    ),
    gridItem("sec-missed", 8, 0, 4, 3, <StatHeroCard tone="peach" label="Missed Patrols" value={heroValue(fmt(pMissed), ["patrolling_overview"])} accent="error" subtitle="Planned but not completed" className="h-full" />),
    gridItem(
      "sec-incidents-found",
      0,
      3,
      6,
      3,
      <StatHeroCard tone="blue" label="Incidents Found" value={heroValue(fmt(incidentsTotal), ["patrolling_incident_severity"])} accent="neutral" subtitle={incidentsTotal === 0 ? "None found via patrol" : "Reported during patrols"} className="h-full" />
    ),
    gridItem(
      "sec-tickets-via",
      6,
      3,
      6,
      3,
      <StatHeroCard
        tone="purple"
        label="Tickets via Patrol"
        value={heroValue(fmt(ticketsViaPatrol), ["patrolling_incident_severity", "patrolling_tickets_by_category"])}
        accent="error"
        subtitle={ticketsViaPatrol != null && pCompleted != null ? `${fmt(ticketsViaPatrol)} of ${fmt(pCompleted)} completed patrols raised a ticket` : "Raised from patrol responses"}
        className="h-full"
      />
    ),
    gridItem(
      "sec-shift-bar",
      0,
      6,
      6,
      6,
      shiftRows.length === 0 || shiftSeries.length === 0 ? (
        empty("Patrol completion by shift", undefined, "patrolling_completion_by_shift")
      ) : (
        <BarChartCard
          title="Patrol completion by shift"
          subtitle="Completed vs planned per shift"
          data={shiftRows.map((r) => ({
            shift: String(r[shiftLabel] ?? "—"),
            ...Object.fromEntries(shiftSeries.map((k) => [k, Number(r[k] ?? 0)])),
          }))}
          categoryKey="shift"
          series={shiftSeries.map((k) => ({ dataKey: k, name: humanize(k) }))}
          seriesColors={[growth, olive]}
          className="h-full overflow-auto"
        />
      )
    ),
    gridItem(
      "sec-patrol-link",
      6,
      6,
      6,
      6,
      linkTotal == null && linkTickets == null && linkIncidents == null ? (
        empty("Patrol → Ticket / Incident link", "Ticket Id and Incident Id on each patrol response", "patrolling_incident_severity")
      ) : (
        <StatListCard
          title="Patrol → Ticket / Incident link"
          subtitle="Ticket Id and Incident Id on each patrol response"
          className="h-full overflow-auto"
          rows={[
            { label: "Patrol responses", value: fmt(linkTotal) },
            {
              label: "Responses with a Ticket Id",
              badge: { tone: (linkTickets ?? 0) > 0 ? "green" : "red", label: `${fmt(linkTickets)} of ${fmt(linkTotal)}` },
            },
            {
              label: "Responses with an Incident Id",
              badge: { tone: (linkIncidents ?? 0) > 0 ? "green" : "red", label: `${fmt(linkIncidents)} of ${fmt(linkTotal)}` },
            },
          ]}
          note={linkTotal && !linkTickets && !linkIncidents ? "None of the patrol responses is linked to a ticket or an incident." : undefined}
        />
      )
    ),
    gridItem(
      "sec-patrol-trend",
      0,
      12,
      7,
      5,
      pTrend.length === 0 ? (
        empty("Patrol Completion Trend", undefined, "patrolling_trend")
      ) : (
        <BarChartCard
          title="Patrol Completion Trend"
          subtitle={pTrendIsPct ? "Completed ÷ scheduled" : "Patrols over time"}
          showInfoIcon
          data={pTrend.map((r) => ({ label: r.label, value: r.value }))}
          categoryKey="label"
          series={[{ dataKey: "value", name: pTrendIsPct ? "Completion %" : "Patrols" }]}
          seriesColors={[danger]}
          className="h-full overflow-auto"
        />
      )
    ),
    gridItem(
      "sec-guards",
      7,
      12,
      5,
      5,
      guardListRows.length === 0 ? (
        empty("Guard Performance", "Named accountability, not a shift average", "patrolling_guard_performance")
      ) : (
        <StatListCard title="Guard Performance" subtitle="Named accountability, not a shift average" className="h-full overflow-auto" maxRows={6} rows={guardListRows} />
      )
    ),
    gridItem(
      "sec-severity",
      0,
      17,
      4,
      5,
      sevRows.length === 0 ? (
        empty("Incident Severity", "Found during patrols", "patrolling_incident_severity")
      ) : (
        <PieChartCard
          {...VEDA_PIE_PROPS}
          title="Incident Severity"
          subtitle={`${fmt(incidentsTotal)} incidents found during patrols`}
          data={[...sevRows.map((r) => ({ name: r.label, value: r.value })), ...(sevUnspecified ? [{ name: "Unspecified", value: sevUnspecified }] : [])]}
          centerLabel={fmt(incidentsTotal)}
          className="h-full overflow-auto"
        />
      )
    ),
    gridItem(
      "sec-ticket-categories",
      4,
      17,
      4,
      5,
      tcRows.length === 0 ? (
        empty("Patrol Tickets by Category", undefined, "patrolling_tickets_by_category")
      ) : (
        <StatListCard title="Patrol Tickets by Category" className="h-full overflow-auto" maxRows={6} rows={tcRows.map((r) => ({ label: r.label, value: fmt(r.value) }))} />
      )
    ),
    gridItem(
      "sec-locations",
      8,
      17,
      4,
      5,
      locationRows.length === 0 ? (
        empty("Patrol Location Analysis", undefined, "patrolling_location_analysis")
      ) : (
        <StatListCard title="Patrol Location Analysis" subtitle="Patrol coverage by location" className="h-full overflow-auto" maxRows={6} rows={locationRows.map((r) => ({ label: r.label, value: fmt(r.value) }))} />
      )
    ),
  ];

  const visitorItems = [
    gridItem("sec-expected", 0, 0, 3, 3, <StatHeroCard tone="teal" label="Expected Visitors" value={heroValue(fmt(vExpected), ["visitors_overview"])} accent="success" subtitle="Pre-registered" className="h-full" />),
    gridItem("sec-unexpected", 3, 0, 3, 3, <StatHeroCard tone="blue" label="Unexpected Visitors" value={heroValue(fmt(vUnexpected), ["visitors_overview"])} accent="warning" subtitle="Walk-in" className="h-full" />),
    gridItem("sec-rejected", 6, 0, 3, 3, <StatHeroCard tone="peach" label="Rejected Visitors" value={heroValue(fmt(vRejected), ["visitors_overview"])} accent="error" subtitle="Denied at gate" className="h-full" />),
    gridItem("sec-blacklist", 9, 0, 3, 3, <StatHeroCard tone="purple" label="Blacklisted Visitors" value={heroValue(fmt(vBlacklisted), ["visitors_overview"])} accent="neutral" subtitle={vBlacklisted === 0 ? "No blacklisted visitors in this period" : "Blocked from entry"} className="h-full" />),
    gridItem(
      "sec-visitor-trend",
      0,
      3,
      7,
      6,
      vTrend.length === 0 ? (
        empty("Visitor Trend", undefined, "visitors_trend_and_peak_hours")
      ) : (
        <BarChartCard title="Visitor Trend" subtitle="Visitors over time" data={vTrend.map((r) => ({ label: r.label, value: r.value }))} categoryKey="label" series={[{ dataKey: "value", name: "Visitors" }]} seriesColors={[purple]} className="h-full overflow-auto" />
      )
    ),
    gridItem(
      "sec-peak-hours",
      7,
      3,
      5,
      6,
      vPeak.length === 0 ? (
        empty("Peak Visit Hours", undefined, "visitors_trend_and_peak_hours")
      ) : (
        <BarChartCard title="Peak Visit Hours" subtitle="Visitor arrivals by hour of day" data={vPeak.map((r) => ({ label: r.label, value: r.value }))} categoryKey="label" series={[{ dataKey: "value", name: "Visitors" }]} seriesColors={[blue]} className="h-full overflow-auto" />
      )
    ),
    gridItem(
      "sec-visitor-cats",
      0,
      9,
      6,
      6,
      guestRows.length === 0 && staffVisitorRows.length === 0 ? (
        empty("Visitors by Category", "Guest · Support Staff", "visitors_breakdown")
      ) : (
        <StatListCard
          title="Visitors by Category"
          subtitle="Guest · Support Staff"
          className="h-full overflow-auto"
          maxRows={9}
          rows={[]}
          sections={[
            ...(guestRows.length ? [{ heading: guestTotal != null ? `Guest · ${fmt(guestTotal)}` : "Guest", rows: guestRows.map((r) => ({ label: r.label, value: fmt(r.value) })) }] : []),
            ...(staffVisitorRows.length ? [{ heading: staffVisitorsTotal != null ? `Support staff · ${fmt(staffVisitorsTotal)}` : "Support staff", rows: staffVisitorRows.map((r) => ({ label: r.label, value: fmt(r.value) })) }] : []),
          ]}
        />
      )
    ),
    gridItem(
      "sec-occupancy",
      6,
      9,
      6,
      6,
      vInside == null && vExited == null ? (
        empty("Currently Inside vs Exited", "Real-time occupancy", "visitors_inside_vs_exited")
      ) : (
        <PieChartCard {...VEDA_PIE_PROPS} title="Currently Inside vs Exited" subtitle="Real-time occupancy" data={[{ name: "Inside", value: vInside ?? 0 }, { name: "Exited", value: vExited ?? 0 }]} centerLabel={fmt((vInside ?? 0) + (vExited ?? 0))} className="h-full overflow-auto" />
      )
    ),
    gridItem(
      "sec-visitor-approval",
      0,
      15,
      4,
      6,
      approvalStatuses.length === 0 && vApproved == null && vPending == null && vRejected == null ? (
        empty("Visitor Approval Status", "By approval status", "visitors_breakdown", "visitors_overview")
      ) : (
        <PieChartCard
          {...VEDA_PIE_PROPS}
          title="Visitor Approval Status"
          subtitle="By approval status"
          data={
            approvalStatuses.length
              ? approvalStatuses.map((r) => ({ name: r.label, value: r.value }))
              : [{ name: "Approved", value: vApproved ?? 0 }, { name: "Pending", value: vPending ?? 0 }, { name: "Rejected", value: vRejected ?? 0 }]
          }
          centerLabel={fmt(approvalStatuses.length ? approvalStatuses.reduce((t, r) => t + r.value, 0) : (vApproved ?? 0) + (vPending ?? 0) + (vRejected ?? 0))}
          className="h-full overflow-auto"
        />
      )
    ),
    gridItem(
      "sec-companies",
      4,
      15,
      8,
      6,
      vCompanies.length === 0 ? (
        empty("Top Visiting Companies", undefined, "top_visiting_companies", "visitors_breakdown")
      ) : (
        <StatListCard title="Top Visiting Companies" className="h-full overflow-auto" maxRows={6} rows={vCompanies.map((r) => ({ label: r.label, value: fmt(r.value) }))} />
      )
    ),
  ];

  const vehicleItems = [
    gridItem(
      "sec-insurance",
      0,
      0,
      7,
      6,
      insVehicles.length === 0 && insExpired == null ? (
        empty("Vehicle insurance status", "Days overdue per expired policy", "vehicle_insurance_status")
      ) : (
        <BarChartCard
          title="Vehicle insurance status"
          subtitle={`${insSubtitle || "Days overdue per expired policy"}${insTotal != null ? ` · ${fmt(insTotal)} vehicles` : ""}`}
          orientation="horizontal"
          unit=" days"
          data={insVehicles.map((r) => ({ vehicle: r.label, days: r.value }))}
          categoryKey="vehicle"
          series={[{ dataKey: "days", name: "Days overdue" }]}
          insight={insVehicles.length ? `${fmt(expiredVehicles)} vehicles expired — the oldest is ${fmt(insVehicles[0].value)} days overdue.` : undefined}
          insightTone="error"
          className="h-full overflow-auto"
        />
      )
    ),
    gridItem(
      "sec-host",
      7,
      0,
      5,
      6,
      hostRows.length === 0 ? (
        empty("Guest vehicle host concentration", "Which host the guest vehicles belong to", "guest_vehicle_host_concentration")
      ) : (
        <PieChartCard
          {...VEDA_PIE_PROPS}
          title="Guest vehicle host concentration"
          subtitle={hostTop && hostTotal ? `${fmt(hostTop.value)} of ${fmt(hostTotal)} guest vehicles under ${hostTop.label}` : "Which host the guest vehicles belong to"}
          showInfoIcon
          data={hostRows.map((r) => ({ name: r.label, value: r.value }))}
          centerLabel={fmt(hostTotal)}
          className="h-full overflow-auto"
        />
      )
    ),
  ];

  const staffItems = [
    gridItem(
      "sec-staff",
      0,
      0,
      12,
      5,
      <EmptyStateCard
        title="Security Staff"
        subtitle="Credential status"
        message="The Security API collection has no staff-credentials endpoint yet, so this tab has nothing to show."
        className="h-full"
      />
    ),
  ];

  return (
    <div className="space-y-6">
      <ModuleSection activeSection={activeSection} id="Gate Passes" storageKey="securityGateGrid-v4" moduleKey="security" subTab="Gate Passes" items={gateItems} visibleKeys={visibleKeys} registerRef={registerRef} equalGroups={[["sec-patrol-kpi", "sec-visitors-kpi", "sec-passes-kpi", "sec-staff-kpi"], ["sec-approval", "sec-returnable"], ["sec-categories", "sec-io-trend"]]} />
      <ModuleSection activeSection={activeSection} id="Patrol" storageKey="securityPatrolGrid-v3" moduleKey="security" subTab="Patrol" items={patrolItems} visibleKeys={visibleKeys} registerRef={registerRef} equalGroups={[["sec-planned", "sec-completed", "sec-missed"], ["sec-incidents-found", "sec-tickets-via"], ["sec-shift-bar", "sec-patrol-link"], ["sec-patrol-trend", "sec-guards"], ["sec-severity", "sec-ticket-categories", "sec-locations"]]} />
      <ModuleSection activeSection={activeSection} id="Visitors" storageKey="securityVisitorGrid-v6" moduleKey="security" subTab="Visitors" items={visitorItems} visibleKeys={visibleKeys} registerRef={registerRef} equalGroups={[["sec-expected", "sec-unexpected", "sec-rejected", "sec-blacklist"], ["sec-visitor-trend", "sec-peak-hours"], ["sec-visitor-cats", "sec-occupancy"], ["sec-visitor-approval", "sec-companies"]]} />
      <ModuleSection activeSection={activeSection} id="Vehicles" storageKey="securityVehicleGrid-v4" moduleKey="security" subTab="Vehicles" items={vehicleItems} visibleKeys={visibleKeys} registerRef={registerRef} equalGroups={[["sec-insurance", "sec-host"]]} />
      <ModuleSection activeSection={activeSection} id="Staff" storageKey="securityStaffGrid-v3" moduleKey="security" subTab="Staff" items={staffItems} visibleKeys={visibleKeys} registerRef={registerRef} />
    </div>
  );
}
