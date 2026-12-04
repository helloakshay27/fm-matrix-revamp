import React, { useMemo } from 'react';
import { AnalyticsCard } from '@/components/analytics-ui';

export interface SatisfactionItem {
  // Emoji character to render (e.g., "😫", "😕", "😐", "🙂", "😍")
  emoji: string;
  // Display label (optional, for accessibility or tooltip)
  label?: string;
  // Count of responses for this emoji bucket
  count: number;
}

interface SatisfactionBreakdownCardProps {
  title?: string;
  // Exactly 5 items expected in the order of worst -> best
  items: SatisfactionItem[];
  className?: string;
}

const SatisfactionBreakdownCard: React.FC<SatisfactionBreakdownCardProps> = ({
  title = 'Satisfaction Breakdown',
  items,
  className = '',
}) => {
  const { total, percents, avgScore } = useMemo(() => {
    const totalCount = items?.reduce((sum, it) => sum + (it?.count || 0), 0) || 0;
    const percents = (items || []).map((it) => {
      if (!totalCount) return 0;
      return (it.count / totalCount) * 100;
    });
    // map scores 1..5 to the 5 emojis respectively
    const avg = totalCount
      ? (items || []).reduce((acc, it, idx) => acc + it.count * (idx + 1), 0) / totalCount
      : 0;
    return { total: totalCount, percents, avgScore: avg };
  }, [items]);

  return (
    <AnalyticsCard
      title={title}
      subtitle={total ? `${total} responses, average score ${avgScore.toFixed(2)} of 5` : undefined}
      className={className}
    >
      <div className="grid grid-cols-7 gap-4 items-center">
        <div className="col-span-1 text-[10.5px] font-bold uppercase tracking-[0.09em]" style={{ color: 'rgba(26,26,24,.48)' }}>
          Option
        </div>
        {(items || []).slice(0, 5).map((it, idx) => (
          <div key={idx} className="col-span-1 flex flex-col items-center justify-center gap-1">
            <div className="text-2xl" title={it.label || ''}>{it.emoji}</div>
            <div className="text-[12.5px] tabular-nums" style={{ color: '#1A1A18' }}>
              {percents[idx].toFixed(2)}% ({it.count})
            </div>
          </div>
        ))}
        <div className="col-span-1 text-center">
          <div className="text-[10.5px] font-bold uppercase tracking-[0.09em]" style={{ color: 'rgba(26,26,24,.48)' }}>Total</div>
          <div className="text-[12.5px] font-semibold">{total}</div>
        </div>
        <div className="col-span-1 text-center">
          <div className="text-[10.5px] font-bold uppercase tracking-[0.09em]" style={{ color: 'rgba(26,26,24,.48)' }}>Avg. Score</div>
          <div className="text-[12.5px] font-semibold">{avgScore.toFixed(2)}</div>
        </div>
      </div>
    </AnalyticsCard>
  );
};

export default SatisfactionBreakdownCard;
