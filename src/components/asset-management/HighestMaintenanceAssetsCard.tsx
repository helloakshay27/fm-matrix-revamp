import React from 'react';
import { AnalyticsCard, AnalyticsTable } from '@/components/analytics-ui';

interface Props {
  data: any;
  onDownload?: () => void;
}

const HighestMaintenanceAssetsCard: React.FC<Props> = ({ data, onDownload }) => {
  const root = data?.data ?? data ?? {};
  const rows: any[] = Array.isArray(root.assets_with_highest_maintenance_spend)
    ? root.assets_with_highest_maintenance_spend : [];
  const total_cost = Number(root?.total_maintenance_cost ?? 0);
  const total_percent = Number(root?.total_maintenance_percent ?? 0);

  const tableRows: Record<string, any>[] = rows.map((r, i) => ({
    id: i,
    rank: r.rank ?? i + 1,
    asset: r.asset_name_id ?? '-',
    category: r.asset_category ?? '-',
    site: r.site_name ?? '-',
    cost: `₹${Number(r.total_maintenance_cost ?? 0).toLocaleString()}`,
    percent: `${Number(r.maintenance_percent ?? 0).toFixed(2)}%`,
    remark: r.remark ?? '-',
  }));
  if (rows.length) {
    tableRows.push({
      id: 'total', isTotal: true, rank: 'Total', asset: '', category: '', site: '',
      cost: `₹${total_cost.toLocaleString()}`, percent: `${total_percent.toFixed(2)}%`, remark: '',
    });
  }

  return (
    <AnalyticsCard
      title="Assets With Highest Maintenance Spend"
      subtitle={rows.length ? `${rows.length} assets · ₹${total_cost.toLocaleString()} total` : undefined}
      onDownload={onDownload}
    >
      <AnalyticsTable
        storageKey="exec-asset-highest-maintenance"
        data={tableRows}
        columns={[
          { key: 'rank', label: 'Rank' },
          { key: 'asset', label: 'Asset Name / ID' },
          { key: 'category', label: 'Category' },
          { key: 'site', label: 'Site Name' },
          { key: 'cost', label: 'Maintenance Cost ₹' },
          { key: 'percent', label: 'Total %' },
          { key: 'remark', label: 'Remark' },
        ]}
        renderCell={(row, key) => {
          const v = row[key];
          const out = v === '' || v === null || v === undefined ? '' : v;
          return row.isTotal ? <span className="font-semibold">{out}</span> : out;
        }}
      />
    </AnalyticsCard>
  );
};

export default HighestMaintenanceAssetsCard;
