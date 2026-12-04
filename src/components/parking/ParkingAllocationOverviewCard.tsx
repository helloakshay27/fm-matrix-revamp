import React, { useMemo } from 'react';
import { AnalyticsCard } from '@/components/analytics-ui';
import { ResponsiveContainer, BarChart, Bar, CartesianGrid, XAxis, YAxis, Tooltip, Legend, LabelList } from 'recharts';

export type ParkingAllocationRow = {
  site: string;
  Free: number;
  Paid: number;
  Vacant: number;
};

const ParkingAllocationOverviewCard: React.FC<{ data: any }> = ({ data }) => {
  const rows: ParkingAllocationRow[] = useMemo(() => {
    if (Array.isArray(data)) return data as ParkingAllocationRow[];
    const root = data?.data ?? data ?? [];
    return Array.isArray(root) ? (root as ParkingAllocationRow[]) : [];
  }, [data]);

  const height = Math.max(300, (rows?.length || 0) * 50);

  const TICK = { fill: 'rgba(26,26,24,.48)', fontSize: 11 };
  const hasData = rows.some((r) => (Number(r.Free) || 0) + (Number(r.Paid) || 0) + (Number(r.Vacant) || 0) > 0);

  return (
    <AnalyticsCard
      title="Parking Allocation Overview – Paid, Free & Vacant"
      subtitle={`${rows.length} site${rows.length === 1 ? '' : 's'}, count of parking slots`}
      info="Current status of parking allocation, showing the distribution between paid, free, and vacant slots."
    >
      {!hasData ? (
        <div className="an-empty">No data available for the selected period</div>
      ) : (
        <div style={{ width: '100%', height }}>
          <ResponsiveContainer>
            <BarChart data={rows} layout="vertical" margin={{ top: 10, right: 30, left: 10, bottom: 10 }} barCategoryGap="10%" barGap={3}>
              <CartesianGrid strokeDasharray="0" stroke="rgba(26,26,24,.08)" horizontal={false} />
              <XAxis type="number" tick={TICK} axisLine={false} tickLine={false} />
              <YAxis type="category" dataKey="site" tick={TICK} axisLine={false} tickLine={false} width={200} />
              <Tooltip
                cursor={{ fill: 'rgba(26,26,24,.04)' }}
                contentStyle={{ borderRadius: 12, border: '1px solid rgba(26,26,24,.09)', fontSize: 12, boxShadow: '0 4px 16px rgba(26,26,24,.08)' }}
              />
              <Legend verticalAlign="top" align="right" iconType="circle" iconSize={8} wrapperStyle={{ fontSize: 11, color: 'rgba(26,26,24,.68)' }} />
              <Bar dataKey="Free" fill="#5A4BE0" name="Free" barSize={20} radius={[0, 6, 6, 0]}>
                <LabelList dataKey="Free" position="right" style={{ fontSize: 11, fill: 'rgba(26,26,24,.48)' }} />
              </Bar>
              <Bar dataKey="Paid" fill="#2F6FE0" name="Paid" barSize={20} radius={[0, 6, 6, 0]}>
                <LabelList dataKey="Paid" position="right" style={{ fontSize: 11, fill: 'rgba(26,26,24,.48)' }} />
              </Bar>
              <Bar dataKey="Vacant" fill="#12A150" name="Vacant" barSize={20} radius={[0, 6, 6, 0]}>
                <LabelList dataKey="Vacant" position="right" style={{ fontSize: 11, fill: 'rgba(26,26,24,.48)' }} />
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}
    </AnalyticsCard>
  );
};

export default ParkingAllocationOverviewCard;
