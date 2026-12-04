import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  LabelList,
  Cell,
  ResponsiveContainer,
  type TooltipProps,
  type LegendProps,
} from "recharts";
import { useState, type ReactNode } from "react";
import { BarChart3, Info } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import { topRoundedShape } from "@/components/analytics-ui/stackedBarShape";
import { VEDA_BAR_PALETTE, VEDA_BAR_COLOR, getVedaBarColor } from "@/styles/vedaTheme";
import type { ChartInsightTone } from "./PieChartCard";

export interface BarSeriesConfig {
  dataKey: string;
  name: string;
}

/**
 * Vertical columns: category i (single series) or series i (multi series) → VEDA_BAR_PALETTE[i % 4].
 * Horizontal bars: every bar of a single-series chart is VEDA_BAR_COLOR; multi-series horizontal
 * charts take VEDA_BAR_PALETTE[i % 4] per series so the legend stays readable.
 */
const SERIES_COLORS = [...VEDA_BAR_PALETTE];

const INSIGHT_TONE_CLASSES: Record<ChartInsightTone, string> = {
  info: "text-[#2a5f8f]",
  warning: "bg-brand-warning-light text-[#8A5A00]",
  success: "bg-brand-success-bg text-brand-success",
  error: "bg-brand-error-bg text-brand-error",
};

const INSIGHT_TONE_STYLE: Partial<Record<ChartInsightTone, React.CSSProperties>> = {
  info: { backgroundColor: "rgba(var(--color-info-rgb), 0.08)" },
};

function BarTooltip({ active, payload, label, unit }: TooltipProps<number, string> & { unit?: string }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="bg-white border border-brand-border rounded-md shadow-md px-3 py-2 min-w-[140px]">
      <div className="text-brand-body-5 font-semibold text-brand-text mb-1">{label}</div>
      <div className="flex flex-col gap-1">
        {payload.map((entry, index) => (
          <div key={index} className="flex items-center justify-between gap-4 text-brand-body-5">
            <span className="flex items-center gap-1.5 text-brand-text-light">
              <span className="w-2.5 h-2.5 rounded-sm flex-shrink-0" style={{ background: entry.color }} />
              {entry.name}
            </span>
            <span className="font-medium text-brand-text">
              {entry.value}
              {unit ?? ""}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

const MAX_LABEL_CHARS = 24;

/** Single-line category label: long names are cut with "…" (full name stays in the hover tooltip). */
function TruncatedTick({ x = 0, y = 0, payload }: { x?: number; y?: number; payload?: { value: string } }) {
  const full = String(payload?.value ?? "");
  const text = full.length > MAX_LABEL_CHARS ? `${full.slice(0, MAX_LABEL_CHARS - 1).trimEnd()}…` : full;
  return (
    <text x={x - 4} y={y} dy={4} textAnchor="end" fontSize={11} fill="var(--color-text-light)">
      <title>{full}</title>
      {text}
    </text>
  );
}

const ROW_HEIGHT = 32;

function BarLegend({ payload }: LegendProps) {
  if (!payload?.length) return null;
  return (
    <div className="flex flex-wrap justify-center gap-x-4 gap-y-1.5 mt-2">
      {payload.map((entry) => (
        <span key={entry.value} className="flex items-center gap-1.5 text-brand-body-5 text-brand-text">
          <span className="w-2.5 h-2.5 rounded-sm flex-shrink-0" style={{ background: entry.color }} />
          {entry.value}
        </span>
      ))}
    </div>
  );
}

export interface BarChartCardProps {
  title: string;
  subtitle?: string;
  /** Extra control rendered under the title (e.g. period tabs). */
  headerExtra?: ReactNode;
  data: Record<string, string | number>[];
  categoryKey: string;
  series: BarSeriesConfig[];
  insight?: string;
  insightTone?: ChartInsightTone;
  /** "banner" (default) = colored callout above the chart. "plain" = small sage text below it. */
  insightVariant?: "banner" | "plain";
  showInfoIcon?: boolean;
  unit?: string;
  /** "vertical" (default) = columns growing up. "horizontal" = rows growing sideways (e.g. category comparisons). */
  orientation?: "vertical" | "horizontal";
  /** Render every category label instead of allowing Recharts to hide overlapping ticks. */
  showAllCategoryLabels?: boolean;
  /** Horizontal charts only: rows shown before "Show all". Default 10. Stacked charts roll the rest into one "Others" row. */
  maxItems?: number;
  /** Stack all series into one bar per category instead of grouping them side by side. */
  stacked?: boolean;
  /** Accepted for callers. Single-series vertical bars take VEDA_BAR_PALETTE by category index; horizontal ones are VEDA_BAR_COLOR. */
  categoryColors?: string[];
  /** Accepted for callers. Multi-series charts take VEDA_BAR_PALETTE by series index. */
  seriesColors?: string[];
  valueDomain?: [number, number];
  valueTicks?: number[];
  /** Override the direct bar label text (e.g. "4/10" instead of the plotted "40%"). */
  labelFormatter?: (value: number, index: number) => string;
  height?: number;
  className?: string;
}

/**
 * Reusable bar-chart card — colors are drawn in a fixed order from the
 * project's brand ANALYTICS_PALETTE (src/styles/chartPalette.ts), never per-value.
 * A single series never shows a legend (the card title already names it), per
 * the comparison charts in fm_matrix_phase10 (29).html.
 */
export function BarChartCard({
  title,
  subtitle,
  headerExtra,
  data,
  categoryKey,
  series,
  insight,
  insightTone = "info",
  insightVariant = "banner",
  showInfoIcon = false,
  unit,
  orientation = "vertical",
  showAllCategoryLabels = false,
  stacked = false,
  maxItems = 10,
  valueDomain,
  valueTicks,
  labelFormatter,
  height = 220,
  className,
}: BarChartCardProps) {
  const showLegend = series.length > 1;
  const isHorizontal = orientation === "horizontal";
  const [expanded, setExpanded] = useState(false);
  const canCollapse = isHorizontal && data.length > maxItems + 1;
  let shownData = data;
  if (canCollapse && !expanded) {
    const top = data.slice(0, maxItems);
    const rest = data.slice(maxItems);
    if (stacked) {
      const others: Record<string, string | number> = { [categoryKey]: `Others (${rest.length} more)` };
      series.forEach((sr) => {
        others[sr.dataKey] = rest.reduce((sum, row) => sum + Number(row[sr.dataKey] ?? 0), 0);
      });
      shownData = [...top, others];
    } else {
      shownData = top;
    }
  }
  const showDirectLabels = data.length <= 6 && !stacked;
  // Horizontal charts get a fixed, readable row height instead of squeezing every row into the card.
  const chartHeight = isHorizontal && data.length > 6 ? Math.max(180, shownData.length * ROW_HEIGHT + 30) : height;
  const lastSeriesKey = series[series.length - 1]?.dataKey;
  const isSingleSeries = series.length === 1 && !stacked;
  const resolvedSeriesColors = SERIES_COLORS;

  const valueAxis = (
    <XAxis
      type={isHorizontal ? "number" : "category"}
      dataKey={isHorizontal ? undefined : categoryKey}
      axisLine={false}
      tickLine={false}
      domain={isHorizontal ? valueDomain ?? [0, "auto"] : undefined}
      ticks={isHorizontal ? valueTicks : undefined}
      tick={{ fontSize: 11, fill: "var(--color-text-light)" }}
      tickFormatter={isHorizontal ? (value: number) => `${value}${unit ?? ""}` : undefined}
    />
  );

  const categoryAxis = (
    <YAxis
      type={isHorizontal ? "category" : "number"}
      dataKey={isHorizontal ? categoryKey : undefined}
      axisLine={false}
      tickLine={false}
      width={isHorizontal ? 170 : 32}
      domain={isHorizontal ? undefined : valueDomain}
      ticks={isHorizontal ? undefined : valueTicks}
      interval={isHorizontal && (showAllCategoryLabels || canCollapse) ? 0 : undefined}
      tick={isHorizontal ? <TruncatedTick /> : { fontSize: 11, fill: "var(--color-text-light)" }}
      tickFormatter={isHorizontal ? undefined : (value: number) => `${value}${unit ?? ""}`}
    />
  );

  return (
    <Card className={cn("border-brand-border relative", isHorizontal ? "veda-hbars" : "veda-cols", className)}>
      {showInfoIcon && (
        <button
          type="button"
          aria-label="How this is calculated"
          className="absolute top-4 right-4 w-[18px] h-[18px] rounded-full border border-brand-green/60 bg-brand-bg flex items-center justify-center text-brand-green z-10"
        >
          <Info className="w-3 h-3" />
        </button>
      )}
      <CardHeader className="pb-2">
        {insight && insightVariant === "banner" && (
          <div
            className={cn(
              "rounded-md px-3 py-2 text-brand-body-5 leading-relaxed",
              INSIGHT_TONE_CLASSES[insightTone]
            )}
            style={INSIGHT_TONE_STYLE[insightTone]}
          >
            {insight}
          </div>
        )}
        <CardTitle className="text-brand-body-3 font-semibold text-brand-text">{title}</CardTitle>
        {subtitle && <p className="text-brand-body-5 text-brand-text-light">{subtitle}</p>}
        {headerExtra && <div className="pt-2">{headerExtra}</div>}
      </CardHeader>
      <CardContent>
        {data.length === 0 ? (
          <div className="flex flex-col items-center justify-center gap-2 py-10 text-brand-text-light">
            <BarChart3 className="w-8 h-8 opacity-40" />
            <span className="text-brand-body-5">No data available</span>
          </div>
        ) : (
          <ResponsiveContainer width="100%" height={chartHeight}>
            <BarChart
              data={shownData}
              layout={isHorizontal ? "vertical" : "horizontal"}
              margin={{ top: 8, right: 8, left: 0, bottom: 0 }}
              barGap={4}
            >
              <CartesianGrid
                strokeDasharray="3 3"
                horizontal={!isHorizontal}
                vertical={isHorizontal}
                stroke="var(--color-border-subtle)"
              />
              {valueAxis}
              {categoryAxis}
              <Tooltip cursor={{ fill: "var(--color-primary)", opacity: 0.05 }} content={<BarTooltip unit={unit} />} />
              {showLegend && <Legend content={<BarLegend />} />}
              {series.map((s, seriesIndex) => (
                <Bar
                  key={s.dataKey}
                  dataKey={s.dataKey}
                  name={s.name}
                  fill={resolvedSeriesColors[seriesIndex % resolvedSeriesColors.length]}
                  // Stacked segments: only the outermost one is rounded, otherwise every junction shows a notch
                  // of background between the bars. Vertical stacks use a shape that rounds the top-most
                  // non-zero segment per category; horizontal stacks round just the last series.
                  radius={
                    isHorizontal
                      ? stacked && seriesIndex < series.length - 1
                        ? [0, 0, 0, 0]
                        : [0, 4, 4, 0]
                      : [4, 4, 0, 0]
                  }
                  shape={
                    stacked && !isHorizontal
                      ? topRoundedShape(series.slice(seriesIndex + 1).map((later) => later.dataKey))
                      : undefined
                  }
                  maxBarSize={isHorizontal ? 22 : 40}
                  stackId={stacked ? "stack" : undefined}
                >
                  {isSingleSeries &&
                    data.map((_, index) => (
                      <Cell
                        key={index}
                        fill={isHorizontal ? VEDA_BAR_COLOR : getVedaBarColor(index)}
                      />
                    ))}
                  {isHorizontal && stacked && s.dataKey === lastSeriesKey && (
                    <LabelList
                      dataKey={s.dataKey}
                      position="right"
                      content={(props: { x?: number; y?: number; width?: number; height?: number; index?: number }) => {
                        const { x = 0, y = 0, width = 0, height: barHeight = 0, index = 0 } = props;
                        const row = shownData[index];
                        if (!row) return null;
                        const total = series.reduce((sum, sr) => sum + Number(row[sr.dataKey] ?? 0), 0);
                        return (
                          <text x={x + width + 6} y={y + barHeight / 2 + 4} fontSize={11} fontWeight={600} fill="var(--color-text)">
                            {total.toLocaleString()}
                          </text>
                        );
                      }}
                    />
                  )}
                  {showDirectLabels && labelFormatter && (
                    <LabelList
                      dataKey={s.dataKey}
                      position={isHorizontal ? "right" : "top"}
                      content={(props: { x?: number; y?: number; width?: number; height?: number; value?: number; index?: number }) => {
                        const { x = 0, y = 0, width = 0, height: barHeight = 0, value, index = 0 } = props;
                        const labelX = isHorizontal ? x + width + 4 : x + width / 2;
                        const labelY = isHorizontal ? y + barHeight / 2 + 4 : y - 6;
                        return (
                          <text x={labelX} y={labelY} fontSize={11} fill="var(--color-text)" textAnchor={isHorizontal ? "start" : "middle"}>
                            {labelFormatter(Number(value), index)}
                          </text>
                        );
                      }}
                    />
                  )}
                  {showDirectLabels && !labelFormatter && (
                    <LabelList
                      dataKey={s.dataKey}
                      position={isHorizontal ? "right" : "top"}
                      formatter={(value: number) => `${value}${unit ?? ""}`}
                      style={{ fontSize: 11, fill: "var(--color-text)" }}
                    />
                  )}
                </Bar>
              ))}
            </BarChart>
          </ResponsiveContainer>
        )}

        {canCollapse && (
          <button
            type="button"
            onClick={() => setExpanded((v) => !v)}
            className="no-drag mt-2 w-full rounded-md border border-brand-border bg-white py-1.5 text-brand-body-5 font-medium text-brand-text hover:bg-brand-light"
          >
            {expanded ? `Show top ${maxItems} only` : `Show all ${data.length} (hover bars for details)`}
          </button>
        )}

        {insight && insightVariant === "plain" && (
          <p className="text-brand-body-5 text-brand-green leading-relaxed mt-3">{insight}</p>
        )}
      </CardContent>
    </Card>
  );
}
