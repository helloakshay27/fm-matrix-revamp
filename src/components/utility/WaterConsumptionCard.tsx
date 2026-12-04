import React from 'react';
import { AnalyticsCard, AnalyticsKpiCard, AnalyticsKpiGrid } from '@/components/analytics-ui';

interface Props { data: any }

const WaterConsumptionCard: React.FC<Props> = ({ data }) => {
  const root = data?.data ?? data ?? {};
  const kpi = root?.response ?? root ?? {};

  const formatKl = (val: any) =>
    val ? `${Number(val).toLocaleString()} kL` : '0 kL';

  const stats = [
    { label: 'Total Water Consumption', value: formatKl(kpi.total_consumption) },
    { label: 'Domestic Total', value: formatKl(kpi.domestic) },
    { label: 'Flushing Total', value: formatKl(kpi.flushing) },
    { label: 'Irrigation Total', value: formatKl(kpi.irrigation) },
  ];

  return (
    <AnalyticsCard title="Water Consumption">
      <AnalyticsKpiGrid columns={4}>
        {stats.map((s, i) => (
          <AnalyticsKpiCard key={s.label} label={s.label} value={s.value} delay={i} />
        ))}
      </AnalyticsKpiGrid>
    </AnalyticsCard>
  );
};

export default WaterConsumptionCard;
