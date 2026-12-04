import React, { useMemo } from "react";
import { AnalyticsCard } from "@/components/analytics-ui";

type DateRange = { startDate: Date; endDate: Date };

interface MeetingRoomUtilizationCardProps {
  data: any;
  dateRange?: DateRange;
}

const getCellColor = (range: string): string => {
  if (range === "Less 30%" || range === "30%-39%") return "rgba(90,75,224,.16)";
  if (range === "40%-50%" || range === "50%-60%" || range === "60%-69%") return "rgba(90,75,224,.08)";
  return "#F5F4F0";
};

const parseRange = (label: string) => {
  if (!label || typeof label !== "string")
    return { min: -Infinity, max: Infinity };
  const lessMatch = label.match(/Less\s*(\d+)%?/i);
  if (lessMatch) {
    const max = Number(lessMatch[1]);
    return { min: -Infinity, max };
  }
  const rangeMatch = label.match(/(\d+)[^\d]*(\d+)?/);
  if (rangeMatch) {
    const a = Number(rangeMatch[1]);
    const b = rangeMatch[2] ? Number(rangeMatch[2]) : a;
    return { min: a, max: b };
  }
  return { min: -Infinity, max: Infinity };
};

export const MeetingRoomUtilizationCard: React.FC<
  MeetingRoomUtilizationCardProps
> = ({ data }) => {
  const centerList = useMemo(() => {
    const apiCenters =
      data?.data?.center_utilization_data ??
      data?.center_utilization_data ??
      null;
    return Array.isArray(apiCenters) ? apiCenters : [];
  }, [data]);

  const rangeList = useMemo(() => {
    const ranges =
      data?.data?.utilization_ranges ?? data?.utilization_ranges ?? null;
    if (ranges && typeof ranges === "object") return Object.keys(ranges);
    return [] as string[];
  }, [data]);

  const getRoomsForRange = (center: any, rangeLabel: string) => {
    const rooms = center?.rooms ?? [];
    if (!Array.isArray(rooms) || rooms.length === 0) return "";
    const { min, max } = parseRange(rangeLabel);
    const matched = rooms
      .filter((r: any) => {
        const pct = Number(
          r.utilization_percentage ?? r.utilization_percentage_percentage ?? NaN
        );
        if (Number.isNaN(pct)) return false;
        return pct >= min && pct <= max;
      })
      .map((r: any) => r.room_name || "")
      .filter(Boolean);
    return matched.join(", ");
  };

  const legend = (
    <div className="hidden sm:flex items-center gap-4 mr-2" style={{ fontSize: 11, color: "rgba(26,26,24,.68)" }}>
      {[["0–39%", "rgba(90,75,224,.16)"], ["40–69%", "rgba(90,75,224,.08)"], ["70–100%", "#F5F4F0"]].map(([l, c]) => (
        <div key={l} className="flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-[3px]" style={{ backgroundColor: c, border: "1px solid rgba(26,26,24,.09)" }} />
          {l}
        </div>
      ))}
    </div>
  );

  const line = "1px solid rgba(26,26,24,.09)";

  return (
    <AnalyticsCard
      title="Center Wise - Meeting Room Utilization"
      subtitle={`${centerList.length} center${centerList.length === 1 ? "" : "s"} by utilization band`}
      info="Meeting room-wise utilization along with corresponding utilization percentages, providing a center-wise comparison."
      actions={legend}
    >
      {centerList.length === 0 || rangeList.length === 0 ? (
        <div className="an-empty">No data available for the selected period</div>
      ) : (
        <div className="overflow-x-auto">
          <div style={{ border: line, borderRadius: 12, overflow: "hidden", minWidth: 720 }}>
            {centerList.map((center: any, siteIndex: number) => (
              <div key={siteIndex} className="grid grid-cols-9" style={{ borderTop: siteIndex ? line : undefined }}>
                <div className="p-3 font-medium text-sm text-right" style={{ background: "#F5F4F0" }}>
                  {center.center_name ||
                    center.site_name ||
                    center.name ||
                    `Center ${siteIndex + 1}`}
                </div>
                {rangeList.slice(0, 8).map((range: string, rangeIndex: number) => {
                  const roomName = getRoomsForRange(center, range);
                  return (
                    <div
                      key={rangeIndex}
                      className="p-2 text-xs font-semibold text-center min-h-[80px] flex items-center justify-center"
                      style={{ backgroundColor: getCellColor(range), borderLeft: line }}
                    >
                      {roomName ? (
                        <div className="leading-tight">
                          {roomName.includes(",")
                            ? roomName.split(",").map((name: string, i: number) => <div key={i}>{name.trim()}</div>)
                            : roomName}
                        </div>
                      ) : null}
                    </div>
                  );
                })}
              </div>
            ))}
            <div className="grid grid-cols-9" style={{ borderTop: line }}>
              <div className="p-3" />
              {rangeList.slice(0, 8).map((range, index) => (
                <div
                  key={index}
                  className="p-2 text-xs font-semibold text-center min-h-[40px] flex items-center justify-center"
                  style={{ borderLeft: line, color: "rgba(26,26,24,.68)" }}
                >
                  {range}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </AnalyticsCard>
  );
};

export default MeetingRoomUtilizationCard;
