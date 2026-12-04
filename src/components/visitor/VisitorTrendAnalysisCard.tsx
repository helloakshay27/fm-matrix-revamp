import React from 'react';
import { getPeriodLabels } from '@/lib/periodLabel';
import { AnalyticsCard } from '@/components/analytics-ui';
import { AN_TICK, AN_GRID, AN_TOOLTIP_STYLE } from '@/components/dashboard/anChartStyle';
import { ResponsiveContainer, BarChart, Bar, CartesianGrid, XAxis, YAxis, Tooltip, Legend, LabelList } from 'recharts';

export type VisitorTrendRow = {
  site: string;
  last: number;
  current: number;
};

const VisitorTrendAnalysisCard: React.FC<{ data: any; dateRange?: { startDate: Date; endDate: Date } } > = ({ data, dateRange }) => {
  const rows: VisitorTrendRow[] = Array.isArray(data)
    ? data
    : Array.isArray(data?.data)
      ? data.data
      : Array.isArray(data?.rows)
        ? data.rows
        : [];

  const height = Math.max(300, (rows?.length || 0) * 48);
  const { lastLabel, currentLabel, periodUnit } = getPeriodLabels(
    dateRange?.startDate ?? new Date(),
    dateRange?.endDate ?? new Date()
  );

  const hasData = rows.some((r) => Number(r.last) > 0 || Number(r.current) > 0);
  const totalCurrent = rows.reduce((t, r) => t + (Number(r.current) || 0), 0);

  return (
    <AnalyticsCard
      title="Visitor Trend Analysis"
      subtitle={rows.length ? `${totalCurrent.toLocaleString()} visitors across ${rows.length} sites, vs previous ${periodUnit.toLowerCase()}` : undefined}
    >
      {!hasData ? (
        <div className="an-empty">No data available for the selected period</div>
      ) : (
        <div style={{ width: '100%', height }}>
          <ResponsiveContainer>
            <BarChart data={rows} layout="vertical" barCategoryGap="10%" barGap={3} margin={{ top: 10, right: 40, left: 10, bottom: 10 }}>
              <CartesianGrid strokeDasharray="3 3" stroke={AN_GRID} horizontal={false} />
              <XAxis type="number" tick={AN_TICK} axisLine={false} tickLine={false} allowDecimals={false} />
              <YAxis type="category" dataKey="site" tick={AN_TICK} width={200} axisLine={false} tickLine={false} />
              <Tooltip contentStyle={AN_TOOLTIP_STYLE} cursor={{ fill: 'rgba(26,26,24,.04)' }} />
              <Legend verticalAlign="top" align="right" iconType="circle" wrapperStyle={{ fontSize: 11, color: 'rgba(26,26,24,.48)' }} />
              <Bar dataKey="last" fill="#2F6FE0" name={lastLabel} barSize={20} radius={[0, 6, 6, 0]}>
                <LabelList dataKey="last" position="right" style={{ fontSize: 11, fill: 'rgba(26,26,24,.48)' }} />
              </Bar>
              <Bar dataKey="current" fill="#5A4BE0" name={currentLabel} barSize={20} radius={[0, 6, 6, 0]}>
                <LabelList dataKey="current" position="right" style={{ fontSize: 11, fill: 'rgba(26,26,24,.48)' }} />
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}
      <p className="mt-4" style={{ fontSize: 11, color: 'rgba(26,26,24,.48)' }}>
        <strong>Note:</strong> This graph shows the total visitor count compared to the previous {periodUnit.toLowerCase()}.
      </p>
    </AnalyticsCard>
  );
};

export default VisitorTrendAnalysisCard;
