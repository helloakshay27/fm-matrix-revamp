import React from "react";

/**
 * Recharts bar `shape` for stacked bars: rounds the top corners only when this segment is the highest
 * NON-ZERO one in its stack. Pass the keys of the series stacked above this one.
 *
 *   <Bar dataKey="a" stackId="s" shape={topRoundedShape(["b", "c"])} />
 *   <Bar dataKey="b" stackId="s" shape={topRoundedShape(["c"])} />
 *   <Bar dataKey="c" stackId="s" shape={topRoundedShape([])} />
 */
export const topRoundedShape =
  (keysAbove: string[], radius = 4) =>
  (props: any): React.ReactElement => {
    const { x, y, width, height, fill, payload } = props;
    if (!height || height <= 0 || !width) return <g />;
    const isTop = !keysAbove.some((k) => Number(payload?.[k]) > 0);
    const r = isTop ? Math.min(radius, width / 2, height) : 0;
    const d = `M${x},${y + height} L${x},${y + r} Q${x},${y} ${x + r},${y} L${x + width - r},${y} Q${x + width},${y} ${x + width},${y + r} L${x + width},${y + height} Z`;
    return <path d={d} fill={fill} />;
  };
