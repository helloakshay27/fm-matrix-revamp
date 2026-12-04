import React from 'react';
import { AnalyticsCard, AnalyticsTable } from '@/components/analytics-ui';

interface Props { data: any }

// AMC Contract Summary – Expired
const AmcExpiredContractsCard: React.FC<Props> = ({ data }) => {
  const root = data?.data ?? data ?? {};
  let arr: any =
    root?.expired_contracts ??
    root?.expired_contract_details ??
    (root?.expired && root?.expired?.contract_details) ??
    root?.contract_details ??
    [];
  arr = Array.isArray(arr) ? arr : [];
  const rows = (arr as any[]).filter(row => String(row?.status ?? row?.contract_status ?? '').toLowerCase().replace(/_/g,' ').trim() === 'expired');

  const tableRows = rows.map((r, i) => ({
    id: i,
    site: r.site_name || r.center_name || r.site || '-',
    amc: r.amc_name || r.contract_name || r.asset_name || r.service_name || '-',
    start: r.contract_start_date || r.start_date || '-',
    end: r.contract_end_date || r.end_date || '-',
    reminder: r.renewal_reminder || r.renewal_alert || r.renewal_status || '-',
    cost: Number(r.projected_renewal_cost ?? r.contract_value ?? r.projected_value ?? 0).toLocaleString(),
    vendor: r.vendor_contact || r.vendor_name || r.vendor_email || r.vendor_details || '-',
    status: r.status || r.contract_status || 'Expired',
  }));

  return (
    <AnalyticsCard
      title="AMC Contract Summary – Expired"
      subtitle={rows.length ? `${rows.length} expired contracts` : undefined}
    >
      <AnalyticsTable
        storageKey="exec-asset-amc-expired"
        data={tableRows}
        columns={[
          { key: 'site', label: 'Site Name' },
          { key: 'amc', label: 'AMC Name' },
          { key: 'start', label: 'Contract Start Date' },
          { key: 'end', label: 'Contract End Date' },
          { key: 'reminder', label: 'Renewal Reminder' },
          { key: 'cost', label: 'Projected Renewal Cost (₹)' },
          { key: 'vendor', label: 'Vendor Contact' },
          { key: 'status', label: 'Status' },
        ]}
      />
    </AnalyticsCard>
  );
};

export default AmcExpiredContractsCard;
