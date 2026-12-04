import React from 'react';
import { Box, AlertTriangle, Clock } from 'lucide-react';
import { AnalyticsCard, AnalyticsKpiCard, AnalyticsKpiGrid } from '@/components/analytics-ui';

interface Props { data: any }

const CompanyAssetOverviewCard: React.FC<Props> = ({ data }) => {
  const root = data?.data ?? data ?? {};
  const overview = root.company_asset_overview ?? root ?? {};
  const total = overview?.total_available_asset ?? overview?.total_assets ?? '-';
  const breakdown = overview?.asset_in_breakdown ?? overview?.assets_in_breakdown ?? '-';
  const avgDowntime = overview?.average_downtime_days !== undefined && overview?.average_downtime_days !== null
    ? `${overview.average_downtime_days} Days`
    : '-';

  const totalNum = Number(total);
  const breakdownNum = Number(breakdown);
  const subtitle = Number.isFinite(totalNum) && Number.isFinite(breakdownNum) && totalNum > 0
    ? `${breakdownNum.toLocaleString()} of ${totalNum.toLocaleString()} assets in breakdown`
    : undefined;

  return (
    <AnalyticsCard title="Company Wise Asset Overview" subtitle={subtitle}>
      <AnalyticsKpiGrid columns={3} flush>
        <AnalyticsKpiCard label="Total Available Assets" value={total} detail="Across all sites" icon={<Box size={18} />} />
        <AnalyticsKpiCard label="Assets In Breakdown" value={breakdown} detail="Currently out of service" icon={<AlertTriangle size={18} />} delay={1} />
        <AnalyticsKpiCard label="Average Downtime" value={avgDowntime} detail="Per asset in breakdown" icon={<Clock size={18} />} delay={2} />
      </AnalyticsKpiGrid>
    </AnalyticsCard>
  );
};

export default CompanyAssetOverviewCard;
