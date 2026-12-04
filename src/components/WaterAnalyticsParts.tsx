import React from "react";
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

const INK48 = "rgba(26,26,24,.48)";
const GRID = "rgba(26,26,24,.08)";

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

export interface WaterTimeSeriesKitChartProps {
  data: any[];
  height?: number;
}

/** Monthly water consumption (bar) with peak level (line), kit-styled. */
export const WaterTimeSeriesKitChart: React.FC<WaterTimeSeriesKitChartProps> = ({ data, height = 300 }) => {
  const hasData =
    Array.isArray(data) &&
    data.length > 0 &&
    data.some((row) => Number(row?.consumption) > 0 || Number(row?.peak) > 0);

  if (!hasData) return <div className="an-empty">No data available for the selected period</div>;

  const tick = { fontSize: 11, fill: INK48 };
  return (
    <ResponsiveContainer width="100%" height={height}>
      <ComposedChart data={data} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
        <CartesianGrid strokeDasharray="0" vertical={false} stroke={GRID} />
        <XAxis dataKey="date" tick={tick} axisLine={{ stroke: GRID }} tickLine={false} />
        <YAxis
          tick={tick}
          tickFormatter={(v: number) => v.toLocaleString("en-IN")}
          axisLine={false}
          tickLine={false}
        />
        <Tooltip content={<ChartTooltip />} cursor={{ fill: "rgba(26,26,24,.04)" }} />
        <Legend
          wrapperStyle={{ paddingTop: 12, fontSize: 12, color: "rgba(26,26,24,.68)" }}
          iconType="circle"
          iconSize={8}
        />
        <Bar dataKey="consumption" name="Consumption (KL)" fill="#5A4BE0" radius={[6, 6, 0, 0]} maxBarSize={32} />
        <Line
          type="monotone"
          dataKey="peak"
          name="Peak Level"
          stroke="#1A1A18"
          strokeWidth={2}
          dot={{ r: 3, fill: "#1A1A18", strokeWidth: 0 }}
          activeDot={{ r: 5 }}
        />
      </ComposedChart>
    </ResponsiveContainer>
  );
};
