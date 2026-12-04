import React, { useMemo, useState } from "react";
import "./analytics-ui.css";

export interface DonutDatum {
  name: string;
  value: number;
  color?: string;
}

/** Default categorical palette, fixed order per the design: violet, blue, green, then lighter tints and grey. */
export const ANALYTICS_PALETTE = ["#5A4BE0", "#2F6FE0", "#12A150", "rgba(90,75,224,.5)", "rgba(47,111,224,.5)", "rgba(18,161,80,.5)", "rgba(26,26,24,.28)"];

export interface AnalyticsDonutProps {
  data: DonutDatum[];
  /** Overrides the centre total (defaults to the sum). */
  total?: number;
  totalLabel?: string;
  /** Legend row to render bold (the slice needing action). */
  emphasis?: string;
  /** Sort largest first (default true, per the design spec). */
  sort?: boolean;
}

const R = 62;
const C = 2 * Math.PI * R;

/** Ring on the left, legend (swatch, name, value, %) on the right; hover dims others and shows the slice in the centre. */
export const AnalyticsDonut: React.FC<AnalyticsDonutProps> = ({
  data,
  total,
  totalLabel = "Total",
  emphasis,
  sort = true,
}) => {
  const [active, setActive] = useState<number | null>(null);

  const rows = useMemo(() => {
    const clean = data
      .map((d, i) => ({ ...d, color: d.color ?? ANALYTICS_PALETTE[i % ANALYTICS_PALETTE.length], value: Number(d.value) || 0 }))
      .filter((d) => d.value > 0);
    return sort ? [...clean].sort((a, b) => b.value - a.value) : clean;
  }, [data, sort]);

  const sum = rows.reduce((s, d) => s + d.value, 0);
  if (!sum) return <div className="an-empty">No data available for the selected period</div>;

  let offset = 0;
  const arcs = rows.map((d, k) => {
    const len = Math.max((d.value / sum) * C - 2, 1.5);
    const el = (
      <circle
        key={d.name}
        className={`an-arc ${active === k ? "on" : ""}`}
        r={R}
        cx={80}
        cy={80}
        fill="none"
        stroke={d.color}
        strokeWidth={22}
        strokeDasharray={`${len} ${C}`}
        strokeDashoffset={-offset}
        transform="rotate(-90 80 80)"
        style={{ animationDelay: `${k * 90}ms` }}
        onMouseEnter={() => setActive(k)}
      />
    );
    offset += (d.value / sum) * C;
    return el;
  });

  const act = active != null ? rows[active] : null;
  const centreLabel = act ? (act.name.length > 18 ? `${act.name.slice(0, 17)}…` : act.name) : totalLabel;

  return (
    <div className={`an-dn ${active != null ? "h" : ""}`} onMouseLeave={() => setActive(null)}>
      <svg className="an-dsvg" viewBox="0 0 160 160">
        <circle r={R} cx={80} cy={80} fill="none" stroke="#F5F4F0" strokeWidth={22} />
        {arcs}
        <text x={80} y={80} textAnchor="middle" fontSize={24} fontWeight={600} fill="#1A1A18" fontFamily="Poppins">
          {(act ? act.value : total ?? sum).toLocaleString()}
        </text>
        <text x={80} y={97} textAnchor="middle" fontSize={9.5} fontWeight={500} fill="rgba(26,26,24,.48)" fontFamily="Poppins">
          {centreLabel}
        </text>
      </svg>
      <div className="an-legend">
        {rows.map((d, k) => (
          <div key={d.name} className={`an-lg ${active === k ? "on" : ""}`} onMouseEnter={() => setActive(k)}>
            <span className="an-sw" style={{ background: d.color }} />
            <span className={`n ${d.name === emphasis ? "em" : ""}`}>{d.name}</span>
            <span className="val">{d.value.toLocaleString()}</span>
            <span className="pct">{Math.round((d.value / sum) * 100)}%</span>
          </div>
        ))}
      </div>
    </div>
  );
};
