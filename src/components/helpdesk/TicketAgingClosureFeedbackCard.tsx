import React, { useMemo } from 'react';
import { AnalyticsCard, AnalyticsBarList, AnalyticsTable } from '@/components/analytics-ui';

// ── Closure Progress Card ────────────────────────────────
export const ClosureProgressCard: React.FC<{ data: any }> = ({ data }) => {
  const root = data?.data ?? data ?? {};
  const snapshot = root?.snapshot ?? {};
  const total = Number(snapshot?.total_tickets?.count ?? snapshot?.total_tickets ?? root?.total_tickets ?? 0) || 1;
  const closed = Number(snapshot?.closed_tickets?.count ?? snapshot?.closed_tickets ?? root?.closed_tickets ?? 0);
  const open = Number(snapshot?.open_tickets?.count ?? snapshot?.open_tickets ?? root?.open_tickets ?? 0);
  const closedPct = Math.round((closed / total) * 100);
  const openPct = Math.round((open / total) * 100);

  return (
    <AnalyticsCard title="Closure Progress" subtitle={`${closed.toLocaleString()} of ${total.toLocaleString()} tickets closed`}>
      <AnalyticsBarList
        data={[
          { name: 'Closed %', value: closedPct },
          { name: 'Open %', value: openPct, color: '#2F6FE0' },
        ]}
        unit="%"
        fadeRest={false}
      />
    </AnalyticsCard>
  );
};

// ── Site-wise Ticket Breakdown Card ─────────────────────
export const SiteWiseTicketBreakdownCard: React.FC<{ data: any }> = ({ data }) => {
  const sites = useMemo(() => {
    const root = data?.data ?? data ?? {};
    const arr = root?.sites ?? root?.site_wise ?? root?.centers ?? root?.center_wise ?? [];
    return Array.isArray(arr) ? arr : [];
  }, [data]);

  const rows = sites.map((site: any, i: number) => {
    const filled = site.filled ?? site.total_tickets ?? 0;
    const missed = site.missed ?? 0;
    const total = site.total ?? (filled + missed);
    const closedN = site.closed ?? site.closed_tickets ?? 0;
    const openN = site.open ?? site.open_tickets ?? 0;
    const closureRate = total > 0 ? Math.round((closedN / total) * 100) : (site.closure_rate ?? 0);
    return {
      id: i,
      name: site.site_name ?? site.center_name ?? site.name ?? '-',
      filled, missed, total, closed: closedN, open: openN, closureRate,
    };
  });

  return (
    <AnalyticsCard title="Site-wise Ticket Breakdown" subtitle={rows.length ? `${rows.length} sites` : undefined}>
      <AnalyticsTable
        storageKey="helpdesk-site-wise-ticket-breakdown"
        data={rows}
        columns={[
          { key: 'name', label: 'Site Name' },
          { key: 'filled', label: 'Filled' },
          { key: 'missed', label: 'Missed' },
          { key: 'total', label: 'Total' },
          { key: 'closed', label: 'Closed' },
          { key: 'open', label: 'Open' },
          { key: 'closureRate', label: 'Closure Rate' },
        ]}
        renderCell={(row, key) => {
          if (key === 'name') return <span className="font-semibold">{row.name}</span>;
          if (key === 'closureRate') return `${row.closureRate}%`;
          return (row as any)[key];
        }}
      />
    </AnalyticsCard>
  );
};

interface Props { 
  agingClosureData: any; 
  feedbackData: any;
  onDownload?: () => void;
}

// Normalize various possible ageing bucket keys to canonical labels used in PDF: "0-10", "11-20", "21-30", "31-40", "40+"
const getAgingBuckets = (aging: any) => ({
  '0-10': aging?.['0-10_days'] ?? aging?.['0_10'] ?? aging?.['0-10'] ?? aging?.['0_to_10'] ?? aging?.['0_to_10_days'] ?? '-',
  '11-20': aging?.['11-20_days'] ?? aging?.['11_20'] ?? aging?.['11-20'] ?? aging?.['11_to_20'] ?? aging?.['11_to_20_days'] ?? '-',
  '21-30': aging?.['21-30_days'] ?? aging?.['21_30'] ?? aging?.['21-30'] ?? aging?.['21_to_30'] ?? aging?.['21_to_30_days'] ?? '-',
  '31-40': aging?.['31-40_days'] ?? aging?.['31_40'] ?? aging?.['31-40'] ?? aging?.['31_to_40'] ?? aging?.['31_to_40_days'] ?? '-',
  '40+': aging?.['40+_days'] ?? aging?.['40_plus'] ?? aging?.['40+'] ?? aging?.['40_and_above'] ?? '-',
});

export const TicketAgingClosureFeedbackCard: React.FC<Props> = ({ agingClosureData, feedbackData, onDownload }) => {
  // Prefer new API shape: { data: { centers: [...] } }
  const centers = useMemo(() => {
    const root = agingClosureData?.data ?? agingClosureData ?? {};
    const arr = root?.centers ?? root?.center_wise ?? root?.rows ?? [];
    return Array.isArray(arr) ? arr : [];
  }, [agingClosureData]);

  // Feedback data isn't required (closure/response is included in agingClosureData), but keep for optional enrichment
  const feedbackBySite = useMemo(() => {
    const fb = feedbackData?.data ?? feedbackData ?? {};
    const arr = Array.isArray(fb?.site_performance?.data) ? fb.site_performance.data : [];
    const map = new Map<string, any>();
    arr.forEach((s: any) => map.set(s.site_name || s.site, s));
    return map;
  }, [feedbackData]);

  const centerNames = useMemo(() => {
    return centers.map((c: any) => c.center_name || c.site_name || c.site || '-');
  }, [centers]);

  // Build row definitions to transpose like the PDF: rows = metrics, columns = centers
  const rows = useMemo(() => {
    const getRow = (label: string, extractor: (c: any) => any, opts?: { percent?: boolean; toFixed?: number; bold?: boolean; shaded?: boolean }) => ({
      label,
      values: centers.map((c: any) => {
        const v = extractor(c);
        if (v === null || v === undefined || v === '') return '-';
        if (opts?.percent) {
          if (typeof v === 'number') return `${v.toFixed(opts.toFixed ?? 2)}%`;
          const n = parseFloat(String(v).replace(/[^0-9.\-]/g, ''));
          return Number.isFinite(n) ? `${n.toFixed(opts.toFixed ?? 2)}%` : String(v);
        }
        return v;
      }),
      bold: Boolean(opts?.bold),
      shaded: Boolean(opts?.shaded),
    });

    const bucketRow = (label: string, key: '0-10'|'11-20'|'21-30'|'31-40'|'40+') =>
      getRow(label, (c: any) => {
        const aging = c.aging_buckets || c.ticket_ageing || c.aging || {};
        return getAgingBuckets(aging)[key] ?? '-';
      });

    const totalClosure = getRow('Total Closure %', (c: any) => c.total_closure_efficiency ?? c.closure_efficiency ?? '-', { shaded: true });
    const responseCount = getRow('No. of response', (c: any) => c.feedback_metrics?.response_count ?? '-');
    const responsePct = getRow('% of Response', (c: any) => c.feedback_metrics?.response_percentage ?? '-', { percent: true, toFixed: 2 });

    return [
      bucketRow('40+ days', '40+'),
      bucketRow('31-40 days', '31-40'),
      bucketRow('21-30 days', '21-30'),
      bucketRow('11-20 days', '11-20'),
      bucketRow('0-10 days', '0-10'),
      totalClosure,
      responseCount,
      responsePct,
    ];
  }, [centers]);

  const columns = [
    { key: 'label', label: 'Site Name' },
    ...centerNames.map((name: string, i: number) => ({ key: `c${i}`, label: name })),
  ];
  const tableRows = centers.length
    ? rows.map((row, rIdx) => {
        const r: Record<string, any> = { id: rIdx, label: row.label, shaded: row.shaded };
        row.values.forEach((v: any, idx: number) => { r[`c${idx}`] = v ?? '-'; });
        return r;
      })
    : [];

  return (
    <AnalyticsCard
      title="Ticket Ageing, Closure Efficiency & Feedback Overview by Center"
      subtitle={centers.length ? `${centers.length} centers` : undefined}
      onDownload={onDownload}
    >
      <AnalyticsTable
        storageKey="helpdesk-ticket-ageing-closure-feedback"
        data={tableRows}
        columns={columns}
        emptyMessage="No data available for the selected period"
        renderCell={(row, key) => {
          const v = row[key];
          return key === 'label' || row.shaded ? <span className="font-semibold">{v}</span> : v;
        }}
      />
      <p style={{ fontSize: 12, color: 'rgba(26,26,24,.48)', marginTop: 12 }}>
        Note: This chart illustrates the number of tickets closed below or above the average aging time, along with the number of customer responses received. It also reflects the percentage of responded tickets relative to the total tickets raised.
      </p>
    </AnalyticsCard>
  );
};

export default TicketAgingClosureFeedbackCard;
