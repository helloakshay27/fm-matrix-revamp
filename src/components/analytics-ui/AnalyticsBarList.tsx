import React from "react";
import "./analytics-ui.css";

export interface BarListDatum {
  name: string;
  value: number;
  /** Per-row colour; falls back to the list colour. */
  color?: string;
}

export interface AnalyticsBarListProps {
  data: BarListDatum[];
  color?: string;
  /** Noun for the hover tooltip, e.g. "assets". */
  unit?: string;
  /** Show the first bar at full strength and the rest at 55% (prototype style). */
  fadeRest?: boolean;
}

/** Horizontal label / track / value rows. */
export const AnalyticsBarList: React.FC<AnalyticsBarListProps> = ({ data, color = "#5A4BE0", unit = "", fadeRest = true }) => {
  const rows = data.filter((d) => Number(d.value) > 0);
  if (!rows.length) return <div className="an-empty">No data available for the selected period</div>;
  const max = Math.max(...rows.map((d) => d.value), 1);
  const sum = rows.reduce((s, d) => s + d.value, 0);
  return (
    <div className="an-gws">
      {rows.map((d, k) => (
        <div key={d.name} className="an-gw" title={`${d.name}: ${d.value}${unit ? ` ${unit}` : ""}, ${Math.round((d.value / sum) * 100)}%`}>
          <span className="lbl">{d.name}</span>
          <div className="track">
            <div
              className="bar"
              style={{ width: `${(d.value / max) * 100}%`, background: d.color ?? color, opacity: fadeRest && k ? 0.55 : 1, animationDelay: `${k * 60}ms` }}
            />
          </div>
          <span className="num">{d.value.toLocaleString()}</span>
        </div>
      ))}
    </div>
  );
};
