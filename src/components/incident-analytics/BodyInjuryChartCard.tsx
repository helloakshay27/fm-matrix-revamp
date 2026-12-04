import React, { useEffect, useState } from "react";
import { AnalyticsCard, AnalyticsBarList } from "@/components/analytics-ui";
import humanBodyImg from "@/assets/human_body.png";
import incidentAnalyticsAPI from "@/services/incidentAnalyticsAPI";
import type { BodyInjuryChartResponse } from "@/services/incidentAnalyticsAPI";

export interface BodyInjuryChartApiState {
  response: BodyInjuryChartResponse | null;
  loading: boolean;
  error: string | null;
}

interface BodyInjuryChartCardProps {
  /** YYYY-MM-DD */
  startDate?: string;
  /** YYYY-MM-DD */
  endDate?: string;
  /** Comma-separated site ids from the dashboard filter (all sites, or the single selected one). */
  siteIds?: string;
  apiState?: BodyInjuryChartApiState;
}

/** "2025-01-01" -> local Date (new Date("2025-01-01") would parse as UTC). */
const parseYMD = (s?: string): Date => {
  if (!s) return new Date();
  const [y, m, d] = s.split("-").map(Number);
  return new Date(y, (m || 1) - 1, d || 1);
};

const parsePercentages = (response: BodyInjuryChartResponse | null): Record<string, number> => {
  const raw = response?.percentage ?? response?.data?.percentage ?? {};
  const mapped: Record<string, number> = {};
  Object.entries(raw).forEach(([part, value]) => {
    const n = Number(value);
    if (Number.isFinite(n)) mapped[part] = n;
  });
  return mapped;
};

// ── Coordinate space ──────────────────────────────────────────────────────────
// viewBox="-200 0 1293 873"
//   • The PNG (893×873) sits at x=0, y=0 — coordinates below are in PNG pixels.
//   • The 200 px of negative-x space is label padding on the left side.
//   • The 200 px of extra right space (893 → 1093) is label padding on the right.
//
// Body-part positions (measured on the 893×873 image):
//   Head center   ≈ (446,  85)
//   Eyes          ≈ (415,  72) and (478, 72)
//   Mouth/Tongue  ≈ (446, 128)
//   Neck          ≈ (446, 175)
//   Upper arms    ≈ (222, 320) and (618, 320)
//   Mid-thighs    ≈ (375, 495) and (518, 495)
// ─────────────────────────────────────────────────────────────────────────────

const MARKER_CONFIG: {
  key: string;
  dots: { cx: number; cy: number }[];
  linePath: string;
  labelX: number;
  labelY: number;
  anchor: "start" | "end";
}[] = [
  {
    key: "Head",
    dots: [{ cx: 446, cy: 85 }],
    linePath: "M 458 85 L 905 85 L 905 48",
    labelX: 912,
    labelY: 48,
    anchor: "start",
  },
  {
    key: "Eyes",
    dots: [
      { cx: 415, cy: 72 },
      { cx: 478, cy: 72 },
    ],
    linePath: "M 408 72 L -12 72 L -12 38",
    labelX: -18,
    labelY: 38,
    anchor: "end",
  },
  {
    key: "Tongue",
    dots: [{ cx: 446, cy: 128 }],
    linePath: "M 454 128 L 905 128",
    labelX: 912,
    labelY: 123,
    anchor: "start",
  },
  {
    key: "Neck",
    dots: [{ cx: 446, cy: 175 }],
    linePath: "M 438 175 L -12 175",
    labelX: -18,
    labelY: 170,
    anchor: "end",
  },
  {
    // Dots placed on upper-arm area of both arms
    key: "Arms",
    dots: [
      { cx: 330, cy: 320 },
      { cx: 550, cy: 320 },
    ],
    linePath: "M 317 320 L -12 320",
    labelX: -18,
    labelY: 315,
    anchor: "end",
  },
  {
    // Dots placed on mid-thigh of both legs
    key: "Legs",
    dots: [
      { cx: 375, cy: 495 },
      { cx: 518, cy: 495 },
    ],
    linePath: "M 525 495 L 905 495",
    labelX: 912,
    labelY: 490,
    anchor: "start",
  },
];

const getMarkerColor = (pct: number): string => {
  if (pct >= 20) return "#E5484D";
  if (pct >= 10) return "#F2A312";
  if (pct > 0) return "#2F6FE0";
  return "#D1D5DB";
};

const BodyInjuryChartCard: React.FC<BodyInjuryChartCardProps> = ({
  startDate,
  endDate,
  siteIds,
  apiState,
}) => {
  const [response, setResponse] = useState<BodyInjuryChartResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // GET /incident_dashboard/body_injury_chart.json -> image URL, percentages and category/body-part breakdown.
  useEffect(() => {
    if (apiState) return;
    let cancelled = false;
    setLoading(true);
    setError(null);
    incidentAnalyticsAPI
      .getBodyInjuryChart(parseYMD(startDate), parseYMD(endDate), siteIds)
      .then((res) => {
        if (cancelled) return;
        setResponse(res);
      })
      .catch((e: unknown) => {
        if (cancelled) return;
        setResponse(null);
        setError(e instanceof Error ? e.message : "Failed to load body injury data");
      })
      .finally(() => !cancelled && setLoading(false));
    return () => {
      cancelled = true;
    };
  }, [startDate, endDate, siteIds, apiState]);

  const effectiveResponse = apiState ? apiState.response : response;
  const effectiveLoading = apiState ? apiState.loading : loading;
  const effectiveError = apiState ? apiState.error : error;
  const percentages = parsePercentages(effectiveResponse);
  const sortedEntries = Object.entries(percentages).sort((a, b) => b[1] - a[1]);

  return (
    <AnalyticsCard
      title="Body Injury Map"
      subtitle={sortedEntries.length ? `${sortedEntries[0][0]} accounts for ${sortedEntries[0][1] % 1 === 0 ? sortedEntries[0][1] : sortedEntries[0][1].toFixed(1)}% of reported injuries` : "Share of reported injuries by body part"}
      className="w-full"
    >
      <div>
        <div className="flex justify-center">
              <svg
                viewBox="-200 0 1293 873"
                style={{ width: "100%", maxWidth: "460px" }}
                xmlns="http://www.w3.org/2000/svg"
              >
                <image
                  href={humanBodyImg}
                  x="0"
                  y="0"
                  width="893"
                  height="873"
                  preserveAspectRatio="xMidYMid meet"
                />

                {MARKER_CONFIG.map(
                  ({ key, dots, linePath, labelX, labelY, anchor }) => {
                    const pct = percentages[key];
                    const isActive = pct !== undefined && pct > 0;
                    const color = isActive ? getMarkerColor(pct) : "#D1D5DB";

                    return (
                      <g key={key}>
                        {/* Dashed callout line */}
                        {isActive && (
                          <path
                            d={linePath}
                            stroke={color}
                            strokeWidth="2.5"
                            fill="none"
                            opacity="0.8"
                            strokeDasharray="7 4"
                          />
                        )}

                        {/* Dot(s) on the body zone */}
                        {dots.map((dot, i) => (
                          <g key={i}>
                            {isActive && (
                              <circle
                                cx={dot.cx}
                                cy={dot.cy}
                                r="26"
                                fill={color}
                                opacity="0.15"
                              />
                            )}
                            <circle
                              cx={dot.cx}
                              cy={dot.cy}
                              r="13"
                              fill={isActive ? color : "#F3F4F6"}
                              stroke={color}
                              strokeWidth="2.5"
                            />
                            {isActive && (
                              <circle cx={dot.cx} cy={dot.cy} r="5" fill="white" />
                            )}
                          </g>
                        ))}

                        {/* Label: part name + percentage */}
                        {isActive && (
                          <text
                            textAnchor={anchor}
                            style={{ fontFamily: "Poppins, sans-serif" }}
                          >
                            <tspan x={labelX} y={labelY} fontSize="24" fill="rgba(26,26,24,.48)">
                              {key}
                            </tspan>
                            <tspan
                              x={labelX}
                              dy="36"
                              fontSize="30"
                              fontWeight="700"
                              fill={color}
                            >
                              {pct % 1 === 0 ? `${pct}%` : `${pct.toFixed(1)}%`}
                            </tspan>
                          </text>
                        )}
                      </g>
                    );
                  }
                )}
              </svg>
            </div>

        {sortedEntries.length > 0 && (
          <div className="mt-4 pt-4 border-t border-[rgba(26,26,24,.09)]">
            <AnalyticsBarList
              data={sortedEntries.map(([part, pct]) => ({ name: part, value: pct }))}
              color="#5A4BE0"
              unit="%"
            />
          </div>
        )}

        {effectiveLoading && (
          <div className="flex items-center justify-center h-16 text-[13px] text-[rgba(26,26,24,.48)]">
            Loading body injury data…
          </div>
        )}
        {!effectiveLoading && effectiveError && (
          <div className="flex items-center justify-center h-16 text-[13px] text-[#E5484D]">
            {effectiveError}
          </div>
        )}
        {!effectiveLoading && !effectiveError && sortedEntries.length === 0 && (
          <div className="flex items-center justify-center h-16 text-[13px] text-[rgba(26,26,24,.48)]">
            No injury data available
          </div>
        )}
      </div>
    </AnalyticsCard>
  );
};

export default BodyInjuryChartCard;
