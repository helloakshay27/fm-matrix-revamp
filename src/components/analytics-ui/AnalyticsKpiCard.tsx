import React from "react";
import "./analytics-ui.css";

export interface AnalyticsKpiCardProps {
  label: string;
  value: React.ReactNode;
  detail?: React.ReactNode;
  icon?: React.ReactNode;
  delay?: number;
}

/** Grey KPI tile: label, 24px value, one context line, white icon tile top-right. */
export const AnalyticsKpiCard: React.FC<AnalyticsKpiCardProps> = ({ label, value, detail, icon, delay = 0 }) => (
  <div className="an-kpi" style={{ animationDelay: `${delay * 60}ms` }}>
    {icon ? <div className="ic">{icon}</div> : null}
    <div className="kl">{label}</div>
    <div className="kv">{value}</div>
    {detail ? <div className="kd">{detail}</div> : null}
  </div>
);

export const AnalyticsKpiGrid: React.FC<{ children: React.ReactNode; columns?: number; flush?: boolean }> = ({ children, columns, flush }) => (
  <div
    className="an-kpis"
    style={{ ...(columns ? ({ '--an-cols': columns } as React.CSSProperties) : {}), ...(flush ? { marginBottom: 0 } : {}) }}
  >
    {children}
  </div>
);
