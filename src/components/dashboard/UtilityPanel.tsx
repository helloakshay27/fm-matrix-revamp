import { AlertTriangle } from "lucide-react";
import {
  StatHeroCard,
  BarChartCard,
  AreaTrendChartCard,
  PieChartCard,
  StatListCard,
  ProgressListCard,
  DataTableCard,
  TableBadge,
  HighlightStatCard,
  type DataTableColumn,
  type StatListRow,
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
  facts,
  labelled,
  makeEmptyMessage,
  type Row,
} from "@/components/dashboard/securityData";
import type { UtilityDashboardData, UtilityDashboardErrors } from "@/hooks/useFmDashboardData";
import type { UtilityEndpoint } from "@/services/fmDashboardAPI";

// Utility module — binds utility_api_documentation.md (16 /fm_dashboard/utility/energy/* endpoints). The
// collection documents paths only, no response schemas, so every card reads its endpoint by key pattern and a
// field the response doesn't carry renders "—" (never an invented number). Cards with no endpoint in the
// collection (duplicate billing rows, meter sequencing, calculations) say so instead of showing fake data.
const { purple, blue, growth, warning, danger, olive } = VEDA_COLORS;

interface UtilityPanelProps {
  activeSection: string;
  visibleKeys?: Set<string>;
  data?: UtilityDashboardData;
  errors?: UtilityDashboardErrors;
  loading?: boolean;
}

const isObj = (v: unknown): v is Row => !!v && typeof v === "object" && !Array.isArray(v);

/** ₹ with lakh / crore suffixes — the API sends plain rupee numbers. */
function inr(n: number | null): string {
  if (n == null) return "—";
  const abs = Math.abs(n);
  if (abs >= 1e7) return `₹${(n / 1e7).toFixed(2)} Cr`;
  if (abs >= 1e5) return `₹${(n / 1e5).toFixed(2)} L`;
  return `₹${n.toLocaleString("en-IN", { maximumFractionDigits: 0 })}`;
}

/** Status words → badge tone, so a "Stale" / "Active" / "Breakdown" value reads at a glance. */
function badgeFor(value: string): StatListRow["badge"] | undefined {
  if (/active|ok|live|online|running|healthy|done|connected|working/i.test(value)) return { tone: "green", label: value };
  if (/stale|partial|warn|pending|anomaly|low/i.test(value)) return { tone: "amber", label: value };
  if (/down|fail|off|breakdown|not |missing|error|inactive|stopped/i.test(value)) return { tone: "red", label: value };
  return undefined;
}

function factRows(fs: { label: string; value: number | string }[], max = 6): StatListRow[] {
  return fs.slice(0, max).map(({ label, value }) => {
    if (typeof value === "string") {
      const badge = badgeFor(value);
      return badge ? { label, badge } : { label, value };
    }
    return { label, value: fmt(value) };
  });
}

/** Live-signal score for the "Generation sources" chart: active = 1, stale = 0.4, anything else = 0. */
function sourceScore(r: Row): number {
  const strings = Object.values(r).filter((v): v is string => typeof v === "string");
  const status = (typeof r.status === "string" ? r.status : typeof r.state === "string" ? r.state : strings[1] ?? "").toLowerCase();
  if (/active|live|ok|online|running|healthy/.test(status)) return 1;
  if (/stale|partial|delay/.test(status)) return 0.4;
  return 0;
}

export function UtilityPanel({ activeSection, visibleKeys, data = {}, errors = {}, loading = false }: UtilityPanelProps) {
  const registerRef = useSectionScroll(activeSection);
  const emptyMessage = makeEmptyMessage(data, errors, loading);
  const empty = (title: string, subtitle: string | undefined, ...eps: UtilityEndpoint[]) => (
    <EmptyStateCard title={title} subtitle={subtitle} message={emptyMessage(...eps)} className="h-full" />
  );
  const noEndpoint = (title: string, subtitle?: string) => (
    <EmptyStateCard title={title} subtitle={subtitle} message="No endpoint exists for this card in the Utility API collection yet." className="h-full" />
  );
  const heroValue = (v: string, ...eps: UtilityEndpoint[]) =>
    v !== "—" ? v : eps.every((e) => data[e] === undefined) && loading ? "Loading…" : "—";
  const factsCard = (title: string, subtitle: string | undefined, ep: UtilityEndpoint, source?: unknown, max = 6) => {
    const fs = facts(source ?? pay(data, ep));
    return fs.length === 0 ? (
      empty(title, subtitle, ep)
    ) : (
      <StatListCard title={title} subtitle={subtitle} className="h-full overflow-auto" maxRows={max} rows={factRows(fs, 24)} />
    );
  };

  // ---------------------------------------------------------------- Readers
  const sourcesPayload = pay(data, "generation_sources_status");
  let sourceRows = rows(sourcesPayload);
  if (!sourceRows.length && isObj(sourcesPayload)) {
    sourceRows = Object.entries(sourcesPayload)
      .filter(([, v]) => typeof v === "string")
      .map(([k, v]) => ({ name: humanize(k), status: v }));
  }
  const sourceLabel = sourceRows.length ? labelKeyOf(sourceRows) : "name";
  const sourceData = sourceRows.map((r) => ({ source: String(r[sourceLabel] ?? "—"), score: sourceScore(r) }));
  const sourcesActive = sourceData.filter((d) => d.score === 1).length;
  const sourcesStale = sourceData.filter((d) => d.score === 0.4).length;
  const sourcesOff = sourceData.length - sourcesActive - sourcesStale;

  const costPayload = pay(data, "utility_cost_summary");
  const totalCost = num(costPayload, [/^value$/, /^total(utility)?cost/, /^total/]);
  // `breakdown`: [{ label, consumption, cost }] — one entry per utility source, a real 0 is a valid reading.
  const costBreakdown = rows(costPayload, /^breakdown$/);
  const costRow = (...labels: RegExp[]) => costBreakdown.find((r) => labels.some((re) => re.test(String(r.label ?? "").toLowerCase())));
  const sourceCard = (title: string, subtitle: string, matches: RegExp[][]) => {
    const found = matches.map((m) => costRow(...m)).filter((r): r is Row => !!r);
    if (!found.length) return empty(title, subtitle, "utility_cost_summary");
    const sourceRows: StatListRow[] = [];
    found.forEach((r) => {
      const prefix = found.length > 1 ? `${String(r.label)} · ` : "";
      sourceRows.push({ label: `${prefix}Consumption`, value: fmt(typeof r.consumption === "number" ? r.consumption : null) });
      sourceRows.push({ label: `${prefix}Cost`, value: inr(typeof r.cost === "number" ? r.cost : null) });
    });
    const allZero = found.every((r) => !Number(r.consumption) && !Number(r.cost));
    return <StatListCard title={title} subtitle={subtitle} className="h-full overflow-auto" maxRows={6} rows={sourceRows} note={allZero ? "No consumption recorded for the selected period." : undefined} />;
  };

  const avpRows = rows(pay(data, "actual_vs_predicted_trend"));
  const avpActualKey = valueKey(avpRows, [/actual/]);
  const avpPredKey = numericKeysOf(avpRows, avpRows.length ? labelKeyOf(avpRows) : "name").find((k) => /predict|forecast|expected/i.test(k));
  const avpActual = avpRows.length && avpActualKey ? avpRows.reduce((t, r) => t + Number(r[avpActualKey] ?? 0), 0) : num(pay(data, "actual_vs_predicted_trend"), [/actual/]);
  const avpPred = avpRows.length && avpPredKey ? avpRows.reduce((t, r) => t + Number(r[avpPredKey] ?? 0), 0) : num(pay(data, "actual_vs_predicted_trend"), [/predict|forecast/]);
  const avpDelta = avpActual != null && avpPred ? ((avpActual - avpPred) / avpPred) * 100 : null;

  const carbonScore = num(pay(data, "carbon_sustainability_score"), [/score/, /^total/]);
  const meterHealth = pay(data, "meter_health_and_billing");

  // dg_readings_and_carbon_footprint → { summary: { total_diesel_consumed_litres, total_runtime_hours, average_power_factor,
  //   total_co2_kg }, dg_daily_readings: { data: [...] }, carbon_footprint_trend: { unit, emission_factor,
  //   data: [{ date, diesel_consumed_litres, co2_kg }] } }
  const dgPayload = pay(data, "dg_readings_and_carbon_footprint");
  const dataOf = (sec: unknown): Row[] => {
    const d = find(sec, [/^data$/]);
    return Array.isArray(d) ? d.filter(isObj) : [];
  };
  const dgSummary = find(dgPayload, [/^summary$/]);
  const dgDiesel = num(dgSummary, [/^totaldieselconsumedlitres$/]);
  const dgRuntime = num(dgSummary, [/^totalruntimehours$/]);
  const dgPowerFactor = num(dgSummary, [/^averagepowerfactor$/]);
  const dgCo2 = num(dgSummary, [/^totalco2kg$/]);
  const dgDailyReadings = dataOf(find(dgPayload, [/^dgdailyreadings$/]));
  const carbonSection = find(dgPayload, [/^carbonfootprinttrend$/]);
  const carbonFactor = num(carbonSection, [/^emissionfactor$/]);
  const carbonTrend = dataOf(carbonSection).map((r) => ({
    label: (() => {
      const d = new Date(String(r.date));
      return Number.isNaN(d.getTime()) ? String(r.date ?? "—") : d.toLocaleDateString("en-GB", { day: "2-digit", month: "short" });
    })(),
    value: typeof r.co2_kg === "number" ? r.co2_kg : 0,
  }));
  const carbonTotal = dgCo2 ?? (carbonTrend.length ? carbonTrend.reduce((t, r) => t + r.value, 0) : null);
  // meter_health_and_billing is a bundle of sections, each { title, subtitle, formula, data: [...] }:
  //   meter_health_dashboard, meter_status, meter_coverage, smart_meter_vs_manual, meter_reading_calculations,
  //   meter_edit_critical, device_alerts, utility_anomaly_trend, billing_pipeline, pending_bills_age
  const section = (name: RegExp) => find(meterHealth, [name]);
  const sectionData = (name: RegExp): Row[] => {
    const d = find(section(name), [/^data$/]);
    return Array.isArray(d) ? d.filter(isObj) : [];
  };
  const str = (v: unknown, fallback = "—") => (typeof v === "string" && v.trim() !== "" ? v : fallback);
  const smartSection = section(/^smartmetervsmanual$/);
  const smartShare = num(smartSection, [/^value$/]);
  const smartCount = num(smartSection, [/^smartmeters$/]);
  const manualCount = num(smartSection, [/^manualmeters$/]);
  const coverageSection = section(/^metercoverage$/);
  const coverageValue = num(coverageSection, [/^value$/]);
  const coverageSites = num(coverageSection, [/^totalsites$/]);
  const coverageReporting = num(coverageSection, [/^siteswithreportingmeter$/]);
  const coverageMissing = (() => {
    const list = find(coverageSection, [/^siteswithoutreportingmeter$/]);
    return Array.isArray(list) ? list.filter(isObj).map((r) => str(r.name)) : [];
  })();

  const trendLabelled = labelled(rows(pay(data, "grid_consumption_trend")), [/consum|kwh|units|total|value/]);
  const benchmarkLabelled = labelled(rows(pay(data, "site_benchmark")), [/kwh|sqft|benchmark|intensity|value/]);
  const treeLabelled = labelled(rows(pay(data, "energy_tree")), [/percent|pct|share|value|total/]);
  const treeMax = Math.max(1, ...treeLabelled.map((r) => r.value));
  const treeAsPercent = treeLabelled.every((r) => r.value <= 100);

  // maximum_recorded_power → { title, measure_names, peak, data: [{ hour, label, value }] } — 24 hourly slots, `value` is
  // null for an hour with no reading. A null is a gap in the line, never a 0, and `hour` is not a value.
  const maxPowerPayload = pay(data, "maximum_recorded_power");
  const maxPowerData = find(maxPowerPayload, [/^data$/]);
  const maxPowerSeries = (Array.isArray(maxPowerData) ? maxPowerData : [])
    .filter(isObj)
    .map((r) => ({ label: String(r.label ?? r.hour ?? "—"), value: typeof r.value === "number" ? r.value : null }));
  const maxPowerReadings = maxPowerSeries.filter((r) => r.value != null).map((r) => r.value as number);
  const maxPowerPeak = num(maxPowerPayload, [/^peak$/]) ?? (maxPowerReadings.length ? Math.max(...maxPowerReadings) : null);
  const healthPie = sectionData(/^meterhealthdashboard$/).map((r) => ({ name: str(r.label), value: typeof r.value === "number" ? r.value : 0 }));
  const healthTotal = num(section(/^meterhealthdashboard$/), [/^totalmeters$/]) ?? healthPie.reduce((t, h) => t + h.value, 0);
  const healthFailures = healthPie.filter((h) => /comm|fail/i.test(h.name)).reduce((t, h) => t + h.value, 0);

  const connectivityTone = (status: string): NonNullable<StatListRow["badge"]>["tone"] =>
    /online/i.test(status) ? "green" : /offline/i.test(status) ? "amber" : /comm|fail/i.test(status) ? "red" : "grey";
  const meterStatusRows: StatListRow[] = sectionData(/^meterstatus$/).map((r) => {
    const status = str(r.connectivity_status, "Unknown");
    return { label: `${str(r.name, "Unnamed meter")} · ${str(r.site_name)} · #${String(r.asset_id ?? "")}`, badge: { tone: connectivityTone(status), label: status } };
  });
  const alertsSection = section(/^devicealerts$/);
  const alertCount = num(alertsSection, [/^count$/]);
  const alertList: StatListRow[] = sectionData(/^devicealerts$/).map((r) => ({
    label: `${str(r.name, "Unnamed meter")} · ${str(r.site_name)} · #${String(r.asset_id ?? "")}`,
    badge: { tone: "red", label: humanize(str(r.asset_status, "fault")) },
  }));
  const anomalyRows = sectionData(/^utilityanomalytrend$/).map((r) => ({
    label: str(r.label),
    spikes: typeof r.spikes === "number" ? r.spikes : 0,
    drops: typeof r.drops === "number" ? r.drops : 0,
  }));
  const editRows = sectionData(/^metereditcritical$/);
  const editCount = num(section(/^metereditcritical$/), [/^count$/]);
  const calcRows = sectionData(/^meterreadingcalculations$/);
  const pipelineRows = sectionData(/^billingpipeline$/).map((r) => ({ label: str(r.label), value: typeof r.value === "number" ? r.value : 0 }));
  const agingSection = section(/^pendingbillsage$/);
  const billAge = sectionData(/^pendingbillsage$/).map((r) => ({ label: str(r.label), value: typeof r.value === "number" ? r.value : 0 }));
  const billAgeSubtitle = [
    num(agingSection, [/^totalpending$/]) != null ? `${fmt(num(agingSection, [/^totalpending$/]))} pending` : null,
    num(agingSection, [/^averageagedays$/]) != null ? `avg ${fmt(num(agingSection, [/^averageagedays$/]))} days` : null,
    num(agingSection, [/^oldestagedays$/]) != null ? `oldest ${fmt(num(agingSection, [/^oldestagedays$/]))} days` : null,
  ]
    .filter(Boolean)
    .join(" · ");

  const solarPayload = pay(data, "solar_generation_and_status");
  const solarStatus = facts(solarPayload).find((f) => /status/i.test(f.label));
  const solarStale = typeof solarStatus?.value === "string" && /stale|down|fail|off/i.test(solarStatus.value);
  let solarTrendRows = rows(solarPayload, /trend|generation|monthly|daily/);
  if (!solarTrendRows.length) solarTrendRows = rows(solarPayload);
  const solarTrend = labelled(solarTrendRows, [/unit|generation|kwh|value/]);

  const waterPayload = pay(data, "water_monitoring_and_consumption");
  // water_monitoring_and_consumption → { water_monitoring: { status, score, uptime_percentage, recency_percentage, total_meters,
  //   stale_days, meters: [] }, fresh_vs_recycled_ratio: { unit, total_kl, data: [{ label, value, percentage }] },
  //   consumption_per_occupant: { value, litres_per_occupant_per_day, total_water_kl, occupant_count } }
  const waterMon = find(waterPayload, [/^watermonitoring$/]);
  const waterStatus = typeof find(waterMon, [/^status$/]) === "string" ? String(find(waterMon, [/^status$/])) : null;
  const waterScore = num(waterMon, [/^score$/]);
  const waterUptime = num(waterMon, [/^uptimepercentage$/]);
  const waterRecency = num(waterMon, [/^recencypercentage$/]);
  const waterMeterCount = num(waterMon, [/^totalmeters$/]);
  const waterStaleDays = num(waterMon, [/^staledays$/]);
  const waterMeters = (() => {
    const list = find(waterMon, [/^meters$/]);
    return Array.isArray(list) ? list.filter(isObj) : [];
  })();
  const waterRatio = find(waterPayload, [/^freshvsrecycledratio$/]);
  const waterRatioRows = (() => {
    const d = find(waterRatio, [/^data$/]);
    return Array.isArray(d) ? d.filter(isObj) : [];
  })();
  const waterRatioValue = (label: RegExp) => {
    const r = waterRatioRows.find((x) => label.test(String(x.label ?? "").toLowerCase()));
    return r && typeof r.value === "number" ? r.value : null;
  };
  const waterFresh = waterRatioValue(/fresh/);
  const waterRecycled = waterRatioValue(/recycl/);
  const waterTotalKl = num(waterRatio, [/^totalkl$/]);
  const waterOccupantSection = find(waterPayload, [/^consumptionperoccupant$/]);
  const waterPerOccupant = num(waterOccupantSection, [/^value$/]);
  const waterLitresPerDay = num(waterOccupantSection, [/^litresperoccupantperday$/]);
  const waterOccupants = num(waterOccupantSection, [/^occupantcount$/]);
  const waterConsumedKl = num(waterOccupantSection, [/^totalwaterkl$/]);
  const waterStatusTone = (st: string | null): NonNullable<StatListRow["badge"]>["tone"] =>
    /healthy/i.test(st ?? "") ? "green" : /degraded/i.test(st ?? "") ? "amber" : /critical/i.test(st ?? "") ? "red" : "grey";
  const stpEfficiency = num(pay(data, "stp_monitoring"), [/efficiency/]);

  // meter_dark_and_customer_consumption → { …, customer_consumption_records: { count, data: [{ customer_name, reading_types,
  //   period_from, period_to, consumption, adjusted_consumption, amount, status, … }] } }
  const consumptionSection = find(pay(data, "meter_dark_and_customer_consumption"), [/^customerconsumptionrecords$/]);
  const recordsTotal = num(consumptionSection, [/^count$/]);
  const allRecords = (() => {
    const d = find(consumptionSection, [/^data$/]);
    return Array.isArray(d) ? d.filter(isObj) : [];
  })();
  const RECORD_LIMIT = 200; // the endpoint can return thousands of rows — render the first batch only
  const records = allRecords.slice(0, RECORD_LIMIT);
  const shortDate = (v: unknown) => {
    const d = new Date(String(v));
    return typeof v === "string" && !Number.isNaN(d.getTime()) ? d.toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" }) : "—";
  };
  // last_two_days_before_dark → { count, gap_days, data: [{ asset_id, name, site_name, last_reading_date, days_dark,
  //   readings: [{ date, measure, opening, reading, consumption, read_at }] }] }. One bar per reading taken on a meter's last
  //   two reading days; duplicate (date, measure) rows for a meter keep the largest consumption.
  const darkSection = find(pay(data, "meter_dark_and_customer_consumption"), [/^lasttwodaysbeforedark$/]);
  const darkCount = num(darkSection, [/^count$/]);
  const darkGapDays = num(darkSection, [/^gapdays$/]);
  const darkMeters = (() => {
    const d = find(darkSection, [/^data$/]);
    return Array.isArray(d) ? d.filter(isObj) : [];
  })();
  const darkBars = darkMeters
    .flatMap((m) => {
      const readings = (Array.isArray(m.readings) ? m.readings : []).filter(isObj);
      const days = [...new Set(readings.map((r) => String(r.date)))].sort().reverse().slice(0, 2);
      const best = new Map<string, number>();
      readings
        .filter((r) => days.includes(String(r.date)) && typeof r.consumption === "number")
        .forEach((r) => {
          const key = `${String(r.date)}|${String(r.measure)}`;
          best.set(key, Math.max(best.get(key) ?? -Infinity, r.consumption as number));
        });
      return [...best.entries()].map(([key, value]) => {
        const [date, measure] = key.split("|");
        return { label: `${shortDate(date)} · ${str(m.name)} · ${measure}`, value };
      });
    })
    .sort((x, y) => y.value - x.value);
  const darkOverYear = darkMeters.filter((m) => typeof m.days_dark === "number" && m.days_dark > 365).length;
  const statusTone = (st: string): "green" | "amber" | "red" | "grey" =>
    /paid|done|sent|synced|complete|approved/i.test(st) ? "green" : /pending|created|draft|open/i.test(st) ? "amber" : /fail|reject|error|cancel/i.test(st) ? "red" : "grey";
  const recordColumns: DataTableColumn<Row>[] = [
    { key: "customer_name", header: "Client", render: (r) => <span className="font-semibold text-brand-text">{str(r.customer_name)}</span> },
    { key: "reading_types", header: "Reading Type", render: (r) => str(r.reading_types) },
    { key: "period_from", header: "From Date", render: (r) => shortDate(r.period_from) },
    { key: "period_to", header: "To Date", render: (r) => shortDate(r.period_to) },
    {
      key: "amount",
      header: "Amount",
      render: (r) => (typeof r.amount === "number" ? `₹${r.amount.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}` : "—"),
    },
    {
      key: "status",
      header: "Status",
      render: (r) => {
        const st = str(r.status);
        return <TableBadge tone={statusTone(st)}>{humanize(st)}</TableBadge>;
      },
    },
  ];

  // ---------------------------------------------------------------- Alerts (derived from the loaded data)
  const alerts: string[] = [];
  if (solarStale) alerts.push(`Solar status: ${String(solarStatus?.value)}`);
  if (sourceData.length && sourcesOff > 0) alerts.push(`${sourcesOff} of ${sourceData.length} energy sources not producing data`);
  if (healthFailures > 0) alerts.push(`${fmt(healthFailures)} meters in communication failure`);
  if (waterStatus && !/healthy/i.test(waterStatus)) alerts.push(`Water monitoring: ${waterStatus}`);
  (Object.keys(errors) as UtilityEndpoint[]).forEach((ep) => alerts.push(`${humanize(ep)} unavailable`));

  const energyItems = [
    gridItem(
      "ut-alerts",
      0,
      0,
      12,
      2,
      <div className="h-full rounded-2xl bg-[#F5F4F0] px-5 py-3">
        <div className="mb-2 flex items-center gap-2 text-[11px] font-bold uppercase tracking-wide text-[#1A1A18]">
          <AlertTriangle className="h-3.5 w-3.5" /> Utility Alerts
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
      "ut-sources",
      0,
      2,
      12,
      5,
      sourceData.length === 0 ? (
        empty("Generation sources by status", undefined, "generation_sources_status")
      ) : (
        <BarChartCard
          title="Generation sources by status"
          subtitle={`${sourcesActive} active, ${sourcesStale} stale, ${sourcesOff} not producing data out of ${sourceData.length}`}
          data={sourceData}
          categoryKey="source"
          series={[{ dataKey: "score", name: "Live signal" }]}
          categoryColors={sourceData.map((d) => (d.score === 1 ? growth : d.score === 0.4 ? warning : "#D3D1C7"))}
          insight={sourcesOff > 0 ? `${sourcesOff} of ${sourceData.length} energy sources aren't producing usable data.` : undefined}
          className="h-full overflow-auto"
        />
      )
    ),
    gridItem("ut-electricity", 0, 7, 4, 3, sourceCard("Electricity", "Grid power", [[/electric|grid/]])),
    gridItem("ut-dg", 4, 7, 4, 3, sourceCard("DG (Diesel Generator)", "Diesel generator", [[/^dg|diesel/]])),
    gridItem("ut-solar-card", 8, 7, 4, 3, sourceCard("Solar", "Solar generation", [[/solar/]])),
    gridItem("ut-wind", 0, 10, 4, 3, sourceCard("Wind", "Wind generation", [[/wind/]])),
    gridItem("ut-hydro", 4, 10, 4, 3, sourceCard("Hydro", "Hydro generation", [[/hydro/]])),
    gridItem("ut-external", 8, 10, 4, 3, sourceCard("External Purchase", "Power bought from outside", [[/external|purchase/]])),
    gridItem(
      "ut-cost",
      0,
      13,
      3,
      3,
      <StatHeroCard tone="purple" label="Total Utility Cost" value={heroValue(inr(totalCost), "utility_cost_summary")} accent="warning" subtitle={totalCost != null ? "Across all utility types" : emptyMessage("utility_cost_summary")} className="h-full" />
    ),
    gridItem(
      "ut-predictive",
      3,
      13,
      3,
      3,
      <StatHeroCard
        tone="teal"
        label="Actual vs Predicted"
        value={heroValue(fmt(avpActual), "actual_vs_predicted_trend")}
        accent="info"
        subtitle={avpActual != null && avpPred ? `${fmt(Math.abs(avpDelta ?? 0))}% ${(avpDelta ?? 0) <= 0 ? "under" : "over"} the ${fmt(avpPred)} forecast` : emptyMessage("actual_vs_predicted_trend")}
        className="h-full"
      />
    ),
    gridItem(
      "ut-carbon-score",
      6,
      13,
      3,
      3,
      <StatHeroCard tone="peach" label="Carbon Score" value={heroValue(carbonScore != null ? `${fmt(carbonScore)}/100` : "—", "carbon_sustainability_score")} accent="neutral" subtitle={carbonScore != null ? "Sustainability score" : emptyMessage("carbon_sustainability_score")} progress={carbonScore ?? undefined} className="h-full" />
    ),
    gridItem(
      "ut-smart-meter",
      9,
      13,
      3,
      3,
      <StatHeroCard tone="blue" label="Smart Meter vs Manual" value={heroValue(smartShare != null ? `${fmt(smartShare)}%` : "—", "meter_health_and_billing")} accent="warning" subtitle={smartShare != null ? `${fmt(smartCount)} smart · ${fmt(manualCount)} manual meters` : emptyMessage("meter_health_and_billing")} className="h-full" />
    ),
    gridItem(
      "ut-elec-trend",
      0,
      16,
      6,
      6,
      trendLabelled.length === 0 ? (
        empty("Electricity Consumption Trend", "Is consumption normal?", "grid_consumption_trend")
      ) : (
        <BarChartCard title="Electricity Consumption Trend" subtitle="Is consumption normal?" data={trendLabelled.map((r) => ({ label: r.label, value: r.value }))} categoryKey="label" series={[{ dataKey: "value", name: "kWh" }]} seriesColors={[purple]} className="h-full overflow-auto" />
      )
    ),
    gridItem(
      "ut-benchmark",
      6,
      16,
      6,
      6,
      benchmarkLabelled.length === 0 ? (
        empty("Site Benchmark", "Which site is inefficient?", "site_benchmark")
      ) : (
        <BarChartCard title="Site Benchmark" subtitle="Which site is inefficient?" showInfoIcon data={benchmarkLabelled.map((r) => ({ label: r.label, value: r.value }))} categoryKey="label" series={[{ dataKey: "value", name: "Consumption" }]} categoryColors={[growth, blue, danger, warning]} className="h-full overflow-auto" />
      )
    ),
    gridItem(
      "ut-energy-tree",
      0,
      22,
      6,
      5,
      treeLabelled.length === 0 ? (
        empty("Energy Tree", "Total · Mains · DG", "energy_tree")
      ) : (
        <ProgressListCard
          title="Energy Tree"
          subtitle="Total · Mains · DG"
          className="h-full overflow-auto"
          sections={[
            {
              rows: treeLabelled.map((r, i) => ({
                label: r.label,
                value: treeAsPercent ? `${fmt(r.value)}%` : fmt(r.value),
                percent: Math.round(treeAsPercent ? r.value : (r.value / treeMax) * 100),
                color: [purple, blue, danger, olive][i % 4],
              })),
            },
          ]}
        />
      )
    ),
    gridItem(
      "ut-max-power",
      0,
      27,
      12,
      5,
      maxPowerReadings.length > 0 ? (
        <AreaTrendChartCard
          title="Maximum Recorded Power"
          subtitle={maxPowerPeak != null ? `Peak ${fmt(maxPowerPeak)} across the day` : "Peak power draw across the day"}
          // null values stay null so the line breaks where no reading exists instead of dropping to 0
          data={maxPowerSeries.map((r) => ({ label: r.label, value: r.value as unknown as number }))}
          categoryKey="label"
          valueKey="value"
          color={VEDA_COLORS.purple}
          className="h-full overflow-auto"
        />
      ) : maxPowerSeries.length > 0 ? (
        <EmptyStateCard title="Maximum Recorded Power" subtitle="Peak power draw across the day" message="No power readings were recorded for the selected period." className="h-full" />
      ) : (
        empty("Maximum Recorded Power", "Peak power draw across the day", "maximum_recorded_power")
      )
    ),
    gridItem(
      "ut-meter-health",
      6,
      22,
      6,
      5,
      healthPie.length === 0 ? (
        empty("Meter Health", "Online / Offline / Missing / Communication Failure", "meter_health_and_billing")
      ) : (
        <PieChartCard {...VEDA_PIE_PROPS} title="Meter Health" subtitle="Online / Offline / Missing / Communication Failure" showInfoIcon data={healthPie} centerLabel={fmt(healthTotal)} insight={healthFailures > 0 ? "A meter in communication failure contributes no data to any consumption trend." : undefined} className="h-full overflow-auto" />
      )
    ),
    gridItem(
      "ut-carbon-trend",
      0,
      33,
      12,
      5,
      carbonTrend.length < 2 ? (
        empty("Carbon Footprint Trend", "Emissions from DG usage over time", "dg_readings_and_carbon_footprint")
      ) : (
        <AreaTrendChartCard
          title="Carbon Footprint Trend"
          subtitle={`${carbonTotal != null ? `${fmt(carbonTotal)} kg CO₂` : "kg CO₂"} from DG diesel${carbonFactor != null ? ` · ${fmt(carbonFactor)} kg per litre` : ""}`}
          data={carbonTrend}
          categoryKey="label"
          valueKey="value"
          unit=" kg CO₂"
          color={VEDA_COLORS.growth}
          className="h-full overflow-auto"
        />
      )
    ),
    // gridItem(
    //   "ut-anomaly",
    //   0,
    //   33,
    //   12,
    //   5,
    //   anomalyRows.length === 0 ? (
    //     empty("Utility Anomaly Trend", "Unusual consumption spikes and drops over time", "meter_health_and_billing")
    //   ) : (
    //     <BarChartCard
    //       title="Utility Anomaly Trend"
    //       subtitle="Daily readings far from a meter's normal consumption, by month"
    //       data={anomalyRows.map((r) => ({ month: r.label, spikes: r.spikes, drops: r.drops }))}
    //       categoryKey="month"
    //       stacked
    //       series={[{ dataKey: "spikes", name: "Spikes" }, { dataKey: "drops", name: "Drops" }]}
    //       seriesColors={[danger, blue]}
    //       className="h-full overflow-auto"
    //     />
    //   )
    // ),
    gridItem(
      "ut-meter-coverage",
      0,
      38,
      12,
      6,
      coverageValue == null && coverageSites == null ? (
        empty("Meter Coverage", "Sites with a meter installed and reporting", "meter_health_and_billing")
      ) : (
        <StatListCard
          title="Meter Coverage"
          subtitle="Share of sites that actually have a meter installed and reporting"
          className="h-full overflow-auto"
          maxRows={8}
          rows={[]}
          note={typeof find(coverageSection, [/^formula$/]) === "string" ? String(find(coverageSection, [/^formula$/])) : undefined}
          sections={[
            {
              heading: "Coverage",
              rows: [
                { label: "Coverage", value: coverageValue != null ? `${fmt(coverageValue)}%` : "—" },
                { label: "Sites with a reporting meter", value: `${fmt(coverageReporting)} of ${fmt(coverageSites)}` },
              ],
            },
            ...(coverageMissing.length ? [{ heading: `Sites without a reporting meter · ${coverageMissing.length}`, rows: coverageMissing.map((n) => ({ label: n })) }] : []),
          ]}
        />
      )
    ),
    gridItem(
      "ut-device-alerts",
      0,
      44,
      12,
      4,
      alertList.length === 0 ? (
        empty("Device Alerts", "Meters currently reporting a fault", "meter_health_and_billing")
      ) : (
        <StatListCard title="Device Alerts" subtitle={`${fmt(alertCount ?? alertList.length)} meters reporting a fault`} className="h-full overflow-auto" maxRows={6} rows={alertList} />
      )
    ),
  ];

  const waterItems = [
    gridItem(
      "ut-water-down",
      0,
      0,
      12,
      3,
      waterStatus == null && waterMeterCount == null ? (
        empty("Water monitoring status", undefined, "water_monitoring_and_consumption")
      ) : (
        <HighlightStatCard
          title={`Water monitoring: ${waterStatus ?? "Unknown"}`}
          subtitle="Overall water system status"
          value={`${fmt(waterMeterCount)} meters`}
          valueCaption="registered"
          tone={/healthy/i.test(waterStatus ?? "") ? "success" : /critical/i.test(waterStatus ?? "") ? "error" : "warning"}
          description={
            waterMeterCount === 0
              ? "No water meters are registered, so 0 KL readings reflect missing equipment — not zero consumption."
              : `Health score ${waterScore != null ? `${fmt(waterScore)}/100` : "not available"} · a meter is stale when not read within ${fmt(waterStaleDays)} days.`
          }
          className="h-full overflow-auto"
        />
      )
    ),
    gridItem(
      "ut-water-monitor",
      0,
      3,
      6,
      5,
      waterStatus == null && waterMeterCount == null ? (
        empty("Water Monitoring", "Overall water system status", "water_monitoring_and_consumption")
      ) : (
        <StatListCard
          title="Water Monitoring"
          subtitle="Overall water system status"
          className="h-full overflow-auto"
          maxRows={8}
          rows={[]}
          sections={[
            {
              heading: "Status",
              rows: [
                { label: "Status", badge: { tone: waterStatusTone(waterStatus), label: waterStatus ?? "Unknown" } },
                { label: "Health score", value: waterScore != null ? `${fmt(waterScore)}/100` : "—" },
                { label: "Meter uptime", value: waterUptime != null ? `${fmt(waterUptime)}%` : "—" },
                { label: "Reading recency", value: waterRecency != null ? `${fmt(waterRecency)}%` : "—" },
                { label: "Total meters", value: fmt(waterMeterCount) },
                { label: "Stale after", value: waterStaleDays != null ? `${fmt(waterStaleDays)} days` : "—" },
              ],
            },
            ...(waterMeters.length
              ? [{ heading: `Meters · ${waterMeters.length}`, rows: waterMeters.map((m, i) => ({ label: `${str(m.name ?? m.meter_name, `Meter ${i + 1}`)} #${String(m.asset_id ?? i)}`, value: typeof m.status === "string" ? m.status : undefined })) }]
              : []),
          ]}
        />
      )
    ),
    gridItem(
      "ut-water-fresh",
      6,
      3,
      3,
      5,
      <StatHeroCard
        tone="purple"
        label="Fresh vs Recycled"
        value={heroValue(waterFresh != null ? `${fmt(waterFresh)} KL` : "—", "water_monitoring_and_consumption")}
        accent="neutral"
        subtitle={waterFresh != null ? `Fresh · ${fmt(waterRecycled)} KL recycled · ${fmt(waterTotalKl)} KL total` : "Not reported by the API"}
        className="h-full"
      />
    ),
    gridItem(
      "ut-water-occupant",
      9,
      3,
      3,
      5,
      <StatHeroCard
        tone="teal"
        label="Per Occupant"
        value={heroValue(waterPerOccupant != null ? `${fmt(waterPerOccupant)} KL` : waterLitresPerDay != null ? `${fmt(waterLitresPerDay)} L/day` : "—", "water_monitoring_and_consumption")}
        accent="neutral"
        subtitle={waterPerOccupant != null || waterLitresPerDay != null ? "Water use per person on site" : `${fmt(waterConsumedKl)} KL over ${fmt(waterOccupants)} occupants — no per-occupant figure yet`}
        className="h-full"
      />
    ),
  ];

  const stpItems = [
    gridItem("ut-stp", 0, 0, 6, 6, factsCard("STP Monitoring", "Sewage Treatment Plant", "stp_monitoring", undefined, 8)),
    gridItem(
      "ut-stp-efficiency",
      6,
      0,
      6,
      6,
      <StatHeroCard tone="teal" label="STP Treatment Efficiency" value={heroValue(stpEfficiency != null ? `${fmt(stpEfficiency)}%` : "—", "stp_monitoring")} accent="success" subtitle={stpEfficiency != null ? "Treated vs received wastewater" : "Not reported by the API"} progress={stpEfficiency ?? undefined} className="h-full" />
    ),
  ];

  const readingsItems = [
    gridItem(
      "ut-dg-diesel",
      0,
      0,
      4,
      3,
      <StatHeroCard tone="purple" label="Diesel Consumed" value={heroValue(dgDiesel != null ? `${fmt(dgDiesel)} L` : "—", "dg_readings_and_carbon_footprint")} accent="neutral" subtitle={dgDiesel != null ? "Total diesel used by the DG in this period" : emptyMessage("dg_readings_and_carbon_footprint")} className="h-full" />
    ),
    gridItem(
      "ut-dg-runtime",
      4,
      0,
      4,
      3,
      <StatHeroCard tone="teal" label="Runtime" value={heroValue(dgRuntime != null ? `${fmt(dgRuntime)} hrs` : "—", "dg_readings_and_carbon_footprint")} accent="info" subtitle={dgRuntime != null ? "Total generator running hours" : emptyMessage("dg_readings_and_carbon_footprint")} className="h-full" />
    ),
    gridItem(
      "ut-dg-power-factor",
      8,
      0,
      4,
      3,
      <StatHeroCard
        tone="blue"
        label="Average Power Factor"
        value={heroValue(dgPowerFactor != null ? dgPowerFactor.toFixed(2) : "—", "dg_readings_and_carbon_footprint")}
        accent="warning"
        subtitle={dgPowerFactor != null ? "Mean power factor across DG readings" : dgSummary !== undefined ? "No power factor readings recorded" : emptyMessage("dg_readings_and_carbon_footprint")}
        className="h-full"
      />
    ),
    // gridItem(
    //   "ut-dg-log",
    //   0,
    //   3,
    //   6,
    //   6,
    //   dgDailyReadings.length === 0 ? (
    //     <EmptyStateCard title="DG Daily Log" subtitle="Raw daily fuel and runtime readings" message={dgSummary === undefined ? emptyMessage("dg_readings_and_carbon_footprint") : "No daily DG log entries were recorded for the selected period."} className="h-full" />
    //   ) : (
    //     <DataTableCard
    //       title="DG Daily Log"
    //       subtitle="Raw daily fuel and runtime readings"
    //       columns={Object.keys(dgDailyReadings[0]).filter((k) => !/(^|_)id$/i.test(k)).slice(0, 6).map((k) => ({ key: k, header: humanize(k), render: (r: Row) => (typeof r[k] === "number" ? fmt(r[k] as number) : String(r[k] ?? "—")) }))}
    //       data={dgDailyReadings}
    //       getRowKey={(r) => JSON.stringify(r)}
    //       className="h-full overflow-auto"
    //     />
    //   )
    // ),
    gridItem(
      "ut-anomaly",
      0,
      3,
      6,
      6,
      anomalyRows.length === 0 ? (
        empty("Utility Anomaly Trend", "Unusual consumption spikes and drops over time", "meter_health_and_billing")
      ) : (
        <BarChartCard
          title="Utility Anomaly Trend"
          subtitle="Daily readings far from a meter's normal consumption, by month"
          data={anomalyRows.map((r) => ({ month: r.label, spikes: r.spikes, drops: r.drops }))}
          categoryKey="month"
          stacked
          series={[{ dataKey: "spikes", name: "Spikes" }, { dataKey: "drops", name: "Drops" }]}
          seriesColors={[danger, blue]}
          className="h-full overflow-auto"
        />
      )
    ),
    gridItem(
      "ut-meter-status",
      6,
      3,
      6,
      6,
      meterStatusRows.length === 0 ? (
        empty("Meter Status", "Current status and last reading of every meter", "meter_health_and_billing")
      ) : (
        <StatListCard title="Meter Status" subtitle={`${fmt(meterStatusRows.length)} meters · connectivity health`} className="h-full overflow-auto" maxRows={8} rows={meterStatusRows} />
      )
    ),
    gridItem(
      "ut-meter-sequence",
      0,
      9,
      12,
      6,
      editRows.length === 0 ? (
        <EmptyStateCard title="Meter edit — reading sequence" subtitle="Manually edited readings that break the expected sequence" message={meterHealth === undefined ? emptyMessage("meter_health_and_billing") : "No edited readings break the sequence in this period."} className="h-full" />
      ) : (
        <BarChartCard
          title="Meter edit — reading sequence"
          subtitle={`${fmt(editCount ?? editRows.length)} flagged · edited reading lower than the previous one`}
          data={editRows.map((r) => ({ meter: `${str(r.meter_name)} · ${str(r.reading_date)}`, previous: Number(r.previous_reading ?? 0), edited: Number(r.edited_reading ?? 0) }))}
          categoryKey="meter"
          series={[{ dataKey: "previous", name: "Previous reading" }, { dataKey: "edited", name: "Edited reading" }]}
          seriesColors={[blue, danger]}
          insight={`Reading dropped by ${fmt(Number(editRows[0].drop ?? 0))} on the first flagged edit — any total from this meter is unreliable.`}
          insightTone="error"
          className="h-full overflow-auto"
        />
      )
    ),
  ];

  const requestItems = [
    gridItem(
      "ut-pipeline",
      0,
      0,
      12,
      4,
      pipelineRows.length === 0 ? (
        empty("Billing Pipeline", "Meter Reading → UMR → Bill → SAP", "meter_health_and_billing")
      ) : (
        <StatListCard title="Billing Pipeline" subtitle="Read → Validated → Invoiced → Sent" className="h-full overflow-auto" rows={pipelineRows.map((r) => ({ label: r.label, value: fmt(r.value) }))} />
      )
    ),
    // gridItem("ut-duplicates", 0, 4, 12, 6, noEndpoint("Duplicate billing rows", "Same entity, dates and amount repeated")),
    gridItem(
      "ut-bill-age",
      0,
      10,
      12,
      6,
      billAge.length === 0 ? (
        empty("Age of pending bills", "A slow drip, or one old backlog?", "meter_health_and_billing")
      ) : (
        <BarChartCard title="Age of pending bills" subtitle={billAgeSubtitle || "A slow drip, or one old backlog?"} data={billAge.map((r) => ({ band: r.label, count: r.value }))} categoryKey="band" series={[{ dataKey: "count", name: "Bills" }]} categoryColors={[growth, blue, warning, danger, purple]} className="h-full overflow-auto" />
      )
    ),
    gridItem(
      "ut-consumption-records",
      0,
      16,
      12,
      6,
      records.length === 0 ? (
        empty("Customer Consumption Records", "Client · Reading type · Period · Amount · Status", "meter_dark_and_customer_consumption")
      ) : (
        <DataTableCard
          title="Customer Consumption Records"
          subtitle={`Client · Reading type · Period · Amount · Status${recordsTotal != null && recordsTotal > records.length ? ` — showing first ${fmt(records.length)} of ${fmt(recordsTotal)}` : ""}`}
          columns={recordColumns}
          data={records}
          getRowKey={(r) => `${String(r.customer_id)}-${String(r.unit_id)}-${String(r.period_from)}-${String(r.reading_types)}`}
          className="h-full overflow-auto"
        />
      )
    ),
  ];

  // Columns: Client · Meter No. · Adj. Factor · Rate/kWh · Actual Consumption · Total Consumption · Amount
  //   Client ← meter_name · Meter No. ← asset_id · Adj. Factor ← multiplier · Rate ← rate
  //   Actual ← consumption (current − previous reading) · Total ← billed_consumption (actual × multiplier) · Amount ← amount
  const precise = (v: unknown) => (typeof v === "number" ? v.toLocaleString("en-IN", { maximumFractionDigits: 10 }) : "—");
  const calcColumns: DataTableColumn<Row>[] = [
    { key: "meter_name", header: "Client", render: (r) => <span className="font-semibold text-brand-text">{str(r.meter_name)}</span> },
    { key: "asset_id", header: "Meter No.", render: (r) => (r.asset_id != null ? String(r.asset_id) : "—") },
    { key: "multiplier", header: "Adj. Factor", render: (r) => precise(r.multiplier) },
    { key: "rate", header: "Rate/kWh", render: (r) => (typeof r.rate === "number" ? `₹${precise(r.rate)}` : "—") },
    { key: "consumption", header: "Actual Consumption", render: (r) => precise(r.consumption) },
    { key: "billed_consumption", header: "Total Consumption", render: (r) => precise(r.billed_consumption) },
    {
      key: "amount",
      header: "Amount",
      render: (r) => (typeof r.amount === "number" ? `₹${r.amount.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}` : "—"),
    },
  ];
  const calcItems = [
    gridItem(
      "ut-calc",
      0,
      0,
      12,
      5,
      calcRows.length === 0 ? (
        empty("Meter reading calculations", "How a raw reading becomes a billed amount", "meter_health_and_billing")
      ) : (
        <DataTableCard title="Meter reading calculations" subtitle="Actual consumption (current − previous reading) × adjustment factor = total consumption · × rate = amount" columns={calcColumns} data={calcRows} getRowKey={(r) => `${String(r.asset_id)}-${String(r.billing_cycle)}-${String(r.measure)}`} className="h-full overflow-auto" />
      )
    ),
  ];

  // ev_charging_status → { status, window_days, window_start, last_session_date, days_since_last_session, sessions_in_window,
  //   units_in_window_kwh, amount_in_window, active_sites, dormant_sites, sites: [{ site_name, status, last_session_date, … }] }
  const ev = pay(data, "ev_charging_status");
  const evStatus = typeof find(ev, [/^status$/]) === "string" ? String(find(ev, [/^status$/])) : null;
  const evWindowDays = num(ev, [/^windowdays$/]);
  const evWindowStart = find(ev, [/^windowstart$/]);
  const evLastSession = find(ev, [/^lastsessiondate$/]);
  const evDaysSince = num(ev, [/^dayssincelastsession$/]);
  const evSessions = num(ev, [/^sessionsinwindow$/]);
  const evUnits = num(ev, [/^unitsinwindowkwh$/]);
  const evAmount = num(ev, [/^amountinwindow$/]);
  const evActiveSites = num(ev, [/^activesites$/]);
  const evDormantSites = num(ev, [/^dormantsites$/]);
  const evSites = (() => {
    const list = find(ev, [/^sites$/]);
    return Array.isArray(list) ? list.filter(isObj) : [];
  })();
  const evNotConfigured = evSites.filter((x) => /not configured/i.test(String(x.status))).length;
  const evTone = (st: string): NonNullable<StatListRow["badge"]>["tone"] => (/active/i.test(st) && !/inactive/i.test(st) ? "green" : /dormant/i.test(st) ? "amber" : "grey");
  const evHeroTone = /^active/i.test(evStatus ?? "") ? "success" : /dormant/i.test(evStatus ?? "") ? "warning" : "neutral";
  const evWindowLabel = evWindowDays != null ? `last ${fmt(evWindowDays)} days` : "the window";
  const evItems = [
    gridItem(
      "ut-ev-status",
      0,
      0,
      3,
      3,
      <StatHeroCard tone="purple" label="EV Charging Status" value={heroValue(evStatus ?? "—", "ev_charging_status")} accent={evHeroTone} subtitle={evStatus ? (evLastSession ? `Last session ${shortDate(evLastSession)}` : "No session ever recorded") : emptyMessage("ev_charging_status")} className="h-full" />
    ),
    gridItem("ut-ev-sessions", 3, 0, 3, 3, <StatHeroCard tone="teal" label="Sessions" value={heroValue(fmt(evSessions), "ev_charging_status")} accent="info" subtitle={`Charging sessions in the ${evWindowLabel}`} className="h-full" />),
    gridItem("ut-ev-units", 6, 0, 3, 3, <StatHeroCard tone="blue" label="Units Charged" value={heroValue(evUnits != null ? `${fmt(evUnits)} kWh` : "—", "ev_charging_status")} accent="neutral" subtitle={`Energy delivered in the ${evWindowLabel}`} className="h-full" />),
    gridItem("ut-ev-amount", 9, 0, 3, 3, <StatHeroCard tone="peach" label="Amount" value={heroValue(evAmount != null ? inr(evAmount) : "—", "ev_charging_status")} accent="warning" subtitle={`Billed in the ${evWindowLabel}`} className="h-full" />),
    gridItem(
      "ut-ev-summary",
      0,
      3,
      5,
      6,
      evStatus == null ? (
        empty("EV module summary", "Is the EV charging module in use?", "ev_charging_status")
      ) : (
        <StatListCard
          title="EV module summary"
          subtitle="Is the EV charging module in use?"
          className="h-full overflow-auto"
          rows={[
            { label: "Status", badge: { tone: evTone(evStatus), label: evStatus } },
            { label: "Last session", value: evLastSession ? shortDate(evLastSession) : "Never" },
            { label: "Days since last session", value: evDaysSince != null ? fmt(evDaysSince) : "—" },
            { label: "Window", value: evWindowDays != null ? `${fmt(evWindowDays)} days from ${shortDate(evWindowStart)}` : "—" },
            { label: "Active sites", value: fmt(evActiveSites) },
            { label: "Dormant sites", value: fmt(evDormantSites) },
            { label: "Not configured sites", value: fmt(evNotConfigured) },
          ]}
          note="Active = a session in the window · Dormant = none in the window · Not configured = no session ever recorded."
        />
      )
    ),
    gridItem(
      "ut-ev-sites",
      5,
      3,
      7,
      6,
      evSites.length === 0 ? (
        empty("EV charging by site", "Status of every site", "ev_charging_status")
      ) : (
        <StatListCard
          title="EV charging by site"
          subtitle={`${fmt(evSites.length)} sites`}
          className="h-full overflow-auto"
          maxRows={9}
          rows={evSites.map((x) => {
            const st = str(x.status, "Unknown");
            return { label: `${str(x.site_name).trim()} #${String(x.site_id ?? "")}`, badge: { tone: evTone(st), label: st } };
          })}
        />
      )
    ),
  ];

  const solarItems = [
    gridItem(
      "ut-solar-trend",
      0,
      0,
      12,
      6,
      solarTrend.length < 2 ? (
        empty("Solar Generation Trend", undefined, "solar_generation_and_status")
      ) : (
        // A trend line (flat at 0 when nothing was generated) instead of bars: an all-zero bar chart renders as an empty panel.
        <AreaTrendChartCard
          title="Solar Generation Trend"
          subtitle={[
            solarStatus ? `Status: ${String(solarStatus.value)}` : null,
            solarTrend.every((r) => r.value === 0) ? "No generation recorded in this period" : null,
          ]
            .filter(Boolean)
            .join(" · ") || "Generation over time"}
          data={solarTrend.map((r) => ({ label: r.label, value: r.value }))}
          categoryKey="label"
          valueKey="value"
          unit=" units"
          color={VEDA_COLORS.warning}
          insight={solarStale ? "Solar data looks stale — check the inverter / data feed before trusting this series." : undefined}
          insightTone="error"
          className="h-full overflow-auto"
        />
      )
    ),
    // gridItem("ut-solar-status", 7, 0, 5, 6, factsCard("Solar status", "Latest reading and carbon saved", "solar_generation_and_status", solarPayload, 8)),
    gridItem(
      "ut-dark-readings",
      0,
      6,
      12,
      7,
      darkBars.length === 0 ? (
        empty("The last two days before it went dark", "Final real readings before a meter stopped reporting", "meter_dark_and_customer_consumption")
      ) : (
        <BarChartCard
          title="The last two days before it went dark"
          subtitle={`${darkCount != null ? `${fmt(darkCount)} meters` : "Meters"} stopped reporting${darkGapDays != null ? ` for more than ${fmt(darkGapDays)} days` : ""} — final readings before the gap`}
          orientation="horizontal"
          data={darkBars.map((b) => ({ reading: b.label, consumption: b.value }))}
          categoryKey="reading"
          series={[{ dataKey: "consumption", name: "Consumption" }]}
          insight={darkOverYear > 0 ? `${fmt(darkOverYear)} of these meters have been dark for over a year.` : undefined}
          insightTone="warning"
          className="h-full overflow-auto"
        />
      )
    ),
  ];

  return (
    <div className="space-y-6">
      <ModuleSection activeSection={activeSection} id="Energy" storageKey="utilityEnergyGrid-v7" moduleKey="utility" subTab="Energy" items={energyItems} visibleKeys={visibleKeys} registerRef={registerRef} equalGroups={[["ut-electricity", "ut-dg", "ut-solar-card"], ["ut-wind", "ut-hydro", "ut-external"], ["ut-cost", "ut-predictive", "ut-carbon-score", "ut-smart-meter"], ["ut-elec-trend", "ut-benchmark"], ["ut-energy-tree", "ut-meter-health"]]} />
      <ModuleSection activeSection={activeSection} id="Water" storageKey="utilityWaterGrid-v3" moduleKey="utility" subTab="Water" items={waterItems} visibleKeys={visibleKeys} registerRef={registerRef} equalGroups={[["ut-water-monitor", "ut-water-fresh", "ut-water-occupant"]]} />
      <ModuleSection activeSection={activeSection} id="STP" storageKey="utilityStpGrid-v2" moduleKey="utility" subTab="STP" items={stpItems} visibleKeys={visibleKeys} registerRef={registerRef} equalGroups={[["ut-stp", "ut-stp-efficiency"]]} />
      <ModuleSection activeSection={activeSection} id="Daily Readings" storageKey="utilityReadingsGrid-v7" moduleKey="utility" subTab="Daily Readings" items={readingsItems} visibleKeys={visibleKeys} registerRef={registerRef} equalGroups={[["ut-dg-diesel", "ut-dg-runtime", "ut-dg-power-factor"], ["ut-anomaly", "ut-meter-status"]]} />
      <ModuleSection activeSection={activeSection} id="Utility Request" storageKey="utilityRequestGrid-v3" moduleKey="utility" subTab="Utility Request" items={requestItems} visibleKeys={visibleKeys} registerRef={registerRef} />
      <ModuleSection activeSection={activeSection} id="Utility Consumption" storageKey="utilityCalcGrid-v2" moduleKey="utility" subTab="Utility Consumption" items={calcItems} visibleKeys={visibleKeys} registerRef={registerRef} />
      <ModuleSection activeSection={activeSection} id="EV Consumption" storageKey="utilityEvGrid-v3" moduleKey="utility" subTab="EV Consumption" items={evItems} visibleKeys={visibleKeys} registerRef={registerRef} equalGroups={[["ut-ev-status", "ut-ev-sessions", "ut-ev-units", "ut-ev-amount"], ["ut-ev-summary", "ut-ev-sites"]]} />
      <ModuleSection activeSection={activeSection} id="Solar Generator" storageKey="utilitySolarGrid-v4" moduleKey="utility" subTab="Solar Generator" items={solarItems} visibleKeys={visibleKeys} registerRef={registerRef}  />
    </div>
  );
}
