import React from 'react';
import { AnalyticsCard, AnalyticsTable } from '@/components/analytics-ui';

interface Props {
  data: any;
  onDownload?: () => void;
}

const CenterAssetsDowntimeMetricsCard: React.FC<Props> = ({ data, onDownload }) => {
  const root = data?.data ?? data ?? {};
  const rows: any[] = Array.isArray(root.center_metrics) ? root.center_metrics : [];

  const tableRows = rows.map((r, i) => ({
    id: i,
    site_name: r.site_name ?? '-',
    total_assets: r.total_assets ?? 0,
    critical_breakdown: r.critical?.breakdown ?? 0,
    critical_avg: r.critical?.average_day ?? 0,
    non_critical_breakdown: r.non_critical?.breakdown ?? 0,
    non_critical_avg: r.non_critical?.average_day ?? 0,
  }));

  return (
    <AnalyticsCard
      title="Site Wise – Assets And Downtime Metrics"
      subtitle={rows.length ? `${rows.length} sites` : undefined}
      onDownload={onDownload}
    >
      <AnalyticsTable
        storageKey="exec-asset-center-downtime-metrics"
        data={tableRows}
        columns={[
          { key: 'site_name', label: 'Site Name' },
          { key: 'total_assets', label: 'Total Assets' },
          { key: 'critical_breakdown', label: 'Breakdowns' },
          { key: 'critical_avg', label: 'Avg Days' },
          { key: 'non_critical_breakdown', label: 'Breakdowns' },
          { key: 'non_critical_avg', label: 'Avg Days' },
        ]}
        columnGroups={[
          { label: 'Critical', columnKeys: ['critical_breakdown', 'critical_avg'] },
          { label: 'Non-Critical', columnKeys: ['non_critical_breakdown', 'non_critical_avg'] },
        ]}
      />
    </AnalyticsCard>
  );
};

export default CenterAssetsDowntimeMetricsCard;
