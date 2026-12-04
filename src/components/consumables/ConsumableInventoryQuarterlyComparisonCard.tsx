import React, { useMemo } from 'react';
import { AnalyticsCard, WrappedAxisTick } from '@/components/analytics-ui';
import { getPeriodLabels } from '@/lib/periodLabel';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip } from 'recharts';

type Props = {
  data: any;
  dateRange?: { startDate: Date; endDate: Date };
  onDownload?: () => void;
};

const ConsumableInventoryQuarterlyComparisonCard: React.FC<Props> = ({ data, dateRange, onDownload }) => {
  const rows = useMemo(() => {
    const root = data?.data?.consumable_inventory_comparison
      ?? data?.consumable_inventory_comparison
      ?? data
      ?? [];
    const arr = Array.isArray(root) ? root : [];
    return arr.map((r: any) => ({
      site: r.site_name || r.site || '-',
      lastQuarter: Number(r.last_quarter ?? 0),
      currentQuarter: Number(r.current_quarter ?? 0),
    }));
  }, [data]);

  // Match AllContent scaling and ticks
  const consumableMaxRaw = useMemo(() => {
    if (!Array.isArray(rows) || rows.length === 0) return 0;
    const vals = rows.flatMap(r => [r.lastQuarter, r.currentQuarter]);
    const max = Math.max(0, ...vals);
    const rounded = Math.ceil(max / 100000) * 100000; // round up to nearest 100k
    return Math.max(rounded, max || 0);
  }, [rows]);

  const consumableTicks = useMemo(() => {
    const max = consumableMaxRaw || 0;
    if (max === 0) return [0];
    const steps = 5;
    const step = max / steps;
    return Array.from({ length: steps + 1 }, (_, i) => Math.round(step * i));
  }, [consumableMaxRaw]);

  const formatToK = (n: any) => {
    const val = Number(n || 0);
    const scaled = val / 10000; // follow AllContent's k-scaling
    return `${scaled.toFixed(1)}k`;
  };

  const { periodUnit, lastLabel, currentLabel } = getPeriodLabels(
    dateRange?.startDate ?? new Date(),
    dateRange?.endDate ?? new Date()
  );

  const TICK = { fill: 'rgba(26,26,24,.48)', fontSize: 11 };
  const hasData = rows.some((r) => r.lastQuarter > 0 || r.currentQuarter > 0);

  return (
    <AnalyticsCard
      title={`Consumable Inventory Value – ${periodUnit}ly Comparison`}
      subtitle={`${rows.length} site${rows.length === 1 ? '' : 's'}, ${lastLabel} vs ${currentLabel}`}
      info="This graph illustrates total consumable inventory usage with a comparison to the previous quarter, highlighting trends in consumption."
      onDownload={onDownload}
      className="h-full"
    >
      {!hasData ? (
        <div className="an-empty">No data available for the selected period</div>
      ) : (
        <>
          <div className="flex items-center justify-end gap-4 mb-3 flex-wrap">
            <div className="flex items-center gap-2">
              <div className="w-2.5 h-2.5 rounded-[3px]" style={{ backgroundColor: '#5A4BE0' }} />
              <span style={{ fontSize: 11, color: 'rgba(26,26,24,.68)' }}>{lastLabel}</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-2.5 h-2.5 rounded-[3px]" style={{ backgroundColor: '#2F6FE0' }} />
              <span style={{ fontSize: 11, color: 'rgba(26,26,24,.68)' }}>{currentLabel}</span>
            </div>
          </div>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={rows} margin={{ top: 10, right: 10, left: 0, bottom: 60 }} barSize={28}>
              <CartesianGrid strokeDasharray="0" stroke="rgba(26,26,24,.08)" vertical={false} />
              <XAxis tick={<WrappedAxisTick />} interval={0} height={60} dataKey="site" axisLine={false} tickLine={false} />
              <YAxis
                domain={[0, consumableMaxRaw || 0]}
                ticks={consumableTicks}
                tickFormatter={(v) => formatToK(v)}
                tick={TICK}
                axisLine={false}
                tickLine={false}
              />
              <Tooltip
                cursor={{ fill: 'rgba(26,26,24,.04)' }}
                contentStyle={{ borderRadius: 12, border: '1px solid rgba(26,26,24,.09)', fontSize: 12, boxShadow: '0 4px 16px rgba(26,26,24,.08)' }}
                formatter={(val: any, name: any) => [formatToK(val), name]}
              />
              <Bar dataKey="lastQuarter" fill="#5A4BE0" name={lastLabel} radius={[6, 6, 0, 0]} />
              <Bar dataKey="currentQuarter" fill="#2F6FE0" name={currentLabel} radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </>
      )}
    </AnalyticsCard>
  );
};

export default ConsumableInventoryQuarterlyComparisonCard;
