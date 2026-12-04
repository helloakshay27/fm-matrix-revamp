import React from 'react';

import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { UnitCategorywiseData } from '@/services/ticketAnalyticsAPI';
import { ticketAnalyticsDownloadAPI } from '@/services/ticketAnalyticsDownloadAPI';
import { useToast } from '@/hooks/use-toast';
import { AnalyticsCard, WrappedAxisTick } from '@/components/analytics-ui';


interface UnitCategoryWiseCardProps {
  data: UnitCategorywiseData | null;
  dateRange: {
    startDate: Date;
    endDate: Date;
  };
  className?: string;
}

export const UnitCategoryWiseCard: React.FC<UnitCategoryWiseCardProps> = ({
  data,
  dateRange,
  className = ""
}) => {
  const { toast } = useToast();

  const handleDownload = async () => {
    try {
      await ticketAnalyticsDownloadAPI.downloadUnitCategorywiseData(dateRange.startDate, dateRange.endDate);
      toast({
        title: "Success",
        description: "Unit category-wise data downloaded successfully"
      });
    } catch (error) {
      console.error('Error downloading unit category-wise data:', error);
      toast({
        title: "Error",
        description: "Failed to download unit category-wise data",
        variant: "destructive"
      });
    }
  };

  const chartData = data?.response ? data.response.tickets_category.map((category, index) => ({
    name: category,
    open: data.response.open_tickets[index] || 0,
    closed: data.response.closed_tickets[index] || 0,
    total: data.response.total_tickets[index] || 0
  })) : [];

  const totalTickets = chartData.reduce((sum, d) => sum + d.total, 0);
  const TICK = { fill: 'rgba(26,26,24,.48)', fontSize: 11 };

  return (
    <AnalyticsCard
      title="Unit Category-wise Tickets"
      subtitle={chartData.length > 0 ? `${totalTickets.toLocaleString()} tickets across ${chartData.length} categories` : undefined}
      onDownload={handleDownload}
      className={className}
    >
      <div className="w-full overflow-x-auto">
        {chartData.length > 0 ? (
          <ResponsiveContainer width="100%" height={280} className="min-w-[380px]">
            <BarChart data={chartData} margin={{ top: 10, right: 10, left: 0, bottom: 60 }} barSize={28}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(26,26,24,.08)" vertical={false} />
              <XAxis tick={<WrappedAxisTick />} interval={0} height={60} dataKey="name" axisLine={false} tickLine={false} />
              <YAxis tick={TICK} axisLine={false} tickLine={false} />
              <Tooltip cursor={{ fill: 'rgba(26,26,24,.04)' }} contentStyle={{ borderRadius: 10, border: '1px solid rgba(26,26,24,.09)', boxShadow: 'none', fontSize: 12 }} />
              <Bar dataKey="open" fill="#5A4BE0" name="Open" radius={[4, 4, 0, 0]} />
              <Bar dataKey="closed" fill="#2F6FE0" name="Closed" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        ) : (
          <div className="an-empty">No unit category-wise data available for the selected date range</div>
        )}
      </div>
    </AnalyticsCard>
  );
};
