import React, { useMemo } from 'react';

import { SiteWiseIssueSummary } from '@/services/ticketAnalyticsAPI';
import { AnalyticsCard, AnalyticsTable } from '@/components/analytics-ui';
import './ticket-analytics.css';

interface SiteWiseIssueSummaryCardProps {
  data: SiteWiseIssueSummary | null;
  className?: string;
}

export const SiteWiseIssueSummaryCard: React.FC<SiteWiseIssueSummaryCardProps> = ({
  data,
  className = '',
}) => {
  const buildings = data?.buildings ?? [];

  // Collect all unique category names across all buildings
  const allCategories = useMemo(() => {
    const set = new Set<string>();
    buildings.forEach(b => {
      Object.keys(b.categories).forEach(cat => set.add(cat));
    });
    return Array.from(set).sort();
  }, [buildings]);

  const rows = useMemo(
    () =>
      buildings.map(b => {
        const r: Record<string, any> = {
          id: b.building_id,
          building: b.location === '-1' ? 'Unassigned' : b.location,
          total_open: b.total_open,
          total_closed: b.total_closed,
          critical: b.critical,
          escalated: b.escalated,
          avg_tat_days: b.avg_tat_days.toFixed(2),
        };
        allCategories.forEach(cat => {
          r[`${cat}__open`] = b.categories[cat]?.open ?? 0;
          r[`${cat}__closed`] = b.categories[cat]?.closed ?? 0;
        });
        return r;
      }),
    [buildings, allCategories]
  );

  const totalOpen = buildings.reduce((sum, b) => sum + (b.total_open || 0), 0);
  const totalClosed = buildings.reduce((sum, b) => sum + (b.total_closed || 0), 0);

  return (
    <AnalyticsCard
      title="Site / Project-wise Issue Summary"
      subtitle={buildings.length > 0 ? `${totalOpen.toLocaleString()} open and ${totalClosed.toLocaleString()} closed across ${buildings.length} sites` : undefined}
      className={className}
    >
      {buildings.length === 0 ? (
        <div className="an-empty">No data available</div>
      ) : (
        <AnalyticsTable
          storageKey="ticket-site-wise-issue-summary"
          data={rows}
          columns={[
            { key: 'building', label: 'Building' },
            ...allCategories.flatMap(cat => [
              { key: `${cat}__open`, label: 'Open' },
              { key: `${cat}__closed`, label: 'Closed' },
            ]),
            { key: 'total_open', label: 'Total Open' },
            { key: 'total_closed', label: 'Total Closed' },
            { key: 'critical', label: 'Critical' },
            { key: 'escalated', label: 'Escalated' },
            { key: 'avg_tat_days', label: 'Avg TAT (days)' },
          ]}
          columnGroups={allCategories.map(cat => ({ label: cat, columnKeys: [`${cat}__open`, `${cat}__closed`] }))}
          renderCell={(row, key) => {
            const v = row[key];
            if (key === 'building' || key === 'total_open' || key === 'total_closed') return <span className="font-semibold">{v}</span>;
            if (key === 'critical' && v > 0) return <span style={{ color: '#E5484D', fontWeight: 600 }}>{v}</span>;
            if (key === 'escalated' && v > 0) return <span style={{ color: '#F2A312', fontWeight: 600 }}>{v}</span>;
            return v;
          }}
        />
      )}
    </AnalyticsCard>
  );
};
