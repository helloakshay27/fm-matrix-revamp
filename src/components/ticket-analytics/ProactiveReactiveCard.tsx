import React from 'react';
import { CheckCircle, CircleDot } from 'lucide-react';
import { AnalyticsCard, AnalyticsKpiCard, AnalyticsKpiGrid } from '@/components/analytics-ui';
import './ticket-analytics.css';

interface ProactiveReactiveCardProps {
  proactiveOpenTickets: number;
  proactiveClosedTickets: number;
  reactiveOpenTickets: number;
  reactiveClosedTickets: number;
  className?: string;
}

export const ProactiveReactiveCard: React.FC<ProactiveReactiveCardProps> = ({
  proactiveOpenTickets,
  proactiveClosedTickets,
  reactiveOpenTickets,
  reactiveClosedTickets,
  className = '',
}) => {
  const proactive = proactiveOpenTickets + proactiveClosedTickets;
  const reactive = reactiveOpenTickets + reactiveClosedTickets;
  const total = proactive + reactive;
  const items = [
    { label: 'Proactive Open', value: proactiveOpenTickets, of: proactive, icon: CircleDot },
    { label: 'Proactive Closed', value: proactiveClosedTickets, of: proactive, icon: CheckCircle },
    { label: 'Reactive Open', value: reactiveOpenTickets, of: reactive, icon: CircleDot },
    { label: 'Reactive Closed', value: reactiveClosedTickets, of: reactive, icon: CheckCircle },
  ];

  return (
    <AnalyticsCard
      title="Proactive / Reactive Tickets"
      subtitle={total > 0 ? `${proactive.toLocaleString()} proactive and ${reactive.toLocaleString()} reactive tickets` : undefined}
      className={className}
    >
      <div className="tk-kpi-wrap">
        <AnalyticsKpiGrid columns={4}>
          {items.map((item, i) => {
            const Icon = item.icon;
            return (
              <AnalyticsKpiCard
                key={item.label}
                label={item.label}
                value={item.value.toLocaleString()}
                detail={item.of > 0 ? `${Math.round((item.value / item.of) * 100)}% of ${item.label.split(' ')[0].toLowerCase()}` : undefined}
                icon={<Icon className="w-[18px] h-[18px]" />}
                delay={i}
              />
            );
          })}
        </AnalyticsKpiGrid>
      </div>
    </AnalyticsCard>
  );
};
