import React, { useMemo } from 'react';
import { CheckCircle2, Clock, XCircle } from 'lucide-react';
import { AnalyticsCard, AnalyticsKpiCard, AnalyticsKpiGrid, AnalyticsTable } from '@/components/analytics-ui';

interface Props {
  data: any;
  onDownload?: () => void;
}

const formatDate = (d: string) => {
  if (!d) return '-';
  try {
    return new Date(d).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
  } catch {
    return d;
  }
};

const AmcContractSummaryCard: React.FC<Props> = ({ data, onDownload }) => {
  const root = data ?? {};

  const legacy = root?.data?.summary ?? root?.summary ?? null;
  const cards = root?.card_overview ?? root?.data?.card_overview ?? null;

  const summary = legacy
    ? { active: Number(legacy.active_amc_contracts ?? 0), expiry90: Number(legacy.contract_expiry_in_90_days ?? 0), expired: Number(legacy.contract_expired ?? 0) }
    : cards
    ? { active: Number(cards?.active_contracts?.count ?? 0), expiry90: Number(cards?.expiring_soon?.count ?? 0), expired: Number(cards?.expired_contracts?.count ?? 0) }
    : { active: Number(root.active_amc_contracts ?? 0), expiry90: Number(root.contract_expiry_in_90_days ?? 0), expired: Number(root.contract_expired ?? 0) };

  const contracts: any[] = useMemo(() => {
    const arr = root?.data?.contracts ?? root?.contracts ?? root?.data?.active_contracts ?? root?.active_contracts ?? [];
    return Array.isArray(arr) ? arr : [];
  }, [data]);

  const tableRows = contracts.map((c: any, i: number) => {
    const renewal = c.renewal_reminder ?? c.expiry_reminder ?? c.days_to_expiry
      ? `Expires in ${c.days_to_expiry ?? c.days_remaining ?? '?'} days`
      : (c.renewal_reminder ?? '-');
    const status = c.status ?? c.contract_status ?? 'active';
    return {
      id: i,
      name: c.amc_name ?? c.name ?? c.title ?? '-',
      start: formatDate(c.contract_start ?? c.start_date ?? c.started_on ?? ''),
      end: formatDate(c.contract_end ?? c.end_date ?? c.ended_on ?? ''),
      renewal: typeof renewal === 'string' ? renewal : '-',
      status: String(status).replace(/_/g, ' ').replace(/\b\w/g, (ch) => ch.toUpperCase()),
    };
  });

  return (
    <AnalyticsCard
      title="AMC Contracts"
      subtitle={`${summary.active.toLocaleString()} active · ${summary.expiry90.toLocaleString()} expiring in 90 days`}
      onDownload={onDownload}
    >
      <AnalyticsKpiGrid columns={3} flush={!contracts.length}>
        <AnalyticsKpiCard label="Active Contracts" value={summary.active.toLocaleString()} detail="Currently in force" icon={<CheckCircle2 size={18} />} />
        <AnalyticsKpiCard label="Expiring in 90 days" value={summary.expiry90.toLocaleString()} detail="Renewal planning needed" icon={<Clock size={18} />} delay={1} />
        <AnalyticsKpiCard label="Expired" value={summary.expired.toLocaleString()} detail="Past contract end date" icon={<XCircle size={18} />} delay={2} />
      </AnalyticsKpiGrid>
      {contracts.length > 0 && (
        <AnalyticsTable
          storageKey="exec-asset-amc-contracts"
          data={tableRows}
          columns={[
            { key: 'name', label: 'AMC Name' },
            { key: 'start', label: 'Contract Start' },
            { key: 'end', label: 'Contract End' },
            { key: 'renewal', label: 'Renewal Reminder' },
            { key: 'status', label: 'Status' },
          ]}
        />
      )}
    </AnalyticsCard>
  );
};

export default AmcContractSummaryCard;
