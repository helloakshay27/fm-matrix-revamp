import React, { useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import "@/components/analytics-ui/analytics-ui.css";
import { stickyRailRef } from '@/components/analytics-ui/stickyRail';
import { useNavigate } from "react-router-dom";

interface RecentPermit {
  id: number;
  referenceNumber: string;
  permitFor: string;
  permitType: string;
  location: string;
  status: string;
  createdAt: string;
}

interface RecentPermitsSidebarProps {
  permits: {
    id: number;
    reference_number: string;
    permit_for: string;
    permit_type: string;
    location: string;
    status: string;
    created_at: string;
  }[];
  loading?: boolean;
}

export const RecentPermitsSidebar: React.FC<RecentPermitsSidebarProps> = ({
  permits,
  loading = false,
}) => {
  const navigate = useNavigate();
  const [isCollapsed, setIsCollapsed] = useState<boolean>(() => {
    try { return localStorage.getItem("sidebarCollapsed") === "true"; } catch { return false; }
  });

  const transformPermit = (p: RecentPermitsSidebarProps["permits"][0]): RecentPermit => ({
    id: p.id,
    referenceNumber: p.reference_number || "—",
    permitFor: p.permit_for || "—",
    permitType: p.permit_type || "—",
    location: p.location || "—",
    status: p.status || "—",
    createdAt: p.created_at
      ? new Date(p.created_at).toLocaleDateString("en-US", {
        day: "2-digit",
        month: "short",
        year: "numeric",
      })
      : "—",
  });

  const recentPermits: RecentPermit[] = permits.slice(0, 10).map(transformPermit);

  const pillStyle = (status: string): React.CSSProperties => {
    switch (status.toLowerCase()) {
      case "approved":
        return { background: "#E0F7EA", color: "#0B6B36" };
      case "rejected":
        return { background: "#FDE3E4", color: "#A32126" };
      case "open":
      case "extended":
        return { background: "#E8EFFE", color: "#2447A8" };
      case "hold":
        return { background: "#FEF3DC", color: "#8A5B00" };
      default:
        return { background: "#F5F4F0", color: "rgba(26,26,24,.68)" };
    }
  };

  return (
    <div
      ref={stickyRailRef} className="an-card an-rail"
      style={{
        width: isCollapsed ? 48 : 300,
        minWidth: isCollapsed ? 48 : 300,
        padding: isCollapsed ? "12px 8px" : "18px 18px 8px",
        alignSelf: "flex-start",
        position: "sticky",
        top: 0,
        transition: "width .2s",
      }}
    >
      <div
        className="flex items-center justify-between"
        style={{ marginBottom: 4, flexDirection: isCollapsed ? "column" : "row", gap: 8 }}
      >
        {!isCollapsed && <div className="an-title">Recent Permits</div>}
        <button
          className="an-gbtn"
          onClick={() =>
            setIsCollapsed((v) => {
              const next = !v;
              try { localStorage.setItem("sidebarCollapsed", String(next)); } catch { }
              return next;
            })
          }
          title={isCollapsed ? "Show recent permits" : "Hide"}
          aria-label={isCollapsed ? "Show recent permits" : "Hide recent permits"}
        >
          {isCollapsed ? <ChevronLeft size={16} /> : <ChevronRight size={16} />}
        </button>
      </div>

      {!isCollapsed && (
        <div>
          {loading && <div className="an-empty">Loading recent permits...</div>}
          {!loading && recentPermits.length === 0 && <div className="an-empty">No recent permits found</div>}

          {!loading &&
            recentPermits.map((permit, i) => (
              <div
                key={permit.id}
                style={{
                  display: "grid",
                  gridTemplateColumns: "1fr auto",
                  gap: "4px 12px",
                  padding: "14px 4px",
                  borderBottom: i === recentPermits.length - 1 ? "none" : "1px solid rgba(26,26,24,.08)",
                }}
              >
                <div style={{ minWidth: 0 }}>
                  <div style={{ fontSize: 11, color: "rgba(26,26,24,.48)", fontVariantNumeric: "tabular-nums" }}>
                    #{permit.referenceNumber} · {permit.createdAt}
                  </div>
                  <div style={{ fontSize: 13, fontWeight: 500, margin: "2px 0 6px", wordBreak: "break-word" }}>
                    {permit.permitFor}
                  </div>
                  <div style={{ fontSize: 11.5, color: "rgba(26,26,24,.68)" }}>
                    {permit.permitType}
                    {permit.location && permit.location !== "—" ? ` · ${permit.location}` : ""}
                  </div>
                </div>
                <div>
                  <span
                    style={{
                      ...pillStyle(permit.status),
                      fontSize: 11.5,
                      fontWeight: 500,
                      padding: "4px 10px",
                      borderRadius: 999,
                      whiteSpace: "nowrap",
                    }}
                  >
                    {permit.status}
                  </span>
                </div>
              </div>
            ))}
        </div>
      )}
    </div>
  );
};
