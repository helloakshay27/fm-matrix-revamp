import React, { useMemo } from 'react';
import { AnalyticsCard, AnalyticsBarList } from '@/components/analytics-ui';

interface Props { data: any }

export const CustomerExperienceFeedbackCard: React.FC<Props> = ({ data }) => {
  const { rating, total, breakdown, noRatings } = useMemo(() => {
    const summary = data?.data?.overall_summary ?? data?.overall_summary;
    const avgRating = data?.data?.average_customer_rating?.rating
      ?? data?.average_customer_rating?.rating
      ?? data?.data?.snapshot?.average_customer_rating?.rating
      ?? 0;
    const totalCount = summary
      ? Object.values(summary).reduce((acc: number, v: any) => acc + (v?.count ?? 0), 0)
      : 0;

    const order = ['excellent', 'good', 'average', 'bad', 'poor'] as const;
    const bd = order.map((k) => ({
      label: k.charAt(0).toUpperCase() + k.slice(1),
      count: summary?.[k]?.count ?? 0,
      percent: parseFloat(String(summary?.[k]?.percentage ?? '0')),
    }));

    return {
      rating: Number(avgRating) || 0,
      total: totalCount,
      breakdown: bd,
      noRatings: totalCount === 0,
    };
  }, [data]);

  const stars = 5;
  const filledStars = Math.round(rating);

  return (
    <AnalyticsCard
      title="Customer Rating"
      subtitle={noRatings ? undefined : `Total average customer rating from ${total.toLocaleString()} responses`}
    >
      {noRatings ? (
        <div className="an-empty">No data available for the selected period</div>
      ) : (
        <div className="flex flex-col gap-3">
          <div className="flex items-end gap-1">
            <span style={{ fontSize: 24, fontWeight: 600, lineHeight: 1, color: '#1A1A18' }}>{rating.toFixed(1)}</span>
            <span style={{ fontSize: 12, color: 'rgba(26,26,24,.48)' }}>/5</span>
          </div>
          <div className="flex items-center gap-1">
            {Array.from({ length: stars }).map((_, i) => (
              <svg key={i} className="w-5 h-5" viewBox="0 0 24 24" fill={i < filledStars ? '#5A4BE0' : 'rgba(26,26,24,.12)'}>
                <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" />
              </svg>
            ))}
          </div>
          <AnalyticsBarList data={breakdown.map((b) => ({ name: b.label, value: b.count }))} unit="ratings" fadeRest={false} />
        </div>
      )}
    </AnalyticsCard>
  );
};

export default CustomerExperienceFeedbackCard;
