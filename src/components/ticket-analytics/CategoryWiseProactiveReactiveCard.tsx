import React from 'react';

import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { TicketCategoryData } from '@/services/ticketAnalyticsAPI';
import { ticketAnalyticsDownloadAPI } from '@/services/ticketAnalyticsDownloadAPI';
import { useToast } from '@/hooks/use-toast';
import { topRoundedShape, AnalyticsCard, WrappedAxisTick } from '@/components/analytics-ui';
import './ticket-analytics.css';

const CHART_COLORS = {
  proactiveOpen: '#5A4BE0',
  proactiveClosed: '#2F6FE0',
  reactiveOpen: '#12A150',
  reactiveClosed: 'rgba(18,161,80,.5)',
};

const TICK = { fill: 'rgba(26,26,24,.48)', fontSize: 11 };

interface CategoryWiseProactiveReactiveCardProps {
  data: TicketCategoryData[];
  dateRange: {
    startDate: Date;
    endDate: Date;
  };
  className?: string;
}

export const CategoryWiseProactiveReactiveCard: React.FC<CategoryWiseProactiveReactiveCardProps> = ({
  data,
  dateRange,
  className = ""
}) => {
  const { toast } = useToast();

  const handleDownload = async () => {
    try {
      await ticketAnalyticsDownloadAPI.downloadProactiveCategorywiseData(dateRange.startDate, dateRange.endDate);
      toast({
        title: "Success",
        description: "Category-wise proactive/reactive data downloaded successfully"
      });
    } catch (error) {
      console.error('Error downloading category-wise proactive/reactive data:', error);
      toast({
        title: "Error",
        description: "Failed to download category-wise data",
        variant: "destructive"
      });
    }
  };

  const chartData = data && data.length > 0 ? data.slice(0, 10).map(categoryData => ({
    category: categoryData.category || 'Unknown',
    proactiveOpen: categoryData.proactive?.Open || 0,
    proactiveClosed: categoryData.proactive?.Closed || 0,
    reactiveOpen: categoryData.reactive?.Open || 0,
    reactiveClosed: categoryData.reactive?.Closed || 0,
    proactiveTotal: (categoryData.proactive?.Open || 0) + (categoryData.proactive?.Closed || 0),
    reactiveTotal: (categoryData.reactive?.Open || 0) + (categoryData.reactive?.Closed || 0)
  })) : [];

  const proactiveSum = chartData.reduce((s, d) => s + d.proactiveTotal, 0);
  const reactiveSum = chartData.reduce((s, d) => s + d.reactiveTotal, 0);

  return (
    <AnalyticsCard
      title="Category Wise Proactive / Reactive"
      subtitle={chartData.length > 0 ? `${proactiveSum.toLocaleString()} proactive and ${reactiveSum.toLocaleString()} reactive tickets across ${chartData.length} categories` : undefined}
      onDownload={handleDownload}
      className={className}
    >
      <div className="w-full overflow-x-auto">
        {chartData.length > 0 ? (
          <ResponsiveContainer width="100%" height={300} className="min-w-[380px]">
            <BarChart data={chartData} margin={{ top: 10, right: 10, left: 0, bottom: 55 }} barSize={24}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(26,26,24,.08)" vertical={false} />
              <XAxis tick={<WrappedAxisTick />} interval={0} height={60} dataKey="category" axisLine={false} tickLine={false} />
              <YAxis tick={TICK} axisLine={false} tickLine={false} allowDecimals={false} />
              <Tooltip cursor={{ fill: 'rgba(26,26,24,.04)' }} contentStyle={{ borderRadius: 10, border: '1px solid rgba(26,26,24,.09)', boxShadow: 'none', fontSize: 12 }} />
              <Bar dataKey="proactiveOpen" stackId="category" fill={CHART_COLORS.proactiveOpen} name="Proactive Open" shape={topRoundedShape(['proactiveClosed', 'reactiveOpen', 'reactiveClosed'])} />
              <Bar dataKey="proactiveClosed" stackId="category" fill={CHART_COLORS.proactiveClosed} name="Proactive Closed" shape={topRoundedShape(['reactiveOpen', 'reactiveClosed'])} />
              <Bar dataKey="reactiveOpen" stackId="category" fill={CHART_COLORS.reactiveOpen} name="Reactive Open" shape={topRoundedShape(['reactiveClosed'])} />
              <Bar dataKey="reactiveClosed" stackId="category" fill={CHART_COLORS.reactiveClosed} name="Reactive Closed" shape={topRoundedShape([])} />
            </BarChart>
          </ResponsiveContainer>
        ) : (
          <div className="an-empty">No category-wise data available for the selected date range</div>
        )}
      </div>
      {chartData.length > 0 && (
        <div className="flex flex-wrap gap-4 mt-3 justify-center">
          {[
            { label: 'Proactive Open', color: CHART_COLORS.proactiveOpen },
            { label: 'Proactive Closed', color: CHART_COLORS.proactiveClosed },
            { label: 'Reactive Open', color: CHART_COLORS.reactiveOpen },
            { label: 'Reactive Closed', color: CHART_COLORS.reactiveClosed },
          ].map(l => (
            <div key={l.label} className="flex items-center gap-1.5" style={{ fontSize: 12, color: 'rgba(26,26,24,.68)' }}>
              <div className="w-2.5 h-2.5 rounded-[3px]" style={{ backgroundColor: l.color }} />
              {l.label}
            </div>
          ))}
        </div>
      )}
    </AnalyticsCard>
  );
};
