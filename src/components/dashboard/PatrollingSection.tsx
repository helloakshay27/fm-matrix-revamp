import React, { useCallback, useEffect, useState } from "react";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Activity } from "lucide-react";
import { AnalyticsCard, AnalyticsDonut, AnalyticsKpiCard, AnalyticsKpiGrid, AnalyticsTable } from "@/components/analytics-ui";
import { AnRefreshButton, AN_TICK, AN_GRID, AN_TOOLTIP_STYLE, AN_BAR_COLORS } from "@/components/dashboard/anChartStyle";
import { fetchPatrolling, PatrollingEndpoint, PatrollingResponse } from "@/services/fmDashboardAPI";
import { formatPatrollingLegend, humanize } from "./patrollingLabels";

type Row = Record<string, unknown>;
type State = { data?: PatrollingResponse; error?: string };

const PALETTE = AN_BAR_COLORS;

const META_KEYS = new Set(["success", "message", "filters", "status_code", "errors"]);
const LABEL_KEYS = [
  "name", "label", "status", "category", "date", "day", "guard_name", "guard", "staff_name",
  "location", "location_name", "shift", "shift_name", "site_name", "ticket_category",
];

const isObj = (v: unknown): v is Row => !!v && typeof v === "object" && !Array.isArray(v);
const isNum = (v: unknown): v is number => typeof v === "number" && Number.isFinite(v);
export const humanize = (k: string) =>
  k.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase()).replace(/\bPct\b/, "%");
const isPct = (k: string) => /percent|pct|rate|compliance/i.test(k);

/** Inner payload of an endpoint response (the key usually matches the endpoint name). */
export function payloadOf(res: PatrollingResponse | undefined, endpoint: string): unknown {
  if (!res) return undefined;
  if (res[endpoint] !== undefined) return res[endpoint];
  if (res.data !== undefined) return res.data;
  const key = Object.keys(res).find((k) => !META_KEYS.has(k));
  return key ? res[key] : undefined;
}

const NUM_STR = /^-?\d+(\.\d+)?\s*%?$/;

/** Deep-convert numeric strings ("12", "85.5%") to numbers so the charts can plot them. */
export function coerce(v: unknown): unknown {
  if (typeof v === "string" && NUM_STR.test(v.trim())) return parseFloat(v);
  if (Array.isArray(v)) return v.map(coerce);
  if (isObj(v)) return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, coerce(x)]));
  return v;
}

/** Zip parallel arrays ({labels:[..], data:[..]} or {categories:[..], series:[{name,data:[..]}]}). */
function zipParallel(p: Row): Row[] {
  const labels = ["labels", "categories", "dates", "x"]
    .map((k) => p[k])
    .find((v) => Array.isArray(v)) as unknown[] | undefined;
  if (!labels) return [];
  const rows: Row[] = labels.map((l) => ({ name: String(l) }));
  let added = false;
  for (const [k, v] of Object.entries(p)) {
    if (Array.isArray(v) && v.length === labels.length && v.every(isNum) && v !== labels) {
      v.forEach((n, i) => (rows[i][k] = n));
      added = true;
    }
    if (Array.isArray(v) && v.every((x) => isObj(x) && Array.isArray(x.data))) {
      (v as Row[]).forEach((ser, si) => {
        const key = typeof ser.name === "string" ? ser.name : `series_${si + 1}`;
        (ser.data as unknown[]).forEach((n, i) => {
          if (rows[i] && isNum(n)) {
            rows[i][key] = n;
            added = true;
          }
        });
      });
    }
  }
  return added ? rows : [];
}

/** Best-effort conversion of any payload into chartable rows. */
export function toRows(raw: unknown, depth = 0): Row[] {
  const p = depth === 0 ? coerce(raw) : raw;
  if (Array.isArray(p)) {
    if (p.some(isObj)) return p.filter(isObj);
    if (p.length && p.every(isNum)) return p.map((v, i) => ({ name: String(i + 1), value: v }));
    return [];
  }
  if (!isObj(p) || depth > 3) return [];
  const zipped = zipParallel(p);
  if (zipped.length) return zipped;
  for (const v of Object.values(p)) {
    if (Array.isArray(v) && v.some(isObj)) return v.filter(isObj);
  }
  for (const v of Object.values(p)) {
    if (isObj(v) || Array.isArray(v)) {
      const nested = toRows(v, depth + 1);
      if (nested.length) return nested;
    }
  }
  const nums = Object.entries(p).filter(([, v]) => isNum(v));
  if (nums.length) return nums.map(([k, v]) => ({ name: humanize(k), value: v }));
  // { label: { count: n } } style maps
  const entries = Object.entries(p).filter(([, v]) => isObj(v));
  return entries.map(([k, v]) => ({ name: humanize(k), ...(v as Row) }));
}

export function labelKeyOf(rows: Row[]): string {
  const first = rows[0] ?? {};
  return (
    LABEL_KEYS.find((k) => typeof first[k] === "string") ??
    Object.keys(first).find((k) => typeof first[k] === "string") ??
    "name"
  );
}

export function numericKeysOf(rows: Row[], labelKey: string): string[] {
  const keys = new Set<string>();
  rows.forEach((r) =>
    Object.entries(r).forEach(([k, v]) => {
      if (k !== labelKey && isNum(v) && !/(^|_)id$/i.test(k)) keys.add(k);
    })
  );
  return [...keys];
}

/** Flatten every numeric scalar in an object (one level of nesting) into KPI tiles. */
function toKpis(raw: unknown): { key: string; value: number }[] {
  const p = coerce(raw);
  const out: { key: string; value: number }[] = [];
  const walk = (o: unknown, depth: number) => {
    if (!isObj(o) || depth > 2) return;
    Object.entries(o).forEach(([k, v]) => {
      if (isNum(v)) out.push({ key: k, value: v });
      else if (isObj(v)) walk(v, depth + 1);
    });
  };
  walk(p, 0);
  return out;
}

const fmt = (key: string, v: number) =>
  isPct(key) ? `${Number.isInteger(v) ? v : v.toFixed(1)}%` : v.toLocaleString();

const axisTick = AN_TICK;
const axisLine = false as const;
const tooltipStyle = AN_TOOLTIP_STYLE;

const Empty = () => <div className="an-empty">No data available for the selected period</div>;

const TITLES: Record<PatrollingEndpoint, string> = {
  patrolling_overview: "Patrolling Overview",
  patrolling_status_distribution: "Patrolling Status Distribution",
  patrolling_trend: "Patrolling Trend",
  patrolling_guard_performance: "Guard Performance",
  patrolling_location_analysis: "Location Analysis",
  patrolling_tickets_by_category: "Patrolling Tickets by Category",
  patrolling_ticket_link_and_staff: "Ticket Link & Staff",
  patrolling_completion_by_shift: "Patrolling Completion by Shift",
};

interface PatrollingCardProps {
  endpoint: string;
  title?: string;
  siteIds: string[];
  fromDate?: string;
  toDate?: string;
}

/** One self-fetching Patrolling card — rendered by the dashboard grid for each selected analytic. */
export const PatrollingCard: React.FC<PatrollingCardProps> = ({ endpoint, title, siteIds, fromDate, toDate }) => {
  const ep = endpoint as PatrollingEndpoint;
  const [state, setState] = useState<State>({});
  const [loading, setLoading] = useState(false);
  const siteKey = siteIds.join(",");

  const load = useCallback(async () => {
    if (!siteKey) return;
    setLoading(true);
    try {
      const data = await fetchPatrolling(ep, { siteIds: siteKey.split(","), fromDate, toDate });
      console.debug(`[Patrolling] ${ep}`, data);
      setState({ data });
    } catch (e) {
      setState({ error: e instanceof Error ? e.message : "Request failed" });
    } finally {
      setLoading(false);
    }
  }, [ep, siteKey, fromDate, toDate]);

  useEffect(() => {
    load();
  }, [load]);

  const payload = payloadOf(state.data, ep);
  const rows = toRows(payload);
  const labelKey = labelKeyOf(rows);
  const keys = numericKeysOf(rows, labelKey);

  const bar = (horizontal: boolean, hideCategoryLabels = false) => {
    if (!rows.length || !keys.length) return <Empty />;
    const series = keys.slice(0, 4);
    return (
      <ResponsiveContainer width="100%" height={320}>
        <BarChart data={rows} layout={horizontal ? "vertical" : "horizontal"} margin={{ top: 20, right: 30, left: horizontal ? 20 : 0, bottom: horizontal ? 20 : 80 }}>
          <CartesianGrid strokeDasharray="3 3" stroke={AN_GRID} vertical={!horizontal} horizontal={!horizontal} />
          {horizontal ? (
            <>
              <XAxis type="number" tick={axisTick} axisLine={axisLine} tickLine={axisLine} />
              <YAxis type="category" dataKey={labelKey} width={110} tick={axisTick} axisLine={axisLine} tickLine={axisLine} />
            </>
          ) : (
            <>
              <XAxis
                dataKey={labelKey}
                tick={hideCategoryLabels ? false : axisTick}
                axisLine={axisLine}
                tickLine={axisLine}
                interval={0}
                angle={!hideCategoryLabels && rows.length > 6 ? -45 : 0}
                textAnchor={!hideCategoryLabels && rows.length > 6 ? "end" : "middle"}
                height={hideCategoryLabels ? 8 : 80}
              />
              <YAxis tick={axisTick} axisLine={axisLine} tickLine={axisLine} />
            </>
          )}
          <Tooltip contentStyle={tooltipStyle} cursor={{ fill: "rgba(26,26,24,.04)" }} />
          {series.length > 1 && <Legend formatter={humanize} iconType="circle" wrapperStyle={{ fontSize: 11, color: "rgba(26,26,24,.48)" }} />}
          {series.map((k, i) => (
            <Bar key={k} dataKey={k} name={humanize(k)} radius={horizontal ? [0, 6, 6, 0] : [6, 6, 0, 0]} barSize={28} fill={PALETTE[i % PALETTE.length]} />
          ))}
        </BarChart>
      </ResponsiveContainer>
    );
  };

  const status = () => {
    const valueKey = keys.find((k) => /count|total|value/i.test(k)) ?? keys[0];
    if (!rows.length || !valueKey) return <Empty />;
    return <AnalyticsDonut data={rows.map((r) => ({ name: humanize(String(r[labelKey] ?? "")), value: Number(r[valueKey]) || 0 }))} />;
  };

  const trend = () => {
    if (!rows.length || !keys.length) return <Empty />;
    const series = keys.slice(0, 3);
    return (
      <ResponsiveContainer width="100%" height={320}>
        <AreaChart data={rows} margin={{ top: 20, right: 30, left: 20, bottom: 60 }}>
          <CartesianGrid strokeDasharray="3 3" stroke={AN_GRID} />
          <XAxis dataKey={labelKey} tick={axisTick} axisLine={axisLine} tickLine={axisLine} />
          <YAxis tick={axisTick} axisLine={axisLine} tickLine={axisLine} />
          <Tooltip contentStyle={tooltipStyle} cursor={{ fill: "rgba(26,26,24,.04)" }} />
          {series.length > 1 && <Legend formatter={humanize} iconType="circle" wrapperStyle={{ fontSize: 11, color: "rgba(26,26,24,.48)" }} />}
          {series.map((k, i) => (
            <Area key={k} type="monotone" dataKey={k} name={humanize(k)} stroke={PALETTE[i]} fill={PALETTE[i]} fillOpacity={0.18} strokeWidth={2} />
          ))}
        </AreaChart>
      </ResponsiveContainer>
    );
  };

  const kpiTiles = (list: { key: string; value: number }[]) =>
    list.length ? (
      <AnalyticsKpiGrid columns={3} flush>
        {list.map((k, i) => (
          <AnalyticsKpiCard key={k.key} label={humanize(k.key)} value={fmt(k.key, k.value)} icon={<Activity size={18} />} delay={i} />
        ))}
      </AnalyticsKpiGrid>
    ) : (
      <Empty />
    );

  const table = () => {
    if (!rows.length) return kpiTiles(toKpis(payload));
    const cols = Object.keys(rows[0]).filter((k) => !isObj(rows[0][k]) && !Array.isArray(rows[0][k])).slice(0, 6);
    return (
      <AnalyticsTable
        storageKey={`exec-patrolling-${ep}`}
        data={rows}
        columns={cols.map((c) => ({ key: c, label: humanize(c) }))}
        renderCell={(r, c) => String((r as Row)[c] ?? "-")}
      />
    );
  };

  const body = () => {
    switch (ep) {
      case "patrolling_overview":
        return kpiTiles(toKpis(payload));
      case "patrolling_status_distribution":
        return status();
      case "patrolling_trend":
        return trend();
      case "patrolling_guard_performance":
        return bar(false, true);
      case "patrolling_completion_by_shift":
        return bar(false);
      case "patrolling_location_analysis":
      case "patrolling_tickets_by_category":
        return bar(true);
      default:
        return table();
    }
  };

  return (
    <AnalyticsCard
      title={title ?? TITLES[ep] ?? humanize(endpoint)}
      subtitle={rows.length && !state.error ? `${rows.length} records` : undefined}
      actions={<AnRefreshButton onClick={() => load()} loading={loading} />}
      loading={loading && !state.data}
      className="h-full"
    >
      {state.error ? <div className="an-empty">Failed to load</div> : loading && !state.data ? <div style={{ minHeight: 200 }} /> : body()}
    </AnalyticsCard>
  );
};

export default PatrollingCard;
