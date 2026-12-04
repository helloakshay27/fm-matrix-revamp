import React from 'react';
import { AnalyticsCard, AnalyticsDonut, AnalyticsBarList, AnalyticsKpiCard, AnalyticsKpiGrid } from '@/components/analytics-ui';

interface AMCAnalyticsCardProps {
  title: string;
  data: any;
  type: 'statusOverview' | 'typeDistribution' | 'vendorPerformance' | 'expiryAnalysis' | 'costAnalysis' | 'serviceTracking' | 'complianceReport';
  className?: string;
}

export const AMCAnalyticsCard: React.FC<AMCAnalyticsCardProps> = ({
  title,
  data,
  type,
  className = ''
}) => {
  if (!data) {
    return (
      <AnalyticsCard title={title} className={className}>
        <div className="an-empty">No data available</div>
      </AnalyticsCard>
    );
  }

  const active = data.active_amc || 0;
  const inactive = data.inactive_amc || 0;
  const service = data.service_total || 0;
  const assets = data.assets_total || 0;
  let subtitle: string | undefined;

  const renderContent = () => {
    switch (type) {
      case 'statusOverview':
        subtitle = active + inactive ? `${active} of ${active + inactive} AMCs are active` : undefined;
        return (
          <AnalyticsDonut
            data={[
              { name: 'Active', value: active, color: '#5A4BE0' },
              { name: 'Inactive', value: inactive, color: '#2F6FE0' },
            ]}
          />
        );

      case 'typeDistribution':
        subtitle = service + assets ? `${service} service and ${assets} asset AMCs` : undefined;
        return <AnalyticsBarList data={[{ name: 'Service', value: service }, { name: 'Assets', value: assets }]} unit="AMCs" />;

      case 'vendorPerformance':
        subtitle = 'Contract status across vendors';
        return (
          <AnalyticsKpiGrid columns={3}>
            <AnalyticsKpiCard label="Total Vendors" value={(active + inactive).toLocaleString()} />
            <AnalyticsKpiCard label="Active Contracts" value={active.toLocaleString()} />
            <AnalyticsKpiCard label="Expired Contracts" value={inactive.toLocaleString()} />
          </AnalyticsKpiGrid>
        );

      case 'expiryAnalysis':
        return <div className="an-empty">Upcoming expirations and renewal schedules will be displayed here.</div>;
      case 'costAnalysis':
        return <div className="an-empty">Cost breakdown and budget analysis will be shown here.</div>;
      case 'serviceTracking':
        return <div className="an-empty">Service schedules and completion status will be displayed here.</div>;
      case 'complianceReport':
        return <div className="an-empty">Compliance status and regulatory requirements tracking.</div>;
      default:
        return <div className="an-empty">Chart type not implemented</div>;
    }
  };

  const body = renderContent();
  return (
    <AnalyticsCard title={title} subtitle={subtitle} className={className}>
      {body}
    </AnalyticsCard>
  );
};
