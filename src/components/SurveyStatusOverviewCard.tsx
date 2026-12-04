import React, { useEffect, useState, useCallback } from 'react';
import { MessageSquare, Smile, ThumbsUp, ThumbsDown, AlertTriangle } from 'lucide-react';
import { AnalyticsCard, AnalyticsKpiCard, AnalyticsKpiGrid } from '@/components/analytics-ui';
import { useToast } from '@/hooks/use-toast';
import { surveyAnalyticsAPI, SurveyAnalyticsResponse } from '@/services/surveyAnalyticsAPI';

interface SurveyStatusOverviewCardProps {
  dateRange?: {
    startDate: Date;
    endDate: Date;
  };
  className?: string;
}

export const SurveyStatusOverviewCard: React.FC<SurveyStatusOverviewCardProps> = ({
  dateRange,
  className = ""
}) => {
  const { toast } = useToast();
  const [surveyData, setSurveyData] = useState<SurveyAnalyticsResponse['analytics'] | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const fetchSurveySummary = useCallback(async () => {
    setIsLoading(true);
    try {
      const response = await surveyAnalyticsAPI.getRealSurveyAnalytics();
      setSurveyData(response.analytics);
      console.log('Survey Overview Data:', response.analytics);
    } catch (error) {
      console.error('Error fetching survey summary:', error);
      toast({
        title: "Error",
        description: "Failed to fetch survey summary data",
        variant: "destructive"
      });
    } finally {
      setIsLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    fetchSurveySummary();
  }, [fetchSurveySummary]);

  const handleDownload = async (type: string) => {
    if (!surveyData) {
      toast({
        title: "Error",
        description: "No data available to download",
        variant: "destructive"
      });
      return;
    }

    try {
      // Mock download functionality
      await new Promise(resolve => setTimeout(resolve, 1000));

      const typeLabels: { [key: string]: string } = {
        total_surveys: 'Total Surveys',
        total_responses: 'Total Responses',
        positive_responses: 'Positive Responses',
        csat: 'CSAT Score',
        negative_responses: 'Negative Responses',
        neutral_responses: 'Neutral Responses',
        complaints_count: 'Complaints'
      };

      toast({
        title: "Success",
        description: `${typeLabels[type] || type} data downloaded successfully`
      });
    } catch (error) {
      console.error(`Error downloading ${type} data:`, error);
      toast({
        title: "Error",
        description: `Failed to download ${type} data`,
        variant: "destructive"
      });
    }
  };

  return (
    <AnalyticsCard
      title="Survey Summary"
      subtitle={surveyData ? `${surveyData.positive_responses} positive and ${surveyData.negative_responses} negative of ${surveyData.total_responses} responses` : undefined}
      loading={isLoading}
      className={className}
    >
      {isLoading ? (
        <div className="an-empty">Loading...</div>
      ) : !surveyData ? (
        <div className="an-empty">No data available</div>
      ) : (
        <AnalyticsKpiGrid columns={3}>
          <AnalyticsKpiCard label="Total Responses" value={surveyData.total_responses} icon={<MessageSquare className="w-[18px] h-[18px]" />} delay={0} />
          <AnalyticsKpiCard label="CSAT Score" value={surveyData.csat} icon={<Smile className="w-[18px] h-[18px]" style={{ color: '#12A150' }} />} delay={1} />
          <AnalyticsKpiCard label="Positive Responses" value={surveyData.positive_responses} icon={<ThumbsUp className="w-[18px] h-[18px]" style={{ color: '#12A150' }} />} delay={2} />
          <AnalyticsKpiCard label="Negative Responses" value={surveyData.negative_responses} icon={<ThumbsDown className="w-[18px] h-[18px]" style={{ color: '#E5484D' }} />} delay={3} />
          <AnalyticsKpiCard label="Complaints" value={surveyData.complaints_count} icon={<AlertTriangle className="w-[18px] h-[18px]" style={{ color: '#F2A312' }} />} delay={4} />
        </AnalyticsKpiGrid>
      )}
    </AnalyticsCard>
  );
};
