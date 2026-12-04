// Defensive readers for the Security dashboard endpoints (fm_security_dash.md).
// The API wraps each payload as `{ success, message, <endpoint>: {...}, filters }` and the inner shape
// differs per endpoint, so every card looks values up by *key pattern* (case/underscore-insensitive,
// searched breadth-first) instead of one hard-coded path. A missing value stays `null` — never a fake 0.
import { toRows, coerce, labelKeyOf, numericKeysOf, humanize } from "@/components/dashboard/PatrollingSection";
/** Any `{ endpoint: response }` map — shared by the Security and Utility dashboards. */
export type EndpointData = Partial<Record<string, Record<string, unknown> | null>>;

export type Row = Record<string, unknown>;
export { humanize, labelKeyOf, numericKeysOf };

const isObj = (v: unknown): v is Row => !!v && typeof v === "object" && !Array.isArray(v);
const norm = (k: string) => k.toLowerCase().replace(/[^a-z0-9]/g, "");

const META_KEYS = new Set(["success", "message", "filters", "status_code", "errors"]);

/**
 * Inner payload of one endpoint (already coerced: numeric strings → numbers). Some endpoints wrap it as
 * `{ success, message, <endpoint>: {...} }`; others (e.g. utility_cost_summary) return `{ title, value, breakdown }`
 * at the top level — in that case the whole response, minus the meta keys, is the payload.
 */
export function pay(data: EndpointData, endpoint: string): unknown {
  const res = data[endpoint];
  if (!res) return undefined;
  const wrapped = res[endpoint] !== undefined ? res[endpoint] : res.data;
  if (wrapped !== undefined) return coerce(wrapped);
  return coerce(Object.fromEntries(Object.entries(res).filter(([k]) => !META_KEYS.has(k))));
}

/** First value (breadth-first, depth ≤ 4) whose key matches one of the patterns, tried in order. */
export function find(obj: unknown, patterns: RegExp[]): unknown {
  for (const re of patterns) {
    const queue: unknown[] = [obj];
    for (let depth = 0; queue.length && depth < 5; depth++) {
      const next: unknown[] = [];
      for (const node of queue) {
        if (!isObj(node)) continue;
        for (const [k, v] of Object.entries(node)) if (re.test(norm(k))) return v;
        next.push(...Object.values(node).filter(isObj));
      }
      queue.length = 0;
      queue.push(...next);
    }
  }
  return undefined;
}

const scalar = (v: unknown): number | null => {
  if (typeof v === "number" && Number.isFinite(v)) return v;
  if (isObj(v)) {
    for (const k of ["count", "value", "total", "number"]) {
      const n = scalar(v[k]);
      if (n != null) return n;
    }
  }
  return null;
};

export function num(obj: unknown, patterns: RegExp[]): number | null {
  return scalar(find(obj, patterns));
}

/** Chartable rows from an endpoint payload, or from a sub-section of it picked by key pattern. */
export function rows(obj: unknown, section?: RegExp): Row[] {
  const src = section ? find(obj, [section]) : obj;
  return src === undefined ? [] : toRows(src);
}

export const labelOf = (row: Row, labelKey: string): string => String(row[labelKey] ?? "—");

/** First numeric column of a row set whose key matches a pattern, falling back to the first numeric column. */
export function valueKey(rs: Row[], prefer: RegExp[] = []): string | null {
  const lk = rs.length ? labelKeyOf(rs) : "name";
  const keys = numericKeysOf(rs, lk);
  for (const re of prefer) {
    const hit = keys.find((k) => re.test(norm(k)));
    if (hit) return hit;
  }
  return keys[0] ?? null;
}

export const fmt = (n: number | null, suffix = ""): string =>
  n == null ? "—" : `${Number(n.toFixed(1)).toLocaleString("en-IN")}${suffix}`;

export const sum = (rs: Row[], key: string | null): number =>
  key ? rs.reduce((t, r) => t + (typeof r[key] === "number" ? (r[key] as number) : 0), 0) : 0;

/** Scalar facts of a payload (numbers and short strings, two levels deep) — for status-style cards with no fixed schema. */
export function facts(p: unknown): { label: string; value: number | string }[] {
  const out: { label: string; value: number | string }[] = [];
  const walk = (o: unknown, depth: number) => {
    if (!isObj(o) || depth > 2) return;
    Object.entries(o).forEach(([k, v]) => {
      if (/(^|_)id$/i.test(k)) return;
      if (typeof v === "number" && Number.isFinite(v)) out.push({ label: humanize(k), value: v });
      else if (typeof v === "string" && v.trim() !== "" && v.length <= 40) out.push({ label: humanize(k), value: v });
      else walk(v, depth + 1);
    });
  };
  walk(p, 0);
  return out;
}

/** One { label, value } row per entry, using the response's own label column and the preferred numeric column. */
export function labelled(rs: Row[], prefer: RegExp[] = []): { label: string; value: number; key: string | null }[] {
  if (!rs.length) return [];
  const lk = labelKeyOf(rs);
  const vk = valueKey(rs, prefer);
  if (!vk) return [];
  return rs.map((r) => ({ label: String(r[lk] ?? "—"), value: Number(r[vk] ?? 0), key: vk }));
}

/** Why a card is empty: still loading, every backing call failed, or the period simply has no data. */
export function makeEmptyMessage(data: EndpointData, errors: Record<string, string | undefined>, loading: boolean) {
  return (...eps: string[]): string => {
    if (eps.every((e) => data[e] === undefined)) {
      const failed = eps.map((e) => errors[e]).find(Boolean);
      if (failed) return `Couldn't load this card — ${failed}`;
      if (loading) return "Loading…";
    }
    return "No data available for the selected period";
  };
}
