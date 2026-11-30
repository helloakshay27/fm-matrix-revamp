export const humanize = (key: string) =>
  key.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase()).replace(/\bPct\b/, "%");

export const formatPatrollingLegend = (value: unknown): string => {
  if (typeof value === "string" && value.trim()) return humanize(value);
  if (typeof value === "number" && Number.isFinite(value)) return String(value);
  return "Unlabeled";
};
