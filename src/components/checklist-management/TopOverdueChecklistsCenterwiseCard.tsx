import React from 'react';
import { AnalyticsCard, AnalyticsTable } from '@/components/analytics-ui';

export type TopOverdueChecklistMatrix = {
  categories: string[];
  siteRows: Array<{
    site_name: string;
    categories: Array<{ category: string; overdue_percentage: number }>;
  }>;
};

export interface TopOverdueChecklistsCenterwiseCardProps {
  title?: string;
  matrix: TopOverdueChecklistMatrix;
  loading?: boolean;
  onDownload?: () => void;
}

const fmtPct = (n: number) => `${Number(n || 0).toFixed(0)}%`;

export const TopOverdueChecklistsCenterwiseCard: React.FC<TopOverdueChecklistsCenterwiseCardProps> = ({
  title = 'Top 10 Overdue Checklists – Center-wise Contribution Comparison',
  matrix,
  loading = false,
  onDownload,
}) => {
  const categories = Array.isArray(matrix?.categories) ? matrix.categories : [];
  const rows = Array.isArray(matrix?.siteRows) ? matrix.siteRows : [];

  const tableRows = rows.map((site, i) => {
    const o: Record<string, any> = { id: `${site.site_name}-${i}`, site_name: site.site_name ?? '-' };
    const byCat = new Map<string, number>();
    if (Array.isArray(site.categories)) {
      site.categories.forEach((c: any) => {
        if (c && typeof c.category === 'string') byCat.set(c.category, Number(c.overdue_percentage ?? 0));
      });
    }
    categories.forEach((cat, j) => { o[`cat${j}`] = byCat.get(cat) ?? 0; });
    return o;
  });

  return (
    <AnalyticsCard
      title={title}
      subtitle={loading ? 'Loading…' : `${rows.length} site${rows.length === 1 ? '' : 's'} across ${categories.length} checklists`}
      info="Top 10 most overdue checklists, with a center-wise breakdown of their contribution to the overall overdue count."
      onDownload={onDownload}
      loading={loading}
    >
      {!categories.length || !rows.length ? (
        <div className="an-empty">No data available for the selected period</div>
      ) : (
        <AnalyticsTable
          storageKey="dashboard-top-overdue-checklists-centerwise"
          data={tableRows}
          columns={[
            { key: 'site_name', label: 'Site Name' },
            ...categories.map((cat, j) => ({ key: `cat${j}`, label: cat })),
          ]}
          renderCell={(r, key) =>
            key === 'site_name' ? <span className="font-semibold">{r.site_name}</span> : fmtPct(r[key])
          }
        />
      )}
    </AnalyticsCard>
  );
};

export default TopOverdueChecklistsCenterwiseCard;
