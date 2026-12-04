import React from 'react';
import { AnalyticsCard, AnalyticsTable } from '@/components/analytics-ui';

export interface CenterPerformanceRow {
  site_name?: string;
  site?: string;
  meeting_room?: {
    utilization_rate?: string | number;
    cancellation_rate?: string | number;
    revenue?: string | number;
    utilization_trend?: '↑' | '↓' | '-' | null;
    cancellation_trend?: '↑' | '↓' | '-' | null;
    revenue_trend?: '↑' | '↓' | '-' | null;
  } | Record<string, any>;
  meeting?: Record<string, any>;
  [key: string]: any;
}

export interface CenterPerformanceOverviewCardProps {
  title?: string;
  rows: CenterPerformanceRow[];
}

const trendMark = (t: string | null | undefined) => (t === '↑' || t === '↓' ? ` ${t}` : '');

export const CenterPerformanceOverviewCard: React.FC<CenterPerformanceOverviewCardProps> = ({
  title = 'Center Wise - Meeting Room Performance Overview',
  rows,
}) => {
  const tableRows = (rows || []).map((row, idx) => {
    const m = (row.meeting_room || row.meeting || {}) as Record<string, any>;
    return {
      id: `${row.site_name || row.site || 'site'}-${idx}`,
      site: row.site_name || row.site || '-',
      util: `${m.utilization_rate ?? '-'}${trendMark(m.utilization_trend)}`,
      cancel: `${m.cancellation_rate ?? '-'}${trendMark(m.cancellation_trend)}`,
      revenue: `${m.revenue ?? '-'}${trendMark(m.revenue_trend)}`,
    } as Record<string, any>;
  });

  return (
    <AnalyticsCard title={title} subtitle={`${tableRows.length} site${tableRows.length === 1 ? '' : 's'}`}>
      <AnalyticsTable
        storageKey="dashboard-meeting-room-center-performance"
        data={tableRows}
        emptyMessage="No data available for the selected period"
        columnGroups={[
          { label: '', columns: ['site'] },
          { label: 'Meeting Room', columns: ['util', 'cancel', 'revenue'] },
        ]}
        columns={[
          { key: 'site', label: 'Site Name' },
          { key: 'util', label: 'Utilization Rate (in %)' },
          { key: 'cancel', label: 'Cancellation Rate (in %)' },
          { key: 'revenue', label: 'Revenue (in ₹)' },
        ]}
        renderCell={(r, key) => (key === 'site' ? <span className="font-semibold">{r.site}</span> : r[key])}
      />
    </AnalyticsCard>
  );
};

export default CenterPerformanceOverviewCard;
