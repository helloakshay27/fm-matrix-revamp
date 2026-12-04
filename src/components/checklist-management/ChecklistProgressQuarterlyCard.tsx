import React from 'react';
import { getPeriodLabels } from '@/lib/periodLabel';
import { AnalyticsCard, AnalyticsTable } from '@/components/analytics-ui';

export type ChecklistProgressDetailRow = {
  site_name: string;
  current_period?: {
    Open?: number;
    "Work In Progress"?: number;
    Overdue?: number;
    "Partially Closed"?: number;
    Closed?: number;
  };
  previous_period?: {
    Open?: number;
    "Work In Progress"?: number;
    Overdue?: number;
    "Partially Closed"?: number;
    Closed?: number;
  };
  difference?: {
    Open?: number;
    "Work In Progress"?: number;
    Overdue?: number;
    "Partially Closed"?: number;
    Closed?: number;
  };
  // Legacy format support
  current?: {
    open: number;
    in_progress: number;
    overdue: number;
    partially_closed: number;
    closed: number;
  };
};

export interface ChecklistProgressQuarterlyCardProps {
  title?: string;
  rows: ChecklistProgressDetailRow[];
  loading?: boolean;
  dateRange?: { startDate: Date; endDate: Date };
  onDownload?: () => void;
}

const fmtPct = (v: number) => {
  if (!Number.isFinite(v)) return '0%';
  return Number.isInteger(v) ? `${v}%` : `${v.toFixed(2)}%`;
};

const toNum = (v: any) => {
  if (typeof v === 'number') return v;
  if (typeof v === 'string') {
    const s = v.trim().replace('%', '');
    const n = parseFloat(s);
    return isNaN(n) ? 0 : n;
  }
  return 0;
};

export const ChecklistProgressQuarterlyCard: React.FC<ChecklistProgressQuarterlyCardProps> = ({
  title,
  rows,
  loading = false,
  dateRange,
  onDownload,
}) => {
  const { periodUnit } = getPeriodLabels(dateRange?.startDate ?? new Date(), dateRange?.endDate ?? new Date());
  const computedTitle = title ?? `Checklist Progress Status`;

  const tableRows = rows.map((row, i) => {
    const curPeriod: any = row.current_period || row.current || {};
    const diff: any = row.difference || {};
    return {
      id: `${row.site_name}-${i}`,
      site_name: row.site_name,
      open: toNum(curPeriod.Open ?? curPeriod.open ?? 0),
      in_progress: toNum(curPeriod['Work In Progress'] ?? curPeriod.in_progress ?? 0),
      overdue: toNum(curPeriod.Overdue ?? curPeriod.overdue ?? 0),
      partially_closed: toNum(curPeriod['Partially Closed'] ?? curPeriod.partially_closed ?? 0),
      closed: toNum(curPeriod.Closed ?? curPeriod.closed ?? 0),
      diffOverdue: toNum(diff.Overdue ?? diff.overdue ?? 0),
      diffClosed: toNum(diff.Closed ?? diff.closed ?? 0),
    } as Record<string, any>;
  });

  const withDiff = (value: number, d: number) => (
    <span className="inline-flex items-center gap-1">
      <span>{fmtPct(value)}</span>
      {d !== 0 && (
        <span style={{ fontSize: 11, color: 'rgba(26,26,24,.48)' }}>
          ({d > 0 ? '+' : ''}{fmtPct(d)}) {d > 0 ? '▲' : '▼'}
        </span>
      )}
    </span>
  );

  return (
    <AnalyticsCard
      title={computedTitle}
      subtitle={loading ? 'Loading…' : `${rows.length} site${rows.length === 1 ? '' : 's'}, current vs previous ${periodUnit.toLowerCase()}`}
      info="Checklist progress by status across centers, comparing the current and last quarter."
      onDownload={onDownload}
      loading={loading}
    >
      <AnalyticsTable
        storageKey="dashboard-checklist-progress-quarterly"
        data={tableRows}
        emptyMessage="No data available for the selected period"
        columns={[
          { key: 'site_name', label: 'Site Name' },
          { key: 'open', label: 'Open' },
          { key: 'in_progress', label: 'In Progress' },
          { key: 'overdue', label: 'Overdue' },
          { key: 'partially_closed', label: 'Partially Closed' },
          { key: 'closed', label: 'Closed' },
        ]}
        renderCell={(r, key) => {
          if (key === 'site_name') return <span className="font-semibold">{r.site_name}</span>;
          if (key === 'overdue') return withDiff(r.overdue, r.diffOverdue);
          if (key === 'closed') return withDiff(r.closed, r.diffClosed);
          return fmtPct(r[key]);
        }}
      />
    </AnalyticsCard>
  );
};

export default ChecklistProgressQuarterlyCard;
