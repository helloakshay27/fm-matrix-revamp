import React, { useState } from 'react';
import { ticketAnalyticsDownloadAPI } from '@/services/ticketAnalyticsDownloadAPI';
import { useToast } from '@/hooks/use-toast';
import { AnalyticsCard, AnalyticsBarList, AnalyticsTable } from '@/components/analytics-ui';
import './ticket-analytics/ticket-analytics.css';

interface ResolutionTATData {
  success: number;
  message: string;
  response: {
    categories: string[];
    breached: number[];
    achieved: number[];
    total: number[];
    percentage_breached: number[];
    percentage_achieved: number[];
  };
  info: string;
}

interface ResolutionTATCardProps {
  data: ResolutionTATData | null;
  className?: string;
  dateRange?: {
    startDate: Date;
    endDate: Date;
  };
}

export const ResolutionTATCard: React.FC<ResolutionTATCardProps> = ({ data, className = "", dateRange }) => {
  const [isDownloading, setIsDownloading] = useState(false);
  const { toast } = useToast();

  const handleDownload = async () => {
    if (!dateRange) return;
    
    setIsDownloading(true);
    try {
      await ticketAnalyticsDownloadAPI.downloadResolutionTATData(dateRange.startDate, dateRange.endDate);
      toast({
        title: "Success",
        description: "Resolution TAT data downloaded successfully"
      });
    } catch (error) {
      console.error('Error downloading resolution TAT data:', error);
      toast({
        title: "Error",
        description: "Failed to download resolution TAT data",
        variant: "destructive"
      });
    } finally {
      setIsDownloading(false);
    }
  };
  if (!data || !data.response) {
    return (
      <AnalyticsCard title="Resolution TAT Report" onDownload={handleDownload} className={className}>
        <div className="an-empty">No data available</div>
      </AnalyticsCard>
    );
  }

  const chartData = data.response.categories.map((category, index) => ({
    category: category || 'Unknown',
    breached: data.response.breached[index] || 0,
    achieved: data.response.achieved[index] || 0,
    total: data.response.total[index] || 0,
    percentage_breached: data.response.percentage_breached[index] || 0,
    percentage_achieved: data.response.percentage_achieved[index] || 0,
  })).filter(item => item.total > 0);

  const totalAll = chartData.reduce((s, d) => s + d.total, 0);
  const achievedAll = chartData.reduce((s, d) => s + d.achieved, 0);

  return (
    <AnalyticsCard
      title="Resolution TAT Report"
      subtitle={chartData.length > 0 ? `${achievedAll.toLocaleString()} of ${totalAll.toLocaleString()} tickets resolved within TAT` : undefined}
      onDownload={handleDownload}
      className={className}
    >
      {chartData.length > 0 ? (
        <>
          <AnalyticsBarList data={chartData.map(d => ({ name: d.category, value: d.total }))} unit="tickets" />
          <div style={{ marginTop: 20 }}>
            <AnalyticsTable
              storageKey="resolution-tat-report"
              data={chartData.map(d => ({ ...d, id: d.category }))}
              columns={[
                { key: 'category', label: 'Category' },
                { key: 'breached', label: 'Breached' },
                { key: 'achieved', label: 'Achieved' },
                { key: 'total', label: 'Total' },
                { key: 'percentage_breached', label: '% Breached' },
                { key: 'percentage_achieved', label: '% Achieved' },
              ]}
              renderCell={(item, key) => {
                switch (key) {
                  case 'category':
                  case 'total':
                    return <span className="font-semibold">{(item as any)[key]}</span>;
                  case 'breached':
                    return <span style={{ color: '#E5484D' }}>{item.breached}</span>;
                  case 'achieved':
                    return <span style={{ color: '#12A150' }}>{item.achieved}</span>;
                  case 'percentage_breached':
                    return <span style={{ color: '#E5484D' }}>{item.percentage_breached.toFixed(1)}%</span>;
                  default:
                    return <span style={{ color: '#12A150' }}>{item.percentage_achieved.toFixed(1)}%</span>;
                }
              }}
            />
          </div>
        </>
      ) : (
        <div className="an-empty">No resolution TAT data available</div>
      )}
    </AnalyticsCard>
  );
};
