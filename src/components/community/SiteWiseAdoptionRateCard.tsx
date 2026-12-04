import React, { useMemo } from 'react';
import { AnalyticsCard, AnalyticsTable } from '@/components/analytics-ui';

interface Props {
  data: any;
}

const parsePct = (val: unknown): number => {
  const n = Number(String(val ?? '0').replace(/[^0-9.-]/g, ''));
  return Number.isFinite(n) ? Math.min(100, Math.max(0, n)) : 0;
};

export const SiteWiseAdoptionRateCard: React.FC<Props> = ({ data }) => {
  const rows: any[] = useMemo(() => {
    const arr = data?.data?.adoption_rates ?? data?.adoption_rates ?? [];
    return Array.isArray(arr) ? arr : [];
  }, [data]);

  const columns = [
    { key: 'site_name', label: 'Site Name' },
    { key: 'helpdesk', label: 'Helpdesk' },
    { key: 'assets', label: 'Assets' },
    { key: 'checklist_tech', label: 'Checklist Tech' },
    { key: 'checklist_non_tech', label: 'Checklist Non-Tech' },
    { key: 'inventory', label: 'Inventory' },
    { key: 'meeting_room', label: 'Meeting Room' },
  ];

  const tableRows = useMemo(
    () =>
      rows.map((row: Record<string, unknown>) => ({
        site_name: String(row.site_name || row.site || '-'),
        helpdesk: row.helpdesk ?? '0%',
        assets: row.assets ?? '0%',
        checklist_tech: row.checklist_tech ?? '0%',
        checklist_non_tech: row.checklist_nontech ?? row.checklist_non_tech ?? '0%',
        inventory: row.inventory ?? '0%',
        meeting_room: row.meeting_room ?? '0%',
      })),
    [rows]
  );

  return (
    <AnalyticsCard title="Site Wise Adoption Rate" subtitle={rows.length ? `${rows.length} sites` : undefined}>
      <AnalyticsTable
        storageKey="exec-site-wise-adoption-rate"
        data={tableRows}
        columns={columns}
        emptyMessage="No data available for the selected period"
        renderCell={(row, key) => {
          if (key === 'site_name') return <span className="font-semibold">{row.site_name}</span>;
          const val = row[key];
          const pct = parsePct(val);
          return (
            <div className="flex items-center gap-2">
              <div className="flex-1 h-2 rounded-full overflow-hidden min-w-[50px]" style={{ background: 'rgba(26,26,24,.05)' }}>
                <div className="h-full rounded-full" style={{ width: `${pct}%`, background: '#5A4BE0' }} />
              </div>
              <span className="text-xs font-semibold whitespace-nowrap">{String(val)}</span>
            </div>
          );
        }}
      />
    </AnalyticsCard>
  );
};

export default SiteWiseAdoptionRateCard;
