import React from 'react';
import { Users, UserPlus, Activity } from 'lucide-react';
import { AnalyticsCard, AnalyticsKpiCard, AnalyticsKpiGrid } from '@/components/analytics-ui';

interface Props {
  data: any;
}

export const CommunityEngagementMetricsCard: React.FC<Props> = ({ data }) => {
  const totalActive = data?.data?.summary?.total_active_users ?? data?.data?.total_active_users ?? data?.total_active_users ?? null;
  const android = data?.data?.summary?.platform_breakdown?.android ?? data?.data?.android ?? data?.android ?? null;
  const ios = data?.data?.summary?.platform_breakdown?.ios ?? data?.data?.ios ?? data?.ios ?? null;
  const newUsers = data?.data?.new_users ?? data?.data?.summary?.new_users ?? data?.new_users ?? null;
  const last30Days = data?.data?.last_30_days_active_users ?? data?.data?.summary?.last_30_days_active_users ?? data?.last_30_days_active_users ?? null;

  const hasData = totalActive != null || android != null || ios != null || newUsers != null || last30Days != null;

  const formatVal = (val: any) => (val == null ? '-' : String(val));

  return (
    <AnalyticsCard title="Community Engagement Metrics">
      {!hasData ? (
        <div className="an-empty">No data available for the selected period</div>
      ) : (
        <AnalyticsKpiGrid columns={3} flush>
          <AnalyticsKpiCard
            label="Total Active Users (App Downloaded)"
            value={formatVal(totalActive)}
            detail={`Android ${formatVal(android)} · iOS ${formatVal(ios)}`}
            icon={<Users size={18} />}
          />
          <AnalyticsKpiCard label="New Users" value={formatVal(newUsers)} icon={<UserPlus size={18} />} delay={1} />
          <AnalyticsKpiCard label="Last 30 Days Active Users" value={formatVal(last30Days ?? totalActive)} icon={<Activity size={18} />} delay={2} />
        </AnalyticsKpiGrid>
      )}
    </AnalyticsCard>
  );
};

export default CommunityEngagementMetricsCard;
