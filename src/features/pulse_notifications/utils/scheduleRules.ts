import { addDays, addMonths, format } from "date-fns";
import type {
  RecurrenceFrequency,
  ScheduleNotificationPayload,
} from "../types/customNotification";

// Pure scheduling rules for the Schedule dialog. The send-time preview copies
// the backend's behaviour, odd cases included:
//  - weekly with weekdays picked sends on each picked day every week and
//    ignores "every N weeks" (so the interval is locked to 1);
//  - the first send is always the start time, even on an unpicked weekday;
//  - monthly adds a month to the *last* send, so the 31st drifts to the 28th
//    after February and stays there (date-fns addMonths clamps the same way).

export type ScheduleMode = "once" | "recurring";
export type EndRule = "never" | "on" | "after";
// Multiplier to minutes.
export type OccurrenceExpiryUnit = 1 | 60 | 1440;

export interface ScheduleFormState {
  mode: ScheduleMode;
  start: Date | null;
  // Repeating
  frequency: RecurrenceFrequency;
  interval: number;
  daysOfWeek: number[]; // 0 = Sunday … 6 = Saturday
  endRule: EndRule;
  endDate: string; // yyyy-MM-dd
  maxOccurrences: number;
  occurrenceExpiryOn: boolean;
  occurrenceExpiryValue: number;
  occurrenceExpiryUnit: OccurrenceExpiryUnit;
  // Cooling-off
  coolingOffOverride: boolean;
}

export type ScheduleErrors = Partial<
  Record<"start" | "interval" | "end" | "occurrenceExpiry", string>
>;

// "yyyy-MM-dd'T'HH:mm:ssXXX" renders the local UTC offset, e.g.
// 2026-12-04T09:00:00+05:30 — the format the backend expects.
const ISO_WITH_OFFSET_FORMAT = "yyyy-MM-dd'T'HH:mm:ssXXX";
export const toIsoWithOffset = (d: Date) => format(d, ISO_WITH_OFFSET_FORMAT);

// <input type="datetime-local"> value <-> Date (local time).
export const toDateTimeInputValue = (d: Date | null) =>
  d ? format(d, "yyyy-MM-dd'T'HH:mm") : "";
export const fromDateTimeInputValue = (v: string) => (v ? new Date(v) : null);

export const WEEKDAYS: { value: number; short: string }[] = [
  { value: 1, short: "Mon" },
  { value: 2, short: "Tue" },
  { value: 3, short: "Wed" },
  { value: 4, short: "Thu" },
  { value: 5, short: "Fri" },
  { value: 6, short: "Sat" },
  { value: 0, short: "Sun" },
];
export const WEEKDAY_LONG = [
  "Sunday",
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
];

const UNIT_NAME: Record<OccurrenceExpiryUnit, string> = {
  1: "minute",
  60: "hour",
  1440: "day",
};
export const occurrenceUnitLabel = (unit: OccurrenceExpiryUnit, n: number) =>
  UNIT_NAME[unit] + (n === 1 ? "" : "s");

export const formatSendDateTime = (d: Date) =>
  d.toLocaleString("en-IN", {
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
export const formatSendTime = (d: Date) =>
  d.toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit" });
export const formatSendDate = (d: Date) =>
  d.toLocaleDateString("en-IN", {
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
  });

const atHour = (d: Date, hour: number) => {
  const r = new Date(d);
  r.setHours(hour, 0, 0, 0);
  return r;
};

export function getStartPresets(now: Date): { label: string; date: Date }[] {
  const inHour = new Date(now.getTime() + 60 * 60 * 1000);
  inHour.setSeconds(0, 0);
  const daysToMonday = (8 - now.getDay()) % 7 || 7;
  return [
    { label: "In 1 hour", date: inHour },
    { label: "Tomorrow 9 AM", date: atHour(addDays(now, 1), 9) },
    { label: "Next Monday 9 AM", date: atHour(addDays(now, daysToMonday), 9) },
  ];
}

export function createDefaultScheduleState(now: Date): ScheduleFormState {
  const tomorrow9 = atHour(addDays(now, 1), 9);
  return {
    mode: "once",
    start: tomorrow9,
    frequency: "weekly",
    interval: 1,
    daysOfWeek: [tomorrow9.getDay()],
    endRule: "after",
    endDate: format(addDays(tomorrow9, 60), "yyyy-MM-dd"),
    maxOccurrences: 8,
    occurrenceExpiryOn: true,
    occurrenceExpiryValue: 1,
    occurrenceExpiryUnit: 1440,
    coolingOffOverride: false,
  };
}

export const usesWeekdays = (s: ScheduleFormState) =>
  s.mode === "recurring" && s.frequency === "weekly" && s.daysOfWeek.length > 0;

export const effectiveInterval = (s: ScheduleFormState) =>
  usesWeekdays(s) ? 1 : s.interval;

export function resolveEndLimit(s: ScheduleFormState): Date | null {
  if (s.endRule !== "on" || !s.endDate) return null;
  const d = new Date(`${s.endDate}T23:59:59`);
  return Number.isNaN(d.getTime()) ? null : d;
}

function nextSendAfter(s: ScheduleFormState, t: Date): Date {
  const n = effectiveInterval(s);
  if (s.frequency === "daily") return addDays(t, n);
  if (s.frequency === "monthly") return addMonths(t, n);
  if (!s.daysOfWeek.length) return addDays(t, 7 * n);
  let c = addDays(t, 1);
  for (let i = 0; i < 7; i++) {
    if (s.daysOfWeek.includes(c.getDay())) return c;
    c = addDays(c, 1);
  }
  return addDays(t, 7 * n);
}

// Up to `limit` send times. Returning `limit` items means "no end in sight".
export function computeSendTimes(s: ScheduleFormState, limit: number): Date[] {
  const out: Date[] = [];
  if (!s.start) return out;
  // Guard against a non-positive interval looping forever on the same date.
  if (s.mode === "recurring" && !(effectiveInterval(s) >= 1)) return [s.start];
  const lim = resolveEndLimit(s);
  let t = s.start;
  while (out.length < limit) {
    out.push(t);
    if (s.mode === "once") break;
    if (s.endRule === "after" && out.length >= s.maxOccurrences) break;
    const n = nextSendAfter(s, t);
    if (lim && n > lim) break;
    t = n;
  }
  return out;
}

export function validateSchedule(
  s: ScheduleFormState,
  now: Date
): ScheduleErrors {
  const e: ScheduleErrors = {};
  if (!s.start) e.start = "Pick when to send";
  else if (s.start < now) e.start = "Send time can't be in the past";

  if (s.mode === "once") return e;

  if (!usesWeekdays(s) && (!Number.isInteger(s.interval) || s.interval < 1))
    e.interval = "Repeat every must be 1 or more";
  if (s.endRule === "on") {
    const l = resolveEndLimit(s);
    if (!l) e.end = "Pick an end date";
    else if (s.start && l <= s.start)
      e.end = "End date must be after the first send";
  }
  if (
    s.endRule === "after" &&
    (!Number.isInteger(s.maxOccurrences) || s.maxOccurrences < 1)
  )
    e.end = "Enter at least 1 send";
  if (
    s.occurrenceExpiryOn &&
    (!Number.isInteger(s.occurrenceExpiryValue) || s.occurrenceExpiryValue < 1)
  )
    e.occurrenceExpiry = `Expiry must be at least 1 ${occurrenceUnitLabel(
      s.occurrenceExpiryUnit,
      1
    )}`;
  return e;
}

export function buildSchedulePayload(
  s: ScheduleFormState,
  includeOverride: boolean
): ScheduleNotificationPayload {
  const payload: ScheduleNotificationPayload = {
    recurring: s.mode === "recurring",
    scheduled_at: s.start ? toIsoWithOffset(s.start) : "",
  };
  if (s.mode === "once") {
    // One-time sends never expire.
    payload.expires_at = null;
  } else {
    payload.recurrence_frequency = s.frequency;
    payload.recurrence_interval = effectiveInterval(s);
    if (s.frequency === "weekly")
      payload.recurrence_days_of_week = [...s.daysOfWeek].sort((a, b) => a - b);
    const lim = resolveEndLimit(s);
    if (s.endRule === "on" && lim) payload.recurrence_end_at = toIsoWithOffset(lim);
    if (s.endRule === "after") payload.recurrence_max_occurrences = s.maxOccurrences;
    if (s.occurrenceExpiryOn)
      payload.recurrence_occurrence_expiry_minutes =
        s.occurrenceExpiryValue * s.occurrenceExpiryUnit;
  }
  if (includeOverride && s.coolingOffOverride) payload.cooling_off_override = true;
  return payload;
}

// The repeat rule alone, e.g. "Every week on Mon, Wed".
export function describeRepeatRule(s: ScheduleFormState): string {
  const n = effectiveInterval(s);
  const unit = { daily: "day", weekly: "week", monthly: "month" }[s.frequency];
  if (usesWeekdays(s)) {
    return (
      "Every week on " +
      WEEKDAYS.filter((d) => s.daysOfWeek.includes(d.value))
        .map((d) => d.short)
        .join(", ")
    );
  }
  let rule = n === 1 ? `Every ${unit}` : `Every ${n} ${unit}s`;
  if (s.frequency === "monthly" && s.start) rule += ` on day ${s.start.getDate()}`;
  return rule;
}

export function describeSchedule(s: ScheduleFormState): string {
  if (!s.start) return "Pick a send time to see the schedule.";
  if (s.mode === "once") return `Sends once on ${formatSendDateTime(s.start)}.`;
  let r = `${describeRepeatRule(s)} at ${formatSendTime(s.start)}, starting ${formatSendDate(
    s.start
  )}`;
  const lim = resolveEndLimit(s);
  if (s.endRule === "on" && lim) r += `, until ${formatSendDate(lim)}`;
  if (s.endRule === "after" && s.maxOccurrences > 0)
    r += `, ${s.maxOccurrences} send${s.maxOccurrences === 1 ? "" : "s"} in all`;
  if (s.occurrenceExpiryOn && s.occurrenceExpiryValue > 0)
    r += `. Each copy expires ${s.occurrenceExpiryValue} ${occurrenceUnitLabel(
      s.occurrenceExpiryUnit,
      s.occurrenceExpiryValue
    )} after it goes out`;
  return r + ".";
}

// For the detail page: describe a saved schedule from the API response.
export function describeSavedRecurrence(n: {
  recurrence_frequency?: RecurrenceFrequency | null;
  recurrence_interval?: number | null;
  recurrence_days_of_week?: number[] | null;
  scheduled_at: string | null;
}): string {
  const freq = n.recurrence_frequency ?? "weekly";
  const days = n.recurrence_days_of_week ?? [];
  return describeRepeatRule({
    ...createDefaultScheduleState(new Date()),
    mode: "recurring",
    start: n.scheduled_at ? new Date(n.scheduled_at) : null,
    frequency: freq,
    interval: n.recurrence_interval ?? 1,
    daysOfWeek: days,
  });
}

export function describeExpiryMinutes(minutes: number): string {
  if (minutes % 1440 === 0)
    return `${minutes / 1440} ${occurrenceUnitLabel(1440, minutes / 1440)}`;
  if (minutes % 60 === 0)
    return `${minutes / 60} ${occurrenceUnitLabel(60, minutes / 60)}`;
  return `${minutes} ${occurrenceUnitLabel(1, minutes)}`;
}
