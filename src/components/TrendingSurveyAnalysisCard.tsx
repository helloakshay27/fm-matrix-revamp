import React from 'react';
import { TrendingUp, MessageSquare } from 'lucide-react';
import { AnalyticsCard, AnalyticsBarList, AnalyticsKpiCard, AnalyticsKpiGrid } from '@/components/analytics-ui';

interface TrendingSurveyCardProps {
  trendingSurvey?: {
    id: number;
    name: string;
    response_count: number;
    option_selection_count: number;
  };
  onDownload?: () => void;
  className?: string;
}

export const TrendingSurveyAnalysisCard: React.FC<TrendingSurveyCardProps> = ({
  trendingSurvey,
  onDownload,
  className = '',
}) => {
  const handleDownload = () => {
    if (onDownload) onDownload();
  };

  return (
    <AnalyticsCard
      title="Trending Survey Analysis"
      subtitle={trendingSurvey ? `${trendingSurvey.name} is the top trending survey` : undefined}
      onDownload={onDownload ? handleDownload : undefined}
      className={`h-full ${className}`}
    >
      {trendingSurvey ? (
        <div className="space-y-5">
          <AnalyticsKpiGrid columns={2}>
            <AnalyticsKpiCard
              label="Top Trending Survey"
              value={<span className="text-[18px] leading-tight">{trendingSurvey.name}</span>}
              icon={<TrendingUp className="w-[18px] h-[18px]" style={{ color: '#12A150' }} />}
              delay={0}
            />
            <AnalyticsKpiCard
              label="Total Responses"
              value={trendingSurvey.response_count.toLocaleString()}
              icon={<MessageSquare className="w-[18px] h-[18px]" />}
              delay={1}
            />
          </AnalyticsKpiGrid>
          <AnalyticsBarList
            data={[{ name: 'Responses', value: trendingSurvey.response_count }]}
            color="#5A4BE0"
            unit="responses"
          />
        </div>
      ) : (
        <div className="an-empty">No trending survey data available</div>
      )}
    </AnalyticsCard>
  );
};

export default TrendingSurveyAnalysisCard;
