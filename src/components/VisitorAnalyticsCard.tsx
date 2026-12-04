import React, { useState, useEffect } from 'react';
import { AnalyticsCard, AnalyticsDonut, AnalyticsBarList } from '@/components/analytics-ui';
import { visitorHostWiseAPI } from '@/services/visitorHostWiseAPI';

interface VisitorAnalyticsCardProps {
  title: string;
  data: any;
  type: 'purposeWise' | 'statusWise' | 'locationWise';
  className?: string;
  dateRange?: {
    startDate: Date;
    endDate: Date;
  };
}

export const VisitorAnalyticsCard: React.FC<VisitorAnalyticsCardProps> = ({
  title,
  data,
  type,
  className = "",
  dateRange
}) => {
  const [isDownloading, setIsDownloading] = useState(false);
  const [hostWiseData, setHostWiseData] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [hasApiData, setHasApiData] = useState(false);

  useEffect(() => {
    if (type === 'purposeWise' && dateRange) {
      fetchHostWiseData();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [type, dateRange?.startDate, dateRange?.endDate]);

  const fetchHostWiseData = async () => {
    if (!dateRange) return;

    setIsLoading(true);
    try {
      // Format dates as YYYY-MM-DD to match API expectation
      const formatDate = (date: Date): string => {
        const year = date.getFullYear();
        const month = (date.getMonth() + 1).toString().padStart(2, '0');
        const day = date.getDate().toString().padStart(2, '0');
        return `${year}-${month}-${day}`;
      };

      const fromDate = formatDate(dateRange.startDate);
      const toDate = formatDate(dateRange.endDate);

      const response = await visitorHostWiseAPI.getHostWiseVisitors(fromDate, toDate);

      // Transform the API response to chart data
      const chartData = Object.entries(response.host_wise_guest_count.visitorsByHost).map(([host, count]) => ({
        purpose: host.trim() || 'Unknown Host',
        count: count as number,
        percentage: 0 // Will be calculated after we have total
      }));

      // Calculate percentages
      const total = chartData.reduce((sum, item) => sum + item.count, 0);
      chartData.forEach(item => {
        item.percentage = total > 0 ? Math.round((item.count / total) * 100) : 0;
      });

      setHostWiseData(chartData);
      setHasApiData(true);
    } catch (error) {
      console.error('Error fetching host-wise data:', error);
      setHostWiseData([]);
      setHasApiData(true); // Still mark as having API data to avoid fallback
    } finally {
      setIsLoading(false);
    }
  };

  const handleDownload = async () => {
    if (!dateRange) return;

    setIsDownloading(true);
    try {
      const { visitorDownloadAPI } = await import('@/services/visitorDownloadAPI');

      switch (type) {
        case 'purposeWise':
          await visitorDownloadAPI.downloadComparisonData(dateRange.startDate, dateRange.endDate);
          break;
        case 'statusWise': {
          // Format as YYYY-MM-DD for /comparison_downloads.json
          const formatYMD = (date: Date) => date.toISOString().split('T')[0];
          await visitorDownloadAPI.downloadTypeDistributionData(formatYMD(dateRange.startDate), formatYMD(dateRange.endDate));
          break;
        }
        case 'locationWise':
          await visitorDownloadAPI.downloadUnexpectedVisitorsData(dateRange.startDate, dateRange.endDate);
          break;
        default:
          console.log(`Download not implemented for ${type} type`);
      }
    } catch (error) {
      console.error('Error downloading data:', error);
    } finally {
      setIsDownloading(false);
    }
  };

  const statusData: { name: string; value: number; color?: string }[] = data || [];
  const statusTotal = statusData.reduce((sum, item) => sum + (Number(item.value) || 0), 0);
  const topHost = [...hostWiseData].sort((x, y) => y.count - x.count)[0];

  let subtitle: string | undefined;
  let body: React.ReactNode = null;

  switch (type) {
    case 'purposeWise': {
      const purposeData = hasApiData ? hostWiseData : [];
      subtitle = topHost ? `${topHost.purpose} hosted the most visitors (${topHost.count})` : undefined;
      body = isLoading ? (
        <div className="an-empty">Loading host-wise visitor data...</div>
      ) : purposeData.length > 0 ? (
        <AnalyticsBarList
          data={[...purposeData].sort((x, y) => y.count - x.count).map((d) => ({ name: d.purpose, value: d.count }))}
          unit="visitors"
        />
      ) : (
        <div className="an-empty">No host-wise data available for the selected date range</div>
      );
      break;
    }
    case 'statusWise': {
      const top = [...statusData].sort((x, y) => y.value - x.value)[0];
      subtitle = statusTotal && top ? `${top.name} make up most of the ${statusTotal.toLocaleString()} visitors` : undefined;
      body = (
        <AnalyticsDonut
          data={statusData.map((d) => ({ name: d.name, value: d.value }))}
          totalLabel="Visitors"
          emphasis={top?.name}
        />
      );
      break;
    }
    default:
      body = <div className="an-empty">No data available</div>;
  }

  return (
    <AnalyticsCard title={title} subtitle={subtitle} className={className} loading={isDownloading} onDownload={dateRange ? handleDownload : undefined}>
      {body}
    </AnalyticsCard>
  );
};

export default VisitorAnalyticsCard;