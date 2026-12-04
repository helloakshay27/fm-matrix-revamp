import { useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { ArrowUp, ArrowDown, Minus } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { cn } from "@/lib/utils";

export type TableBadgeTone = "red" | "amber" | "green" | "blue" | "grey" | "terra";

const BADGE_TONE_STYLE: Record<TableBadgeTone, React.CSSProperties> = {
  red: { backgroundColor: "rgba(218, 119, 86, 0.125)", color: "#C0303D" },
  amber: { backgroundColor: "rgba(237, 196, 136, 0.145)", color: "#B8860B" },
  green: { backgroundColor: "rgba(16, 140, 114, 0.082)", color: "#108C72" },
  blue: { backgroundColor: "rgba(107, 155, 204, 0.125)", color: "#2a5f8f" },
  grey: { backgroundColor: "rgba(121, 140, 94, 0.125)", color: "#798C5E" },
  terra: { backgroundColor: "rgba(218, 119, 86, 0.125)", color: "#B8694A" },
};

/** Small rounded status pill — mirrors ".badge" (.b-err/.b-warn/.b-ok/...) in fm_matrix_phase10 (29).html. */
export function TableBadge({ tone, children }: { tone: TableBadgeTone; children: ReactNode }) {
  return (
    <span
      className="inline-flex items-center text-[9px] font-semibold px-2 py-0.5 rounded-full tracking-wide"
      style={BADGE_TONE_STYLE[tone]}
    >
      {children}
    </span>
  );
}

/** Up/down/flat trend label — green for "good" direction, red for "bad", per the `good` flag. */
export function TrendLabel({ delta, good }: { delta: string; good?: boolean }) {
  const isFlat = delta.trim().startsWith("0") || delta.trim() === "·";
  const Icon = isFlat ? Minus : delta.trim().startsWith("-") ? ArrowDown : ArrowUp;
  const colorClass = isFlat ? "text-brand-text-light" : good ? "text-brand-success" : "text-brand";
  return (
    <span className={cn("inline-flex items-center gap-0.5 text-brand-body-5 font-medium", colorClass)}>
      <Icon className="w-3 h-3" />
      {delta}
    </span>
  );
}

export interface DataTableColumn<T> {
  key: string;
  header: string;
  align?: "left" | "right" | "center";
  render: (row: T) => ReactNode;
}

export interface DataTableCardProps<T> {
  title: string;
  subtitle?: string;
  /** Extra control rendered under the title (e.g. period tabs). */
  headerExtra?: ReactNode;
  /** Shown instead of the table when `data` is empty. */
  emptyMessage?: string;
  columns: DataTableColumn<T>[];
  data: T[];
  getRowKey: (row: T) => string | number;
  onRowClick?: (row: T) => void;
  insight?: string;
  className?: string;
  /** Rows visible before the table body scrolls. Tables with fewer rows are not capped. Default 5. */
  visibleRows?: number;
}

/**
 * Presentational analytics summary table — rounded bordered frame, coral
 * header row, zebra-striped body — mirrors the "Summary Table" structure in
 * src/components/ResolutionTATCard.tsx (the established report-table pattern
 * already used elsewhere in this codebase). Distinct from the shared
 * EnhancedTable, which targets operational CRUD tables (sort, select, export,
 * pagination); this is a static, read-only comparison table.
 */
export function DataTableCard<T>({
  title,
  subtitle,
  headerExtra,
  emptyMessage,
  columns,
  data,
  getRowKey,
  onRowClick,
  insight,
  className,
  visibleRows = 5,
}: DataTableCardProps<T>) {
  // Show `visibleRows` rows (plus the header) and scroll the rest inside the card, so long tables
  // don't stretch the page. Row heights vary (badges, wrapped text), so measure the real rows.
  const scrollRef = useRef<HTMLDivElement>(null);
  const [maxHeight, setMaxHeight] = useState<number | undefined>(undefined);

  useLayoutEffect(() => {
    const el = scrollRef.current;
    if (!el || data.length <= visibleRows) {
      setMaxHeight(undefined);
      return;
    }
    const measure = () => {
      const head = el.querySelector("thead")?.getBoundingClientRect().height ?? 0;
      const all = Array.from(el.querySelectorAll("tbody tr"));
      const rows = all.slice(0, visibleRows);
      const body = rows.reduce((sum, row) => sum + row.getBoundingClientRect().height, 0);
      // Let the next row peek out by half so it's obvious there is more data to scroll to.
      const peek = (all[visibleRows]?.getBoundingClientRect().height ?? 0) * 0.5;
      if (body > 0) setMaxHeight(Math.ceil(head + body + peek));
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    return () => observer.disconnect();
  }, [data, visibleRows]);

  return (
    <Card className={cn("border-brand-border", className)}>
      <CardHeader className="pb-2">
        <CardTitle className="text-brand-body-3 font-semibold text-brand-text">{title}</CardTitle>
        {subtitle && <p className="text-brand-body-5 text-brand-text-light">{subtitle}</p>}
        {headerExtra && <div className="pt-2">{headerExtra}</div>}
      </CardHeader>
      <CardContent>
        {data.length === 0 && emptyMessage ? (
          <div className="flex h-32 items-center justify-center text-center text-brand-body-5 text-brand-text-light">
            {emptyMessage}
          </div>
        ) : (
        <div className="rounded-xl overflow-hidden border border-brand-border">
          {/* no-drag: lets the scrollbar be grabbed without dragging the grid card. */}
          <div
            ref={scrollRef}
            className="no-drag overflow-auto veda-table-scroll"
            style={maxHeight ? { maxHeight } : undefined}
          >
            <table className="w-full text-sm border-collapse">
              <thead>
                <tr>
                  {columns.map((col) => (
                    <th
                      key={col.key}
                      className="analytics-header sticky top-0 z-10 bg-brand text-white font-semibold text-xs px-4 py-3 whitespace-nowrap text-center"
                    >
                      {col.header}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {data.map((row, rowIndex) => (
                  <tr
                    key={getRowKey(row)}
                    onClick={() => onRowClick?.(row)}
                    className={cn(rowIndex % 2 === 1 && "bg-brand-bg", onRowClick && "cursor-pointer hover:bg-brand-light")}
                  >
                    {columns.map((col) => (
                      <td
                        key={col.key}
                        className={cn(
                          "px-4 py-3 align-middle border-b border-brand-border",
                          col.align === "right" ? "text-right" : col.align === "center" ? "text-center" : "text-left"
                        )}
                      >
                        {col.render(row)}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
        )}

        {data.length > visibleRows && (
          <p className="mt-2 text-center text-brand-body-5 text-brand-text-light">
            Showing {visibleRows} of {data.length} rows · scroll the table to see all
          </p>
        )}

        {insight && <p className="text-brand-body-5 text-brand-green leading-relaxed mt-3">{insight}</p>}
      </CardContent>
    </Card>
  );
}
