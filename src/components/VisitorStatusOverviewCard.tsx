import React, { useEffect, useState } from 'react';
import { Users, UserCheck, UserX } from 'lucide-react';
import { AnalyticsCard, AnalyticsKpiCard, AnalyticsKpiGrid } from '@/components/analytics-ui';
import { visitorSummaryAPI } from '@/services/visitorSummaryAPI';
import { visitorDownloadAPI } from '@/services/visitorDownloadAPI';
import { useToast } from '@/hooks/use-toast';

interface VisitorStatusOverviewCardProps {
  dateRange?: {
    startDate: Date;
    endDate: Date;
  };
  className?: string;
}

export const VisitorStatusOverviewCard: React.FC<VisitorStatusOverviewCardProps> = ({
  dateRange,
  className = ""
}) => {
  const { toast } = useToast();
  const [visitorData, setVisitorData] = useState({
    totalVisitors: 0,
    expectedVisitors: 0,
    unexpectedVisitors: 0
  });
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    if (dateRange) {
      fetchVisitorSummary();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dateRange?.startDate, dateRange?.endDate]);

  const fetchVisitorSummary = async () => {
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

      const response = await visitorSummaryAPI.getVisitorSummary(fromDate, toDate);

      if (response.success) {
        setVisitorData({
          totalVisitors: response.totalVisitors,
          expectedVisitors: response.expectedVisitors,
          unexpectedVisitors: response.unexpectedVisitors
        });
      }
    } catch (error) {
      console.error('Error fetching visitor summary:', error);
      toast({
        title: "Error",
        description: "Failed to fetch visitor summary data",
        variant: "destructive"
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleDownload = async (type: string) => {
    if (!dateRange) {
      toast({
        title: "Error",
        description: "Please select a date range first",
        variant: "destructive"
      });
      return;
    }

    // Format date as YYYY-MM-DD for API
    const formatDate = (date: Date): string => {
      const year = date.getFullYear();
      const month = (date.getMonth() + 1).toString().padStart(2, '0');
      const day = date.getDate().toString().padStart(2, '0');
      return `${year}-${month}-${day}`;
    };
    const fromDate = formatDate(dateRange.startDate);
    const toDate = formatDate(dateRange.endDate);

    try {
      switch (type) {
        case 'total':
          await visitorDownloadAPI.downloadTotalVisitorsData(fromDate, toDate);
          break;
        case 'expected':
          await visitorDownloadAPI.downloadExpectedVisitorsData(fromDate, toDate);
          break;
        case 'unexpected':
          await visitorDownloadAPI.downloadUnexpectedVisitorsData(fromDate, toDate);
          break;
        default:
          throw new Error('Unknown download type');
      }

      toast({
        title: "Success",
        description: `${type.charAt(0).toUpperCase() + type.slice(1)} visitors data downloaded successfully`
      });
    } catch (error) {
      console.error(`Error downloading ${type} visitors data:`, error);
      toast({
        title: "Error",
        description: `Failed to download ${type} visitors data`,
        variant: "destructive"
      });
    }
  };

  const { totalVisitors, expectedVisitors, unexpectedVisitors } = visitorData;
  const pct = (n: number) => (totalVisitors ? `${Math.round((n / totalVisitors) * 100)}% of total` : 'No visitors yet');

  return (
    <AnalyticsCard
      title="Visitors Summary"
      subtitle={totalVisitors ? `${expectedVisitors} expected and ${unexpectedVisitors} unexpected visitors in this range` : undefined}
      className={className}
      loading={isLoading}
      onDownload={dateRange ? () => handleDownload('total') : undefined}
    >
      <AnalyticsKpiGrid columns={3}>
        <AnalyticsKpiCard label="Total Visitors" value={totalVisitors.toLocaleString()} detail="All visitors" icon={<Users size={18} />} />
        <AnalyticsKpiCard label="Expected" value={expectedVisitors.toLocaleString()} detail={pct(expectedVisitors)} icon={<UserCheck size={18} />} delay={1} />
        <AnalyticsKpiCard label="Unexpected" value={unexpectedVisitors.toLocaleString()} detail={pct(unexpectedVisitors)} icon={<UserX size={18} />} delay={2} />
      </AnalyticsKpiGrid>
    </AnalyticsCard>
  );
};
