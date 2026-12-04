import React from 'react';
import { AlertCircle, CheckCircle, Clock, ListTodo, AlertTriangle, FileText, RotateCcw, CircleDot } from 'lucide-react';
import { AnalyticsCard, AnalyticsKpiCard, AnalyticsKpiGrid } from '@/components/analytics-ui';
import './ticket-analytics.css';

interface DetailedSummary {
  total_issues: number;
  statuses: Record<string, number>;
  critical_issues_p1: number;
}

interface TicketStatusOverviewCardProps {
  openTickets?: number;
  closedTickets?: number;
  detailedSummary?: DetailedSummary | null;
  className?: string;
}

const ICON_CLS = 'w-[18px] h-[18px]';

const STATUS_ICONS: Record<string, React.ReactNode> = {
  total_issues: <ListTodo className={ICON_CLS} />,
  total_open: <AlertCircle className={ICON_CLS} />,
  Pending: <Clock className={ICON_CLS} />,
  Closed: <CheckCircle className={ICON_CLS} />,
  Open: <AlertCircle className={ICON_CLS} />,
  'On Hold': <CircleDot className={ICON_CLS} />,
  'Reopen 1': <RotateCcw className={ICON_CLS} />,
  Received: <FileText className={ICON_CLS} />,
  Reopen: <RotateCcw className={ICON_CLS} />,
  Completed: <CheckCircle className={ICON_CLS} />,
  critical_issues_p1: <AlertTriangle className={ICON_CLS} />,
};

const pct = (v: number, total: number) => (total > 0 ? `${Math.round((v / total) * 100)}% of total` : undefined);

export const TicketStatusOverviewCard: React.FC<TicketStatusOverviewCardProps> = ({
  openTickets,
  closedTickets,
  detailedSummary,
  className = '',
}) => {
  if (!detailedSummary) {
    if (openTickets !== undefined && closedTickets !== undefined) {
      const total = openTickets + closedTickets;
      return (
        <AnalyticsCard
          title="Ticket Status"
          subtitle={`${openTickets.toLocaleString()} of ${total.toLocaleString()} tickets are open`}
          className={className}
        >
          <div className="tk-kpi-wrap">
            <AnalyticsKpiGrid columns={2}>
              <AnalyticsKpiCard label="Open" value={openTickets.toLocaleString()} detail={pct(openTickets, total)} icon={STATUS_ICONS.Open} />
              <AnalyticsKpiCard label="Closed" value={closedTickets.toLocaleString()} detail={pct(closedTickets, total)} icon={STATUS_ICONS.Closed} delay={1} />
            </AnalyticsKpiGrid>
          </div>
        </AnalyticsCard>
      );
    }
    return null;
  }

  const { total_issues, statuses, critical_issues_p1 } = detailedSummary;
  const cards = [
    { key: 'total_issues', label: 'Total Issues', value: total_issues, detail: undefined as string | undefined },
    ...(openTickets != null ? [{ key: 'total_open', label: 'Total Open', value: openTickets, detail: pct(openTickets, total_issues) }] : []),
    ...Object.entries(statuses ?? {}).filter(([, v]) => v > 0).map(([k, v]) => ({ key: k, label: k, value: v, detail: pct(v, total_issues) })),
    ...(critical_issues_p1 > 0 ? [{ key: 'critical_issues_p1', label: 'Critical P1', value: critical_issues_p1, detail: pct(critical_issues_p1, total_issues) }] : []),
  ];

  const subtitle =
    openTickets != null
      ? `${openTickets.toLocaleString()} of ${total_issues.toLocaleString()} tickets are open`
      : `${total_issues.toLocaleString()} tickets in the selected period`;

  return (
    <AnalyticsCard title="Ticket Status Overview" subtitle={subtitle} className={className}>
      <div className="tk-kpi-wrap">
        <AnalyticsKpiGrid columns={5}>
          {cards.map((c, i) => (
            <AnalyticsKpiCard
              key={c.key}
              label={c.label}
              value={c.value.toLocaleString()}
              detail={c.detail}
              icon={STATUS_ICONS[c.key] ?? <CircleDot className={ICON_CLS} />}
              delay={i}
            />
          ))}
        </AnalyticsKpiGrid>
      </div>
    </AnalyticsCard>
  );
};
