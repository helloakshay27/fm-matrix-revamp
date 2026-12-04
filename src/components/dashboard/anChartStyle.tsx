import React from "react";
import { RefreshCw } from "lucide-react";

/** Shared recharts styling for dashboard cards, matching the analytics-ui design standard. */
export const AN_TICK = { fill: "rgba(26,26,24,.48)", fontSize: 11 };
export const AN_GRID = "rgba(26,26,24,.08)";
export const AN_BAR_COLORS = ["#5A4BE0", "#2F6FE0", "#12A150"];
export const AN_TOOLTIP_STYLE: React.CSSProperties = {
  borderRadius: 10,
  border: "1px solid rgba(26,26,24,.09)",
  background: "#fff",
  boxShadow: "0 4px 16px rgba(26,26,24,.08)",
  fontSize: 12,
  color: "#1A1A18",
};

/** Ghost refresh button for AnalyticsCard `actions`. */
export const AnRefreshButton: React.FC<{ onClick: () => void; loading?: boolean }> = ({ onClick, loading }) => (
  <button type="button" className="an-gbtn" title="Refresh" aria-label="Refresh" onClick={onClick}>
    <RefreshCw size={16} className={loading ? "animate-spin" : ""} />
  </button>
);

export const AnError: React.FC<{ message: string }> = ({ message }) => (
  <div className="an-empty" style={{ minHeight: 60, color: "rgba(26,26,24,.68)" }}>{message}</div>
);
