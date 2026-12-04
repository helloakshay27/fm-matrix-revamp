import React, { useMemo } from 'react';
import { AnalyticsCard, AnalyticsTable } from '@/components/analytics-ui';

type Props = {
  data: any;
  onDownload?: () => void;
};

// Builds a top-10 consumables table across sites
const TopConsumablesCenterOverviewCard: React.FC<Props> = ({ data, onDownload }) => {
  const rows = useMemo(() => {
    const root = data?.data?.center_wise_consumables
      ?? data?.center_wise_consumables
      ?? [];
    return Array.isArray(root) ? root : [];
  }, [data]);

  const headers = useMemo(() => {
    const totals = new Map<string, number>();
    rows.forEach((row: any) => {
      const cons = row?.consumables && typeof row.consumables === 'object' ? row.consumables : {};
      Object.entries(cons).forEach(([name, val]) => {
        const n = Number(val) || 0;
        totals.set(String(name), (totals.get(String(name)) ?? 0) + n);
      });
    });
    return Array.from(totals.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 10)
      .map(([name]) => name);
  }, [rows]);

  const tableData = useMemo(() => {
    return rows.map((row: any) => {
      const cons = row?.consumables && typeof row.consumables === 'object' ? row.consumables : {};
      const values = headers.map((name) => Number((cons as any)[name] ?? 0));
      return { site: row?.site_name || row?.site || '-', values };
    });
  }, [rows, headers]);

  const columns = [
    { key: 'site', label: 'Site' },
    ...headers.map((h, i) => ({ key: `c${i}`, label: h })),
  ];
  const tableRows = tableData.map((r, idx) => {
    const o: Record<string, any> = { id: `${r.site}-${idx}`, site: r.site };
    r.values.forEach((v, i) => { o[`c${i}`] = v; });
    return o;
  });

  return (
    <AnalyticsCard
      title="Top Consumables – Centre-wise Overview"
      subtitle={`Top ${headers.length} consumables across ${tableData.length} site${tableData.length === 1 ? '' : 's'}`}
      info="Top 10 consumable rate used across each centre. Formula: Total consumable × (Average Sqft (1000) / Site Sqft)"
      onDownload={onDownload}
    >
      {headers.length === 0 ? (
        <div className="an-empty">No data available for the selected period</div>
      ) : (
        <AnalyticsTable
          storageKey="dashboard-top-consumables-centre-overview"
          data={tableRows}
          columns={columns}
          renderCell={(row, key) => {
            const v = (row as any)[key];
            if (key === 'site') return <span className="font-semibold">{v}</span>;
            return Number(v).toLocaleString('en-IN');
          }}
        />
      )}
    </AnalyticsCard>
  );
};

export default TopConsumablesCenterOverviewCard;
