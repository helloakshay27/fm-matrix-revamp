import React from "react";

export interface WrappedAxisTickProps {
  x?: number;
  y?: number;
  payload?: { value?: string | number };
  /** Max characters per line before wrapping onto the next line. */
  maxChars?: number;
  /** Max lines; anything longer is cut with an ellipsis (the tooltip still shows the full text). */
  maxLines?: number;
  fontSize?: number;
  fill?: string;
}

/** Splits text on spaces into lines of at most `maxChars`, hard-breaking words that are longer. */
export function wrapLabel(text: string, maxChars: number, maxLines: number): string[] {
  const words = String(text ?? "").trim().split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let line = "";
  const push = (l: string) => lines.push(l);
  for (const raw of words) {
    let word = raw;
    while (word.length > maxChars) {
      if (line) { push(line); line = ""; }
      push(word.slice(0, maxChars));
      word = word.slice(maxChars);
    }
    if (!line) line = word;
    else if ((line + " " + word).length <= maxChars) line += " " + word;
    else { push(line); line = word; }
  }
  if (line) push(line);
  if (lines.length > maxLines) {
    const kept = lines.slice(0, maxLines);
    const last = kept[maxLines - 1];
    kept[maxLines - 1] = (last.length >= maxChars ? last.slice(0, Math.max(1, maxChars - 1)) : last) + "…";
    return kept;
  }
  return lines.length ? lines : [""];
}

/**
 * Horizontal, wrapped x-axis label for recharts: use as `<XAxis tick={<WrappedAxisTick />} interval={0} height={56} />`.
 * Replaces diagonal labels: a long name like "WATER MANAGEMENT SYSTEMS" stacks on lines instead of rotating.
 */
export const WrappedAxisTick: React.FC<WrappedAxisTickProps> = ({
  x = 0,
  y = 0,
  payload,
  maxChars = 14,
  maxLines = 3,
  fontSize = 11,
  fill = "rgba(26,26,24,.48)",
}) => {
  const lines = wrapLabel(String(payload?.value ?? ""), maxChars, maxLines);
  return (
    <g transform={`translate(${x},${y})`}>
      <text textAnchor="middle" fill={fill} fontSize={fontSize} fontFamily="Poppins, system-ui, sans-serif">
        {lines.map((l, i) => (
          <tspan key={i} x={0} dy={i === 0 ? fontSize + 4 : fontSize + 2}>
            {l}
          </tspan>
        ))}
        <title>{String(payload?.value ?? "")}</title>
      </text>
    </g>
  );
};
