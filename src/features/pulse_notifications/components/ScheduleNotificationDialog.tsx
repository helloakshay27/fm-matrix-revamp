import { useEffect, useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { cn } from "@/lib/utils";
import type {
  RecurrenceFrequency,
  ScheduleNotificationPayload,
} from "../types/customNotification";
import { getApiErrorMessage } from "../utils/apiErrorMessage";
import {
  WEEKDAYS,
  WEEKDAY_LONG,
  buildSchedulePayload,
  computeSendTimes,
  createDefaultScheduleState,
  describeSchedule,
  effectiveInterval,
  formatSendDateTime,
  formatSendTime,
  fromDateTimeInputValue,
  getStartPresets,
  toDateTimeInputValue,
  usesWeekdays,
  validateSchedule,
  type EndRule,
  type OccurrenceExpiryUnit,
  type ScheduleFormState,
} from "../utils/scheduleRules";

interface ScheduleNotificationDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  // Should reject on failure; the dialog shows the server's errors inline.
  onConfirm: (payload: ScheduleNotificationPayload) => Promise<void>;
  isSubmitting: boolean;
  // From the notification detail. Nothing goes out before this time.
  coolingOffEndsAt?: string | null;
  // Shows the "send at the chosen time anyway" checkbox. The server ignores
  // cooling_off_override for non-admins regardless.
  canOverrideCoolingOff?: boolean;
}

const PREVIEW_COUNT = 6;
// Enough to tell "ends eventually" from "runs until cancelled".
const PREVIEW_SCAN_LIMIT = 400;

const inputClassName =
  "w-full h-11 rounded-md border border-gray-300 bg-white px-3 text-sm focus:outline-none focus:ring-1 focus:ring-brand disabled:bg-gray-100 disabled:text-gray-500";
const invalidClassName = "border-brand-error focus:ring-brand-error";

const parseIntOrNaN = (v: string) => (v === "" ? NaN : Number(v));

function Chip({
  pressed,
  onClick,
  children,
  className,
}: {
  pressed: boolean;
  onClick: () => void;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <button
      type="button"
      aria-pressed={pressed}
      onClick={onClick}
      className={cn(
        "min-h-9 rounded-full border px-3 py-1.5 text-sm transition-colors",
        pressed
          ? "border-brand bg-brand-light font-semibold text-brand"
          : "border-gray-300 bg-white text-gray-700 hover:border-brand",
        className
      )}
    >
      {children}
    </button>
  );
}

function FieldError({ message }: { message?: string }) {
  if (!message) return null;
  return <p className="mt-1 text-sm text-brand-error">{message}</p>;
}

function Note({
  tone,
  children,
}: {
  tone: "warn" | "info" | "error" | "success";
  children: React.ReactNode;
}) {
  const toneClass = {
    warn: "bg-brand-warning-light text-gray-800",
    info: "bg-gray-100 text-gray-800",
    error: "bg-brand-error-bg text-brand-error",
    success: "bg-brand-success-bg text-brand-success",
  }[tone];
  return (
    <div className={cn("rounded-md px-3 py-2.5 text-sm", toneClass)}>
      {children}
    </div>
  );
}

export function ScheduleNotificationDialog({
  open,
  onOpenChange,
  onConfirm,
  isSubmitting,
  coolingOffEndsAt,
  canOverrideCoolingOff = false,
}: ScheduleNotificationDialogProps) {
  // "now" is captured when the dialog opens so presets don't shift as you type.
  const [now, setNow] = useState(() => new Date());
  const [state, setState] = useState<ScheduleFormState>(() =>
    createDefaultScheduleState(new Date())
  );
  const [serverError, setServerError] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      const n = new Date();
      setNow(n);
      setState(createDefaultScheduleState(n));
      setServerError(null);
    }
  }, [open]);

  const update = (patch: Partial<ScheduleFormState>) => {
    setServerError(null);
    setState((s) => ({ ...s, ...patch }));
  };

  const isRecurring = state.mode === "recurring";
  const startPresets = useMemo(() => getStartPresets(now), [now]);
  const errors = validateSchedule(state, new Date());
  const hasErrors = Object.keys(errors).length > 0;
  const weekdaysPicked = usesWeekdays(state);
  const interval = effectiveInterval(state);

  // Cooling-off: if the chosen time falls inside the window, the first send
  // actually goes out when the window ends.
  const coolEnds = coolingOffEndsAt ? new Date(coolingOffEndsAt) : null;
  const inCoolingOff =
    !!state.start &&
    !!coolEnds &&
    !Number.isNaN(coolEnds.getTime()) &&
    coolEnds > now &&
    state.start < coolEnds;
  const overrideActive =
    inCoolingOff && canOverrideCoolingOff && state.coolingOffOverride;
  const firstSendDelayed = inCoolingOff && !overrideActive;

  const allSends = computeSendTimes(state, PREVIEW_SCAN_LIMIT);
  const shownSends = allSends.slice(0, PREVIEW_COUNT);

  let moreText = "";
  if (isRecurring && state.start) {
    const last = allSends[allSends.length - 1];
    if (allSends.length >= PREVIEW_SCAN_LIMIT)
      moreText = "…and on with no end, until someone cancels it.";
    else if (allSends.length > PREVIEW_COUNT)
      moreText = `…${allSends.length} sends in all, last on ${formatSendDateTime(last)}.`;
    else
      moreText = `${allSends.length} send${allSends.length === 1 ? "" : "s"} in all.`;
  }

  const startWeekday = state.start ? state.start.getDay() : null;
  const firstSendOffPickedDays =
    isRecurring &&
    weekdaysPicked &&
    startWeekday !== null &&
    !state.daysOfWeek.includes(startWeekday);
  const monthlyDrift =
    isRecurring &&
    state.frequency === "monthly" &&
    !!state.start &&
    state.start.getDate() > 28;

  const handleOpenChange = (nextOpen: boolean) => {
    if (!nextOpen && isSubmitting) return;
    onOpenChange(nextOpen);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (hasErrors || isSubmitting) return;
    setServerError(null);
    try {
      await onConfirm(
        buildSchedulePayload(state, inCoolingOff && canOverrideCoolingOff)
      );
    } catch (error: unknown) {
      setServerError(getApiErrorMessage(error, "Failed to schedule notification"));
    }
  };

  const toggleDay = (day: number) =>
    update({
      daysOfWeek: state.daysOfWeek.includes(day)
        ? state.daysOfWeek.filter((d) => d !== day)
        : [...state.daysOfWeek, day],
    });

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Schedule Notification</DialogTitle>
        </DialogHeader>

        <form
          id="schedule-notification-form"
          onSubmit={handleSubmit}
          noValidate
          className="grid grid-cols-1 gap-6 md:grid-cols-[minmax(0,1fr)_300px]"
        >
          {/* ---------- Form ---------- */}
          <div className="space-y-5 min-w-0">
            {/* Send type */}
            <div
              role="group"
              aria-label="Send type"
              className="grid grid-cols-2 rounded-lg bg-gray-100 p-1"
            >
              {(
                [
                  ["once", "One-time"],
                  ["recurring", "Repeating"],
                ] as const
              ).map(([mode, label]) => (
                <button
                  key={mode}
                  type="button"
                  aria-pressed={state.mode === mode}
                  onClick={() => update({ mode })}
                  className={cn(
                    "min-h-10 rounded-md text-sm font-medium transition-colors",
                    state.mode === mode
                      ? "bg-white font-semibold text-brand shadow-sm"
                      : "text-gray-500 hover:text-gray-700"
                  )}
                >
                  {label}
                </button>
              ))}
            </div>

            {/* Start */}
            <div>
              <Label
                htmlFor="schedule-start"
                className="text-sm font-medium text-gray-700"
              >
                {isRecurring ? "First send" : "Send at"}{" "}
                <span className="text-brand-error">*</span>
              </Label>
              <input
                id="schedule-start"
                type="datetime-local"
                value={toDateTimeInputValue(state.start)}
                min={toDateTimeInputValue(now)}
                onChange={(e) =>
                  update({ start: fromDateTimeInputValue(e.target.value) })
                }
                aria-invalid={!!errors.start}
                className={cn(
                  inputClassName,
                  "mt-1.5",
                  errors.start && invalidClassName
                )}
              />
              <div className="mt-2 flex flex-wrap gap-1.5">
                {startPresets.map((p) => (
                  <Chip
                    key={p.label}
                    pressed={
                      !!state.start && state.start.getTime() === p.date.getTime()
                    }
                    onClick={() => update({ start: p.date })}
                  >
                    {p.label}
                  </Chip>
                ))}
              </div>
              <FieldError message={errors.start} />
            </div>

            {/* Repeating */}
            {isRecurring && (
              <>
                <div>
                  <Label
                    htmlFor="schedule-frequency"
                    className="text-sm font-medium text-gray-700"
                  >
                    Repeat
                  </Label>
                  <div className="mt-1.5 flex flex-wrap items-center gap-2.5">
                    <span className="text-sm text-gray-700">Every</span>
                    <input
                      type="number"
                      min={1}
                      step={1}
                      aria-label="Repeat interval"
                      value={Number.isNaN(interval) ? "" : interval}
                      disabled={weekdaysPicked}
                      onChange={(e) =>
                        update({ interval: parseIntOrNaN(e.target.value) })
                      }
                      aria-invalid={!!errors.interval}
                      className={cn(
                        inputClassName,
                        "w-20",
                        errors.interval && invalidClassName
                      )}
                    />
                    <select
                      id="schedule-frequency"
                      value={state.frequency}
                      onChange={(e) =>
                        update({
                          frequency: e.target.value as RecurrenceFrequency,
                        })
                      }
                      className={cn(inputClassName, "w-auto flex-1 min-w-[120px]")}
                    >
                      <option value="daily">day(s)</option>
                      <option value="weekly">week(s)</option>
                      <option value="monthly">month(s)</option>
                    </select>
                  </div>
                  <FieldError message={errors.interval} />

                  {state.frequency === "weekly" && (
                    <>
                      <div
                        role="group"
                        aria-label="Days of week"
                        className="mt-2.5 flex flex-wrap gap-1.5"
                      >
                        {WEEKDAYS.map((d) => (
                          <Chip
                            key={d.value}
                            pressed={state.daysOfWeek.includes(d.value)}
                            onClick={() => toggleDay(d.value)}
                            className="w-12 px-0 text-center"
                          >
                            {d.short}
                          </Chip>
                        ))}
                      </div>
                      <p className="mt-1 text-xs text-gray-500">
                        {weekdaysPicked
                          ? "With weekdays picked, it sends on each of them every week."
                          : `No days picked: sends every ${
                              interval > 1 ? `${interval} weeks` : "week"
                            } on ${
                              startWeekday !== null
                                ? WEEKDAY_LONG[startWeekday]
                                : "the start day"
                            }.`}
                      </p>
                    </>
                  )}
                </div>

                {firstSendOffPickedDays && startWeekday !== null && (
                  <Note tone="warn">
                    The first send is on {WEEKDAY_LONG[startWeekday]}, which
                    isn't a picked day.{" "}
                    <button
                      type="button"
                      className="font-semibold underline"
                      onClick={() => toggleDay(startWeekday)}
                    >
                      Add {WEEKDAY_LONG[startWeekday]}
                    </button>
                  </Note>
                )}
                {monthlyDrift && state.start && (
                  <Note tone="warn">
                    Day {state.start.getDate()} doesn't exist in every month.
                    After a short month it moves earlier and stays there (see
                    the preview).
                  </Note>
                )}

                {/* Ends */}
                <div>
                  <span className="block text-sm font-medium text-gray-700">
                    Ends
                  </span>
                  <div className="mt-1 space-y-1">
                    {(
                      [
                        ["never", "Never"],
                        ["on", "On"],
                        ["after", "After"],
                      ] as [EndRule, string][]
                    ).map(([rule, label]) => (
                      <label
                        key={rule}
                        className="flex min-h-11 flex-wrap items-center gap-2.5 text-sm text-gray-700"
                      >
                        <input
                          type="radio"
                          name="schedule-end"
                          value={rule}
                          checked={state.endRule === rule}
                          onChange={() => update({ endRule: rule })}
                          className="h-4 w-4 accent-brand"
                        />
                        {label}
                        {rule === "on" && (
                          <input
                            type="date"
                            aria-label="End date"
                            value={state.endDate}
                            onChange={(e) =>
                              update({ endDate: e.target.value, endRule: "on" })
                            }
                            className={cn(inputClassName, "w-44")}
                          />
                        )}
                        {rule === "after" && (
                          <>
                            <input
                              type="number"
                              min={1}
                              aria-label="Number of sends"
                              value={
                                Number.isNaN(state.maxOccurrences)
                                  ? ""
                                  : state.maxOccurrences
                              }
                              onChange={(e) =>
                                update({
                                  maxOccurrences: parseIntOrNaN(e.target.value),
                                  endRule: "after",
                                })
                              }
                              className={cn(inputClassName, "w-24")}
                            />
                            sends
                          </>
                        )}
                      </label>
                    ))}
                  </div>
                  <FieldError message={errors.end} />
                </div>

                {/* Per-copy expiry */}
                <div>
                  <label className="flex items-start gap-2.5 text-sm text-gray-700">
                    <input
                      type="checkbox"
                      checked={state.occurrenceExpiryOn}
                      onChange={(e) =>
                        update({ occurrenceExpiryOn: e.target.checked })
                      }
                      className="mt-0.5 h-4 w-4 accent-brand"
                    />
                    Each copy expires after it's sent
                  </label>
                  {state.occurrenceExpiryOn && (
                    <div className="mt-2 flex flex-wrap items-center gap-2.5">
                      <input
                        type="number"
                        min={1}
                        aria-label="Expiry amount"
                        value={
                          Number.isNaN(state.occurrenceExpiryValue)
                            ? ""
                            : state.occurrenceExpiryValue
                        }
                        onChange={(e) =>
                          update({
                            occurrenceExpiryValue: parseIntOrNaN(e.target.value),
                          })
                        }
                        aria-invalid={!!errors.occurrenceExpiry}
                        className={cn(
                          inputClassName,
                          "w-24",
                          errors.occurrenceExpiry && invalidClassName
                        )}
                      />
                      <select
                        aria-label="Expiry unit"
                        value={state.occurrenceExpiryUnit}
                        onChange={(e) =>
                          update({
                            occurrenceExpiryUnit: Number(
                              e.target.value
                            ) as OccurrenceExpiryUnit,
                          })
                        }
                        className={cn(inputClassName, "w-40")}
                      >
                        <option value={60}>hours</option>
                        <option value={1440}>days</option>
                        <option value={1}>minutes</option>
                      </select>
                    </div>
                  )}
                  <FieldError message={errors.occurrenceExpiry} />
                </div>
              </>
            )}

            {/* Cooling-off */}
            {firstSendDelayed && coolEnds && state.start && (
              <Note tone="info">
                Cooling-off runs until {formatSendTime(coolEnds)}. The first
                send will go out at {formatSendTime(coolEnds)}, not{" "}
                {formatSendTime(state.start)}.
              </Note>
            )}
            {inCoolingOff && canOverrideCoolingOff && (
              <label className="flex items-start gap-2.5 text-sm text-gray-700">
                <input
                  type="checkbox"
                  checked={state.coolingOffOverride}
                  onChange={(e) =>
                    update({ coolingOffOverride: e.target.checked })
                  }
                  className="mt-0.5 h-4 w-4 accent-brand"
                />
                Send at the chosen time anyway (admins only; skips
                cooling-off, ignored for other users)
              </label>
            )}

            {serverError && <Note tone="error">{serverError}</Note>}
          </div>

          {/* ---------- Preview ---------- */}
          <aside
            aria-live="polite"
            className="h-fit rounded-lg border border-gray-200 bg-brand-bg p-4 md:sticky md:top-0"
          >
            <h3 className="text-sm font-semibold text-gray-900">
              What will happen
            </h3>
            <p className="mt-1 mb-3 text-sm font-medium leading-snug text-gray-800">
              {describeSchedule(state)}
            </p>
            {shownSends.length > 0 && (
              <ol className="border-t border-gray-200">
                {shownSends.map((d, i) => {
                  const delayed = i === 0 && firstSendDelayed && coolEnds;
                  const moved =
                    isRecurring &&
                    state.frequency === "monthly" &&
                    !!state.start &&
                    d.getDate() !== state.start.getDate();
                  return (
                    <li
                      key={d.getTime()}
                      className="grid grid-cols-[1.5rem_minmax(0,1fr)_auto] items-baseline gap-2 border-b border-gray-200 py-2 text-sm"
                    >
                      <span className="text-right tabular-nums text-gray-500">
                        {i + 1}
                      </span>
                      <span className="text-gray-800">
                        {formatSendDateTime(delayed ? coolEnds : d)}
                      </span>
                      {delayed ? (
                        <span className="whitespace-nowrap rounded-full bg-brand-warning-light px-2 py-0.5 text-xs text-gray-800">
                          after cooling-off
                        </span>
                      ) : moved ? (
                        <span className="whitespace-nowrap rounded-full bg-brand-warning-light px-2 py-0.5 text-xs text-gray-800">
                          moved
                        </span>
                      ) : (
                        <span />
                      )}
                    </li>
                  );
                })}
              </ol>
            )}
            {moreText && (
              <p className="mt-2 text-xs text-gray-500">{moreText}</p>
            )}
          </aside>
        </form>

        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            onClick={() => handleOpenChange(false)}
            disabled={isSubmitting}
          >
            Cancel
          </Button>
          <Button
            type="submit"
            form="schedule-notification-form"
            disabled={hasErrors || isSubmitting}
            className="!bg-brand hover:!bg-brand-hover !text-white"
          >
            {isSubmitting ? "Scheduling..." : "Schedule"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
