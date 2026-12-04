import React, { useState } from 'react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { AnalyticsCard, AnalyticsDonut, AnalyticsTable, WrappedAxisTick } from '@/components/analytics-ui';
import { ticketAnalyticsDownloadAPI } from '@/services/ticketAnalyticsDownloadAPI';
import { useToast } from '@/hooks/use-toast';

const TICK = { fill: 'rgba(26,26,24,.48)', fontSize: 11 };
const TOOLTIP_STYLE = { borderRadius: 10, border: '1px solid rgba(26,26,24,.09)', boxShadow: 'none', fontSize: 12 };

interface TicketAnalyticsCardProps {
  title: string;
  data: any;
  type: 'categoryWise' | 'tatResponse' | 'tatResolution' | 'unitCategoryWise' | 'agingMatrix';
  className?: string;
  dateRange?: {
    startDate: Date;
    endDate: Date;
  };
}

export const TicketAnalyticsCard: React.FC<TicketAnalyticsCardProps> = ({
  title,
  data,
  type,
  className = "",
  dateRange
}) => {
  const [isDownloading, setIsDownloading] = useState(false);
  const { toast } = useToast();

  const handleDownload = async () => {
    if (!dateRange) return;
    
    setIsDownloading(true);
    try {
      switch (type) {
        case 'unitCategoryWise':
          await ticketAnalyticsDownloadAPI.downloadUnitCategorywiseData(dateRange.startDate, dateRange.endDate);
          toast({
            title: "Success",
            description: "Unit category-wise data downloaded successfully"
          });
          break;
        case 'tatResponse':
          await ticketAnalyticsDownloadAPI.downloadResponseTATData(dateRange.startDate, dateRange.endDate);
          toast({
            title: "Success",
            description: "Response TAT data downloaded successfully"
          });
          break;
        case 'tatResolution':
          await ticketAnalyticsDownloadAPI.downloadResolutionTATData(dateRange.startDate, dateRange.endDate);
          toast({
            title: "Success",
            description: "Resolution TAT data downloaded successfully"
          });
          break;
        case 'agingMatrix':
          await ticketAnalyticsDownloadAPI.downloadTicketAgingMatrixData(dateRange.startDate, dateRange.endDate);
          toast({
            title: "Success",
            description: "Aging matrix data downloaded successfully"
          });
          break;
        default:
          console.error('Unknown chart type for download');
          toast({
            title: "Error",
            description: "Unknown chart type for download",
            variant: "destructive"
          });
      }
    } catch (error) {
      console.error('Error downloading data:', error);
      toast({
        title: "Error",
        description: `Failed to download ${title.toLowerCase()} data`,
        variant: "destructive"
      });
    } finally {
      setIsDownloading(false);
    }
  };
  const renderContent = () => {
    switch (type) {
      case 'categoryWise':
        return (
          <div>
            <div style={{ fontSize: 12.5, fontWeight: 600, marginBottom: 6 }}>Proactive vs Reactive</div>
            {data?.slice(0, 10).map((item: any, index: number) => (
              <div key={index} className="flex justify-between items-center" style={{ padding: '10px 0', borderBottom: '1px solid rgba(26,26,24,.08)', fontSize: 12.5 }}>
                <span>{item.category}</span>
                <div className="flex gap-2" style={{ fontSize: 11.5, fontWeight: 500 }}>
                  <span style={{ background: '#E8EFFE', color: '#2447A8', padding: '3px 10px', borderRadius: 999 }}>
                    P: {item.proactive?.Open + item.proactive?.Closed || 0}
                  </span>
                  <span style={{ background: '#FEF3DC', color: '#8A5A00', padding: '3px 10px', borderRadius: 999 }}>
                    R: {item.reactive?.Open + item.reactive?.Closed || 0}
                  </span>
                </div>
              </div>
            ))}
          </div>
        );

      case 'unitCategoryWise': {
        const chartData = data?.response?.tickets_category?.slice(0, 10).map((category: string, index: number) => ({
          category: category || 'Unknown',
          open: data.response.open_tickets[index] || 0,
          closed: data.response.closed_tickets[index] || 0,
          total: data.response.total_tickets[index] || 0
        })) || [];

        return (
          <div className="h-80">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(26,26,24,.08)" vertical={false} />
                <XAxis tick={<WrappedAxisTick />} interval={0} height={60}
                  dataKey="category"
                 
                 
                 
                 
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis tick={TICK} axisLine={false} tickLine={false} />
                <Tooltip cursor={{ fill: 'rgba(26,26,24,.04)' }} contentStyle={TOOLTIP_STYLE} />
                <Bar dataKey="open" fill="#5A4BE0" name="Open" radius={[4, 4, 0, 0]} />
                <Bar dataKey="closed" fill="#2F6FE0" name="Closed" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        );
      }

      case 'tatResponse':
        return (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <div style={{ fontSize: 12.5, fontWeight: 600, marginBottom: 8 }}>Response TAT</div>
              <AnalyticsDonut
                data={[
                  { name: 'Achieved', value: data?.response?.achieved || 0, color: '#5A4BE0' },
                  { name: 'Breached', value: data?.response?.breached || 0, color: '#2F6FE0' },
                ]}
                totalLabel="Responses"
                emphasis="Breached"
              />
            </div>
            <div>
              <div style={{ fontSize: 12.5, fontWeight: 600, marginBottom: 8 }}>Resolution TAT</div>
              <AnalyticsDonut
                data={[
                  { name: 'Achieved', value: data?.resolution?.achieved || 0, color: '#5A4BE0' },
                  { name: 'Breached', value: data?.resolution?.breached || 0, color: '#2F6FE0' },
                ]}
                totalLabel="Resolutions"
                emphasis="Breached"
              />
            </div>
          </div>
        );

      case 'tatResolution': {
        const resolutionChartData = data?.response?.categories?.map((category: string, index: number) => ({
          category,
          breached: data.response.breached[index] || 0,
          achieved: data.response.achieved[index] || 0,
          percentage_breached: data.response.percentage_breached[index] || 0,
          percentage_achieved: data.response.percentage_achieved[index] || 0
        })) || [];

        return (
          <div className="space-y-4">
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={resolutionChartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(26,26,24,.08)" vertical={false} />
                  <XAxis dataKey="category" tick={TICK} axisLine={false} tickLine={false} />
                  <YAxis tick={TICK} axisLine={false} tickLine={false} />
                  <Tooltip
                    cursor={{ fill: 'rgba(26,26,24,.04)' }}
                    contentStyle={TOOLTIP_STYLE}
                    formatter={(value, name) => [
                      `${value} (${name === 'breached' ? resolutionChartData.find((d: any) => d.category)?.percentage_breached?.toFixed(1) : resolutionChartData.find((d: any) => d.category)?.percentage_achieved?.toFixed(1)}%)`,
                      name === 'breached' ? 'Breached' : 'Achieved'
                    ]}
                  />
                  <Bar dataKey="breached" fill="#2F6FE0" name="Breached" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="achieved" fill="#5A4BE0" name="Achieved" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>

            <AnalyticsTable
              storageKey="ticket-analytics-resolution-tat"
              data={resolutionChartData.map((r: any) => ({ ...r, id: r.category }))}
              columns={[
                { key: 'category', label: 'Category' },
                { key: 'breached', label: 'Breached' },
                { key: 'achieved', label: 'Achieved' },
              ]}
              renderCell={(item: any, key) => {
                if (key === 'category') return <span className="font-semibold">{item.category}</span>;
                if (key === 'breached') return <span style={{ color: '#E5484D', fontWeight: 600 }}>{item.breached} ({item.percentage_breached?.toFixed(1)}%)</span>;
                return <span style={{ color: '#12A150', fontWeight: 600 }}>{item.achieved} ({item.percentage_achieved?.toFixed(1)}%)</span>;
              }}
            />
          </div>
        );
      }

      default:
        return <div className="an-empty">No data available</div>;
    }
  };

  return (
    <AnalyticsCard
      title={title}
      onDownload={dateRange && !isDownloading ? handleDownload : undefined}
      className={className}
    >
      {renderContent()}
    </AnalyticsCard>
  );
};

export default TicketAnalyticsCard;
