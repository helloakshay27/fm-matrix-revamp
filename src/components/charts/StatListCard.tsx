import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import { TableBadge, type TableBadgeTone } from "./DataTableCard";

export interface StatListRow {
  label: string;
  /** Plain value text (right-aligned, bold) — use this OR badge, not both. */
  value?: string;
  badge?: { tone: TableBadgeTone; label: string };
  onClick?: () => void;
}

export interface StatListCardProps {
  title: string;
  subtitle?: string;
  rows: StatListRow[];
  /** Grouped rows under small uppercase headings (e.g. GUEST / SUPPORT STAFF). Used instead of `rows` when set. */
  sections?: { heading: string; rows: StatListRow[] }[];
  note?: string;
  /** Cap the list to this many rows and scroll the rest inside the card. */
  maxRows?: number;
  borderTone?: "error" | "warning";
  className?: string;
}

/**
 * Simple label→value/badge list card — mirrors the repeated ".card" +
 * ".stat-line" rows pattern in fm_matrix_phase10 (29).html (Golden tickets
 * aged, Godrej Living distress, By User/Department/Tenant, Repeat
 * extensions, etc). No existing chart card covered this shape.
 */
export function StatListCard({ title, subtitle, rows, sections, note, maxRows, borderTone, className }: StatListCardProps) {
  const renderRow = (row: StatListRow, key: string) => (
    <div
      key={key}
      onClick={row.onClick}
      className={cn(
        "flex items-center justify-between gap-3 py-2 text-brand-body-5 first:pt-0 last:pb-0",
        row.onClick && "cursor-pointer hover:text-brand"
      )}
    >
      <span className="text-brand-text">{row.label}</span>
      {row.badge ? (
        <TableBadge tone={row.badge.tone}>{row.badge.label}</TableBadge>
      ) : (
        <span className="font-semibold text-brand-text flex-shrink-0">{row.value}</span>
      )}
    </div>
  );

  return (
    <Card
      className={cn(
        "border-brand-border",
        borderTone === "error" && "border-l-4 border-l-brand-error",
        borderTone === "warning" && "border-l-4 border-l-brand-warning",
        className
      )}
    >
      <CardHeader className="pb-2">
        <CardTitle className="text-brand-body-3 font-semibold text-brand-text">{title}</CardTitle>
        {subtitle && <p className="text-brand-body-5 text-brand-text-light">{subtitle}</p>}
      </CardHeader>
      <CardContent>
        <div
          className={cn(!sections && "divide-y divide-brand-border", maxRows && "no-drag overflow-y-auto pr-1")}
          style={maxRows ? { maxHeight: maxRows * 37 } : undefined}
        >
          {sections
            ? sections.map((section) => (
                <div key={section.heading} className="pb-2 last:pb-0">
                  <div className="pt-3 pb-1 text-[11px] font-bold uppercase tracking-wide text-brand-green first:pt-0">{section.heading}</div>
                  <div className="divide-y divide-brand-border">
                    {section.rows.map((row) => renderRow(row, `${section.heading}-${row.label}`))}
                  </div>
                </div>
              ))
            : rows.map((row) => renderRow(row, row.label))}
        </div>

        {note && <p className="text-brand-body-5 text-brand-text-light leading-relaxed mt-3">{note}</p>}
      </CardContent>
    </Card>
  );
}
