import React, { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { ChevronDown, SlidersHorizontal } from "lucide-react";
import {
  ComposedChart,
  Bar,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from "recharts";

import { WrappedAxisTick } from '@/components/analytics-ui';
// ─── Chart selector (Display Charts) ─────────────────────────────────────────

export interface EnergyChartSelectorProps {
  options: { id: string; label: string }[];
  selected: Record<string, boolean>;
  onToggle: (id: string) => void;
  title?: string;
}

export const EnergyChartSelector: React.FC<EnergyChartSelectorProps> = ({
  options,
  selected,
  onToggle,
  title = "Select Visible Charts",
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const wrapperRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!isOpen) return;
    const onDown = (e: MouseEvent) => {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener("mousedown", onDown);
    return () => document.removeEventListener("mousedown", onDown);
  }, [isOpen]);

  const count = options.filter((o) => selected[o.id]).length;
  const label = count === 0 || count === options.length ? "Display Charts" : `${count} Charts Selected`;

  return (
    <div ref={wrapperRef} className="relative w-full sm:w-auto">
      <Button
        variant="ghost"
        onClick={() => setIsOpen((p) => !p)}
        className="flex h-10 min-w-[220px] items-center justify-between gap-2 rounded-xl border border-[rgba(26,26,24,0.09)] bg-white px-4 text-[13px] font-medium text-[#1A1A18] hover:bg-[#F7F6F2] [&_svg]:text-[rgba(26,26,24,0.68)]"
      >
        <div className="flex items-center gap-2">
          <SlidersHorizontal className="h-4 w-4" />
          <span>{label}</span>
        </div>
        <ChevronDown className={`h-4 w-4 transition-transform duration-200 ${isOpen ? "rotate-180" : ""}`} />
      </Button>

      {isOpen && (
        <div
          className="absolute right-0 top-full mt-1.5 w-72 rounded-xl border border-[rgba(26,26,24,0.08)] bg-white shadow-[0_8px_28px_rgba(26,26,24,0.12)]"
          style={{ zIndex: 40 }}
        >
          <div className="space-y-3 p-4">
            <h4 className="text-[10.5px] font-bold uppercase tracking-[0.09em] text-[rgba(26,26,24,0.48)]">
              {title}
            </h4>
            <div className="space-y-3">
              {options.map((o) => (
                <div key={o.id} className="flex items-center space-x-2">
                  <Checkbox
                    id={`energy-chart-${o.id}`}
                    checked={!!selected[o.id]}
                    onCheckedChange={() => onToggle(o.id)}
                    className="data-[state=checked]:border-[#1A1A18] data-[state=checked]:bg-[#1A1A18]"
                  />
                  <label
                    htmlFor={`energy-chart-${o.id}`}
                    className="cursor-pointer text-[12.5px] font-medium text-[rgba(26,26,24,0.68)]"
                  >
                    {o.label}
                  </label>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

// ─── Site wise power chart (kit-styled recharts) ─────────────────────────────

const INK48 = "rgba(26,26,24,.48)";
const GRID = "rgba(26,26,24,.08)";
const BAR_COLORS = ["#5A4BE0", "#2F6FE0", "#12A150"];

export interface EnergySiteWiseChartProps {
  data: any[];
  bars: { dataKey: string; name: string }[];
  lines: { dataKey: string; name: string }[];
  xAxisKey?: string;
  height?: number;
}

const ChartTooltip = ({ active, payload, label }: any) => {
  if (!active || !payload?.length) return null;
  return (
    <div className="min-w-[160px] rounded-xl border border-[rgba(26,26,24,0.08)] bg-white p-3 shadow-[0_8px_28px_rgba(26,26,24,0.12)]">
      <p className="mb-1.5 text-[12px] font-semibold text-[#1A1A18]">{label}</p>
      {payload.map((e: any) => (
        <div key={e.dataKey} className="flex items-center gap-2 py-0.5 text-[12px]">
          <span className="h-2.5 w-2.5 shrink-0 rounded-[3px]" style={{ background: e.fill || e.stroke || e.color }} />
          <span className="text-[rgba(26,26,24,0.68)]">{e.name}</span>
          <span className="ml-auto font-semibold text-[#1A1A18]">{Number(e.value).toLocaleString()}</span>
        </div>
      ))}
    </div>
  );
};

export const EnergySiteWiseChart: React.FC<EnergySiteWiseChartProps> = ({
  data,
  bars,
  lines,
  xAxisKey = "site",
  height = 300,
}) => {
  const keys = [...bars, ...lines].map((s) => s.dataKey);
  const hasData =
    Array.isArray(data) &&
    data.length > 0 &&
    data.some((row) => keys.some((k) => Number(row?.[k]) > 0));

  if (!hasData) return <div className="an-empty">No data available for the selected period</div>;

  const tick = { fontSize: 11, fill: INK48 };
  return (
    <ResponsiveContainer width="100%" height={height}>
      <ComposedChart data={data} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
        <CartesianGrid strokeDasharray="0" vertical={false} stroke={GRID} />
        <XAxis tick={<WrappedAxisTick />} interval={0} height={60}
          dataKey={xAxisKey}
         
          axisLine={{ stroke: GRID }}
          tickLine={false}
         
         
         
         
        />
        <YAxis
          yAxisId="left"
          tick={tick}
          tickFormatter={(v: number) => v.toLocaleString("en-IN")}
          axisLine={false}
          tickLine={false}
        />
        {lines.length > 0 && (
          <YAxis yAxisId="right" orientation="right" tick={tick} axisLine={false} tickLine={false} />
        )}
        <Tooltip content={<ChartTooltip />} cursor={{ fill: "rgba(26,26,24,.04)" }} />
        <Legend
          wrapperStyle={{ paddingTop: 12, fontSize: 12, color: "rgba(26,26,24,.68)" }}
          iconType="circle"
          iconSize={8}
        />
        {bars.map((b, i) => (
          <Bar
            key={b.dataKey}
            yAxisId="left"
            dataKey={b.dataKey}
            name={b.name}
            stackId="a"
            fill={BAR_COLORS[i % BAR_COLORS.length]}
            radius={i === bars.length - 1 ? [6, 6, 0, 0] : [0, 0, 0, 0]}
            maxBarSize={48}
          />
        ))}
        {lines.map((l) => (
          <Line
            key={l.dataKey}
            yAxisId="right"
            type="monotone"
            dataKey={l.dataKey}
            name={l.name}
            stroke="#1A1A18"
            strokeWidth={2}
            dot={{ r: 3, fill: "#1A1A18", strokeWidth: 0 }}
            activeDot={{ r: 5 }}
          />
        ))}
      </ComposedChart>
    </ResponsiveContainer>
  );
};
