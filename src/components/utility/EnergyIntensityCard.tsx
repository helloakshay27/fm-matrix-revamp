import React from 'react';
import { AnalyticsCard, AnalyticsKpiCard, AnalyticsKpiGrid } from '@/components/analytics-ui';

interface Props { data: any }

const EnergyIntensityCard: React.FC<Props> = ({ data }) => {
  const root = data?.data ?? data ?? {};

  const formatVal = (val: any) =>
    val !== null && val !== undefined ? Number(val).toLocaleString(undefined, { maximumFractionDigits: 2 }) : '0';

  const stats = [
    { label: 'Energy Intensity', value: formatVal(root.response) },
    { label: 'Factor', value: formatVal(root.factor) },
    { label: 'Power Value', value: formatVal(root.power_value) },
    { label: 'Area (sq ft)', value: formatVal(root.area) },
  ];

  return (
    <AnalyticsCard title="Energy Intensity">
      <AnalyticsKpiGrid columns={4}>
        {stats.map((s, i) => (
          <AnalyticsKpiCard key={s.label} label={s.label} value={s.value} delay={i} />
        ))}
      </AnalyticsKpiGrid>
    </AnalyticsCard>
  );
};

export default EnergyIntensityCard;
