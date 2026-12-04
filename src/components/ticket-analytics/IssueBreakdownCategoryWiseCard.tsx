import React from 'react';

import { IssueBreakdownCategoryWise } from '@/services/ticketAnalyticsAPI';
import { AnalyticsCard, AnalyticsTable } from '@/components/analytics-ui';
import './ticket-analytics.css';

interface IssueBreakdownCategoryWiseCardProps {
  data: IssueBreakdownCategoryWise | null;
  className?: string;
}

const STATUS_ORDER = ['Pending', 'Closed', 'Open', 'On Hold', 'Reopen 1', 'Reopen', 'Received', 'Completed'];

export const IssueBreakdownCategoryWiseCard: React.FC<IssueBreakdownCategoryWiseCardProps> = ({
  data,
  className = ""
}) => {
  const categories = data?.categories || [];
  const totals = data?.totals;

  const statusKeys = React.useMemo(() => {
    const keySet = new Set<string>();
    categories.forEach(cat => {
      if (cat.statuses) {
        Object.keys(cat.statuses).forEach(k => keySet.add(k));
      }
    });
    if (totals?.statuses) {
      Object.keys(totals.statuses).forEach(k => keySet.add(k));
    }
    return Array.from(keySet).sort((a, b) => {
      const ia = STATUS_ORDER.indexOf(a);
      const ib = STATUS_ORDER.indexOf(b);
      if (ia !== -1 && ib !== -1) return ia - ib;
      if (ia !== -1) return -1;
      if (ib !== -1) return 1;
      return a.localeCompare(b);
    });
  }, [categories, totals]);

  const rows = React.useMemo(() => {
    const build = (name: string, c: any, isTotal: boolean) => {
      const r: Record<string, any> = {
        id: `${isTotal ? 'total' : 'cat'}-${name}`,
        isTotal,
        category: name,
        total_issues: c.total_issues,
        critical_p1: c.critical_p1,
        avg_tat_days: c.avg_tat_days?.toFixed(2) ?? '0.00',
      };
      statusKeys.forEach(k => { r[`status_${k}`] = c.statuses?.[k] ?? 0; });
      return r;
    };
    const out = categories.map(cat => build(cat.category, cat, false));
    if (totals) out.push(build('Total', totals, true));
    return out;
  }, [categories, totals, statusKeys]);

  return (
    <AnalyticsCard
      title="Issue Breakdown Category Wise"
      subtitle={totals ? `${totals.total_issues} issues across ${categories.length} categories` : undefined}
      className={className}
    >
      <AnalyticsTable
        storageKey="ticket-issue-breakdown-category-wise"
        data={rows}
        columns={[
          { key: 'category', label: 'Category' },
          { key: 'total_issues', label: 'Total Issues' },
          ...statusKeys.map(k => ({ key: `status_${k}`, label: k })),
          { key: 'critical_p1', label: 'Critical P1' },
          { key: 'avg_tat_days', label: 'Avg TAT Days' },
        ]}
        renderCell={(row, key) => {
          const v = (row as any)[key];
          const bold = row.isTotal;
          if (key === 'category') return <span className="font-semibold">{v}</span>;
          if (key === 'critical_p1' && !bold && v > 0) return <span style={{ color: '#E5484D', fontWeight: 600 }}>{v}</span>;
          return bold ? <span className="font-semibold">{v}</span> : v;
        }}
      />
    </AnalyticsCard>
  );
};
