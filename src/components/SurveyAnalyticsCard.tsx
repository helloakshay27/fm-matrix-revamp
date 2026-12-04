import React from 'react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell } from 'recharts';
import type { TooltipProps } from 'recharts';
import { AnalyticsCard, AnalyticsDonut, WrappedAxisTick } from '@/components/analytics-ui';

interface SurveyAnalyticsCardProps {
  title: string;
  data: Array<{ name: string; value: number; color: string }>;
  type: 'statusDistribution' | 'surveyDistributions';
  positivePercent?: number;
  negativePercent?: number;
  className?: string;
  dateRange?: {
    startDate: Date;
    endDate: Date;
  };
  onDownload?: () => void;
  xAxisLabel?: string;
  yAxisLabel?: string;
  customStyle?: {
    pieChart?: {
      outerRadius?: number;
      innerRadius?: number;
      height?: number;
    };
  };
}

const TICK = { fill: 'rgba(26,26,24,.48)', fontSize: 11 };
const AXIS_LABEL = { textAnchor: 'middle' as const, fontSize: 11, fill: 'rgba(26,26,24,.48)' };

export const SurveyAnalyticsCard: React.FC<SurveyAnalyticsCardProps> = ({
  title,
  data,
  type,
  className = '',
  onDownload,
  xAxisLabel,
  yAxisLabel,
  positivePercent,
  negativePercent,
}) => {
  const rows = data ?? [];
  const total = rows.reduce((sum, item) => sum + item.value, 0);
  const top = [...rows].sort((a, b) => b.value - a.value)[0];

  const subtitle =
    type === 'surveyDistributions'
      ? `Positive ${positivePercent ?? 0}% · Negative ${negativePercent ?? 0}%`
      : top && total
        ? `${top.name} is the most common response (${Math.round((top.value / total) * 100)}%)`
        : undefined;

  const renderBarChart = () => (
    <ResponsiveContainer width="100%" height={320}>
      <BarChart data={rows} margin={{ top: 10, right: 16, left: 0, bottom: 70 }}>
        <CartesianGrid vertical={false} stroke="rgba(26,26,24,.08)" />
        <XAxis tick={<WrappedAxisTick />} interval={0} height={60}
          dataKey="name"
         
         
         
         
         
          axisLine={false}
          tickLine={false}
          label={xAxisLabel ? { value: xAxisLabel, position: 'insideBottom', offset: -10, style: AXIS_LABEL } : undefined}
        />
        <YAxis
          allowDecimals={false}
          tick={TICK}
          axisLine={false}
          tickLine={false}
          label={yAxisLabel ? { value: yAxisLabel, angle: -90, position: 'insideLeft', style: AXIS_LABEL } : undefined}
        />
        <Tooltip
          cursor={{ fill: 'rgba(26,26,24,.04)' }}
          content={(props: TooltipProps<number, string>) => {
            const { active, payload, label } = props;
            if (active && payload && payload.length) {
              const v = (payload[0].value as number) ?? 0;
              const color = (payload[0].payload as { color?: string })?.color || '#5A4BE0';
              return (
                <div className="bg-white px-3 py-2 rounded-lg text-xs" style={{ border: '1px solid rgba(26,26,24,.09)' }}>
                  <p className="font-semibold mb-1" style={{ color: '#1A1A18' }}>{label}</p>
                  <div className="flex items-center gap-2">
                    <span className="inline-block w-2.5 h-2.5 rounded-[3px]" style={{ backgroundColor: color }} />
                    <span style={{ color: 'rgba(26,26,24,.68)' }}>Count: <span className="font-semibold" style={{ color: '#1A1A18' }}>{v}</span></span>
                  </div>
                </div>
              );
            }
            return null;
          }}
        />
        <Bar dataKey="value" radius={[6, 6, 0, 0]} maxBarSize={44}>
          {rows.map((entry, index) => (
            <Cell key={`cell-${index}`} fill={['#5A4BE0', '#2F6FE0', '#12A150'][index % 3]} />
          ))}
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  );

  return (
    <AnalyticsCard title={title} subtitle={subtitle} onDownload={onDownload} className={className}>
      {type === 'statusDistribution' ? (
        <AnalyticsDonut data={rows} sort={false} emphasis={top?.name} />
      ) : rows.length ? (
        renderBarChart()
      ) : (
        <div className="an-empty">No data available for the selected period</div>
      )}
    </AnalyticsCard>
  );
};

export default SurveyAnalyticsCard;
