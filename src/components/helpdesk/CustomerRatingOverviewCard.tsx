import React, { useMemo } from 'react';
import { AnalyticsCard, AnalyticsTable } from '@/components/analytics-ui';

interface Props { 
	data: any;
	onDownload?: () => void;
}

// Mirror PDF: headers = site names; rows for Excellent, Good, Average, Bad, Poor, Total %
export const CustomerRatingOverviewCard: React.FC<Props> = ({ data, onDownload }) => {
	// Expect data shape similar to AllContent: data.site_performance.data[] with site fields
	const table = useMemo(() => {
		const sitePerf = data?.data?.site_performance ?? data?.site_performance ?? null;
		const rows: Array<{ label: string; values: string[] }> = [];
		const headers: string[] = Array.isArray(sitePerf?.data) ? sitePerf.data.map((s: any) => s.site_name || s.site || '-') : [];
		const labels: Record<string, string> = {
			excellent: 'Excellent',
			good: 'Good',
			average: 'Average',
			bad: 'Bad',
			poor: 'Poor',
			total_percentage: 'Total %',
		};

		if (Array.isArray(sitePerf?.data)) {
			Object.entries(labels).forEach(([key, label]) => {
				rows.push({
					label,
					values: sitePerf.data.map((site: any) => String(site?.[key] ?? '0%')),
				});
			});
		}
		return { headers, rows };
	}, [data]);

	const columns = [
		{ key: 'label', label: 'Site Name' },
		...table.headers.map((h, i) => ({ key: `s${i}`, label: h })),
	];
	const tableRows = table.rows.map((r, idx) => {
		const row: Record<string, any> = { id: idx, label: r.label, isTotal: r.label === 'Total %' };
		r.values.forEach((v, j) => { row[`s${j}`] = v; });
		return row;
	});

	return (
		<AnalyticsCard
			title="Site Performance: Customer Rating Overview"
			subtitle={table.headers.length ? `Rating split across ${table.headers.length} sites` : undefined}
			onDownload={onDownload}
		>
			<AnalyticsTable
				storageKey="helpdesk-customer-rating-overview"
				data={tableRows}
				columns={columns}
				emptyMessage="No data available for the selected period"
				renderCell={(row, key) => {
					const v = row[key];
					return row.isTotal || key === 'label' ? <span className="font-semibold">{v}</span> : v;
				}}
			/>
		</AnalyticsCard>
	);
};

export default CustomerRatingOverviewCard;
