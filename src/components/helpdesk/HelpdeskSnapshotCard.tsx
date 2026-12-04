import React from 'react';
import { Ticket, CheckCircle2, Clock, Users, Wrench } from 'lucide-react';
import { AnalyticsCard, AnalyticsKpiCard, AnalyticsKpiGrid } from '@/components/analytics-ui';

interface Props { data: any }

const getCount = (obj: any): number | undefined => {
  if (obj == null) return undefined;
  if (typeof obj === 'number') return obj;
  if (typeof obj === 'string') {
    const n = Number(obj);
    return Number.isNaN(n) ? undefined : n;
  }
  if (typeof obj === 'object') {
    if (obj.count != null) return Number(obj.count);
    if (obj.value != null) return Number(obj.value);
  }
  return undefined;
};

export const HelpdeskSnapshotCard: React.FC<Props> = ({ data }) => {
  const root = data?.data ?? data ?? {};
  const snapshot = root.snapshot ?? undefined;
  const summary = root.summary ?? root;

  const totalTickets  = getCount(snapshot?.total_tickets)   ?? getCount(summary.total_tickets)   ?? 0;
  const closedTickets = getCount(snapshot?.closed_tickets)  ?? getCount(summary.total_closed)    ?? getCount(summary.closed_tickets)   ?? 0;
  const openTickets   = getCount(snapshot?.open_tickets)    ?? getCount(summary.total_open)      ?? getCount(summary.open_tickets)     ?? 0;
  const customerTickets = getCount(snapshot?.customer_tickets);
  const fmTickets       = getCount(snapshot?.fm_tickets);

  const total = totalTickets > 0 ? totalTickets : 1;
  const closedPct = ((closedTickets / total) * 100).toFixed(1);
  const openPct   = ((openTickets   / total) * 100).toFixed(1);

  const title = root.title ?? 'Ticket Summary';

  type CardItem = {
    label: string;
    value: number | string;
    sub: string;
    icon: React.ReactNode;
  };

  const cards: CardItem[] = [
    { label: 'Total Tickets', value: totalTickets, sub: 'This week', icon: <Ticket size={18} /> },
    { label: 'Closed Tickets', value: closedTickets, sub: `${closedPct}% resolved`, icon: <CheckCircle2 size={18} /> },
    { label: 'Open Tickets', value: openTickets, sub: `${openPct}% pending`, icon: <Clock size={18} /> },
    ...(typeof customerTickets !== 'undefined'
      ? [{ label: 'Customer Tickets', value: customerTickets, sub: 'From clients', icon: <Users size={18} /> }]
      : []),
    ...(typeof fmTickets !== 'undefined'
      ? [{ label: 'FM Tickets', value: fmTickets, sub: 'Facility mgmt.', icon: <Wrench size={18} /> }]
      : []),
  ];

  return (
    <AnalyticsCard title={title} subtitle={`${totalTickets.toLocaleString()} tickets, ${closedPct}% closed`}>
      <AnalyticsKpiGrid columns={cards.length} flush>
        {cards.map((card, i) => (
          <AnalyticsKpiCard key={card.label} label={card.label} value={card.value} detail={card.sub} icon={card.icon} delay={i} />
        ))}
      </AnalyticsKpiGrid>
    </AnalyticsCard>
  );
};

export default HelpdeskSnapshotCard;
