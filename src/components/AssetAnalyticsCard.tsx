import React from 'react';
import { AnalyticsCard, AnalyticsDonut, AnalyticsBarList, ANALYTICS_PALETTE } from '@/components/analytics-ui';

interface AssetAnalyticsCardProps {
  title: string;
  data: any;
  type: 'groupWise' | 'categoryWise' | 'statusDistribution' | 'assetDistributions';
  dateRange: { startDate: Date; endDate: Date };
  onDownload?: () => void;
  onRefresh?: () => void;
  isLoading?: boolean;
  info?: string;
}

// Upstream data may carry legacy tan colours; the design palette is applied here instead.
const toRows = (data: any): { name: string; value: number; color?: string }[] =>
  Array.isArray(data)
    ? data.map((d: any) => ({ name: String(d.name ?? ''), value: Number(d.value) || 0 }))
    : [];

// The design colours non-status donuts in a fixed order from the LARGEST slice down, so colours are
// assigned after sorting by size, not by the order the API happens to return the rows.
const bySizeColours = (
  rows: { name: string; value: number }[],
  palette: string[]
): { name: string; value: number; color: string }[] =>
  [...rows]
    .sort((a, b) => b.value - a.value)
    .map((r, i) => ({ ...r, color: palette[i % palette.length] }));

const topName = (rows: { name: string; value: number }[]) =>
  rows.length ? [...rows].sort((a, b) => b.value - a.value)[0].name : '';

export const AssetAnalyticsCard: React.FC<AssetAnalyticsCardProps> = ({
  title,
  data,
  type,
  onDownload,
  isLoading = false,
  info,
}) => {
  const rows = toRows(data);
  const total = rows.reduce((s, d) => s + d.value, 0);

  let subtitle: string | undefined;
  let body: React.ReactNode;

  switch (type) {
    case 'statusDistribution': {
      const breakdown = rows.find((r) => r.name.toLowerCase() === 'breakdown')?.value ?? 0;
      subtitle = total ? `${breakdown} of ${total} assets are in breakdown and waiting on repair` : undefined;
      body = (
        <AnalyticsDonut
          data={bySizeColours(rows, ANALYTICS_PALETTE)}
          emphasis="Breakdown"
        />
      );
      break;
    }
    case 'assetDistributions': {
      const top = topName(rows);
      subtitle = top ? `${top} makes up most of the register` : undefined;
      body = (
        <AnalyticsDonut
          data={bySizeColours(rows, ['#5A4BE0', '#2F6FE0'])}
          emphasis={top}
        />
      );
      break;
    }
    case 'categoryWise': {
      const top = topName(rows);
      subtitle = top ? `${top} is the largest category in this range` : undefined;
      body = (
        <AnalyticsDonut
          data={bySizeColours(rows, ['#5A4BE0', '#2F6FE0', '#12A150', ...ANALYTICS_PALETTE.slice(3)])}
          emphasis={top}
        />
      );
      break;
    }
    case 'groupWise': {
      const sorted = [...rows].sort((a, b) => b.value - a.value);
      subtitle = sorted.length ? `${sorted[0].name} holds the most assets (${sorted[0].value})` : undefined;
      body = <AnalyticsBarList data={sorted} unit="assets" />;
      break;
    }
    default:
      body = <div className="an-empty">No chart available for this data type</div>;
  }

  return (
    <AnalyticsCard
      title={title}
      subtitle={subtitle}
      info={info}
      loading={isLoading}
      onDownload={onDownload && title !== 'Asset Status' ? onDownload : undefined}
      className="mb-4"
    >
      {body}
    </AnalyticsCard>
  );
};
