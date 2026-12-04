import React, { useState } from 'react';
import { CheckCircle2, Clock, XCircle } from 'lucide-react';
import { AnalyticsCard, AnalyticsKpiCard, AnalyticsKpiGrid, AnalyticsTable } from '@/components/analytics-ui';

interface Props { 
  data: any;
  onDownload?: () => void;
}

// Combined AMC Overview Card (Summary + Expiring Contracts)
const AmcExpiringContractsCard: React.FC<Props> = ({ data, onDownload }) => {
  const [activeTab, setActiveTab] = useState<string>('90days');

  const root = data ?? {};

  // Compute summary totals
  const legacy = root?.data?.summary ?? root?.summary ?? null;
  const cards = root?.card_overview ?? root?.data?.card_overview ?? null;

  const summary = legacy
    ? {
        active: Number(legacy.active_amc_contracts ?? 0),
        expiry90: Number(legacy.contract_expiry_in_90_days ?? 0),
        expired: Number(legacy.contract_expired ?? 0),
      }
    : cards
    ? {
        active: Number(cards?.active_contracts?.count ?? 0),
        expiry90: Number(cards?.expiring_soon?.count ?? 0),
        expired: Number(cards?.expired_contracts?.count ?? 0),
      }
    : {
        active: Number(root.active_amc_contracts ?? 0),
        expiry90: Number(root.contract_expiry_in_90_days ?? 0),
        expired: Number(root.contract_expired ?? 0),
      };

  // Get expiring contracts data
  const dataRoot = data?.data ?? data ?? {};
  let arr: any =
    dataRoot?.expiring_contracts ??
    dataRoot?.contract_details ??
    dataRoot?.expiring_in_90_days ??
    [];
  arr = Array.isArray(arr) ? arr : [];

  // Filter rows based on expiry period
  const filterByDays = (days: number) => {
    return (arr as any[]).filter(row => {
      const endDate = new Date(row?.contract_end_date || row?.end_date || '');
      const today = new Date();
      const diffTime = endDate.getTime() - today.getTime();
      const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
      
      if (days === 90) return diffDays > 0 && diffDays <= 90;
      if (days === 45) return diffDays > 0 && diffDays <= 45;
      if (days === 30) return diffDays > 0 && diffDays <= 30;
      if (days === 15) return diffDays > 0 && diffDays <= 15;
      if (days === 0) return diffDays <= 0; // Expired
      return false;
    });
  };

  const tabs = [
    { id: '90days', label: 'Expiring in 90 Days', data: filterByDays(90) },
    { id: '45days', label: 'Expiring in 45 Days', data: filterByDays(45) },
    { id: '30days', label: 'Expiring in 30 Days', data: filterByDays(30) },
    { id: '15days', label: 'Expiring in 15 Days', data: filterByDays(15) },
    { id: 'expired', label: 'Expired', data: filterByDays(0) },
  ];

  const current = tabs.find(t => t.id === activeTab) ?? tabs[0];

  const tableRows = current.data.map((r: any, i: number) => {
    const endDate = new Date(r?.contract_end_date || r?.end_date || '');
    const diffDays = Math.ceil((endDate.getTime() - new Date().getTime()) / (1000 * 60 * 60 * 24));
    const isExpired = diffDays <= 0;
    return {
      id: i,
      site: r.site_name || r.center_name || r.site || '-',
      amc: r.amc_name || r.contract_name || r.asset_name || r.service_name || '-',
      start: r.contract_start_date || r.start_date || '-',
      end: r.contract_end_date || r.end_date || '-',
      reminder: r.renewal_reminder || r.renewal_alert || r.renewal_status ||
        (isExpired ? 'Expired' : `Expires in ${diffDays} ${diffDays === 1 ? 'day' : 'days'}`),
      cost: `₹${Number(r.projected_renewal_cost ?? r.contract_value ?? r.projected_value ?? 0).toLocaleString()}`,
      vendor: r.vendor_contact || r.vendor_name || r.vendor_email || r.vendor_details || '-',
    };
  });

  return (
    <AnalyticsCard
      title="AMC Overview"
      subtitle={`${summary.active.toLocaleString()} active · ${summary.expiry90.toLocaleString()} expiring in 90 days · ${summary.expired.toLocaleString()} expired`}
      info="Site-wise summary of AMC contracts set to expire within the selected period, supporting proactive renewal planning and vendor coordination."
      onDownload={onDownload}
    >
      <AnalyticsKpiGrid columns={3}>
        <AnalyticsKpiCard label="Active AMC Contracts" value={summary.active.toLocaleString()} detail="Currently in force" icon={<CheckCircle2 size={18} />} />
        <AnalyticsKpiCard label="Contract Expiry in 90 Days" value={summary.expiry90.toLocaleString()} detail="Renewal planning needed" icon={<Clock size={18} />} delay={1} />
        <AnalyticsKpiCard label="Contract Expired" value={summary.expired.toLocaleString()} detail="Past contract end date" icon={<XCircle size={18} />} delay={2} />
      </AnalyticsKpiGrid>

      <div className="flex flex-wrap gap-2 mb-4" role="tablist">
        {tabs.map(tab => {
          const on = tab.id === activeTab;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={on}
              onClick={() => setActiveTab(tab.id)}
              className="an-pager-btn"
              style={on ? { background: '#1A1A18', color: '#fff', borderColor: '#1A1A18' } : undefined}
            >
              {tab.label} ({tab.data.length})
            </button>
          );
        })}
      </div>

      <AnalyticsTable
        storageKey="exec-asset-amc-expiring"
        data={tableRows}
        columns={[
          { key: 'site', label: 'Site Name' },
          { key: 'amc', label: 'AMC Name' },
          { key: 'start', label: 'Contract Start Date' },
          { key: 'end', label: 'Contract End Date' },
          { key: 'reminder', label: 'Renewal Reminder' },
          { key: 'cost', label: 'Projected Renewal Cost (₹)' },
          { key: 'vendor', label: 'Vendor Contact' },
        ]}
      />
    </AnalyticsCard>
  );
};

export default AmcExpiringContractsCard;
