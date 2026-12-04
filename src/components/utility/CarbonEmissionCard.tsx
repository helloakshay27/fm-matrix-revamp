import React from 'react';
import { AnalyticsCard, AnalyticsKpiCard, AnalyticsKpiGrid } from '@/components/analytics-ui';

interface Props { data: any }

const CarbonEmissionCard: React.FC<Props> = ({ data }) => {
  const root = data?.data ?? data ?? {};
  const kpi = root?.response ?? root ?? {};

  const formatCo2 = (val: any) =>
    val ? `${Number(val).toLocaleString(undefined, { maximumFractionDigits: 2 })} kg CO2` : '0 kg CO2';

  const stats = [
    { label: 'Scope 1 (DG Diesel)', value: formatCo2(kpi.scope1) },
    { label: 'Scope 2 (Grid Electricity)', value: formatCo2(kpi.scope2) },
  ];

  return (
    <AnalyticsCard title="Carbon Emission Scopes">
      <AnalyticsKpiGrid columns={2}>
        {stats.map((s, i) => (
          <AnalyticsKpiCard key={s.label} label={s.label} value={s.value} delay={i} />
        ))}
      </AnalyticsKpiGrid>
    </AnalyticsCard>
  );
};

export default CarbonEmissionCard;
