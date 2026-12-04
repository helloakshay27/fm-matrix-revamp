import React, { useMemo } from "react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from "recharts";
import { AnalyticsCard, AnalyticsTable, WrappedAxisTick } from "@/components/analytics-ui";

const SERIES_COLORS = ["#5A4BE0", "#2F6FE0", "#12A150"];

interface SiteWiseDryWasteSegregationCardProps {
  data: any;
  onDownload?: () => void;
}

export const SiteWiseDryWasteSegregationCard: React.FC<SiteWiseDryWasteSegregationCardProps> = ({
  data,
  onDownload,
}) => {
  const { chartData, categories } = useMemo(() => {
    if (!data?.response) return { chartData: [], categories: [] as string[] };

    const catSet = new Set<string>();
    const entries: { site: string; values: Record<string, number> }[] = [];

    Object.entries(data.response).forEach(([site, arr]: [string, any]) => {
      const values: Record<string, number> = {};
      (arr as [number, string][]).forEach(([val, cat]) => {
        values[cat] = (values[cat] || 0) + val;
        catSet.add(cat);
      });
      entries.push({ site: site.trim(), values });
    });

    const sortedCats = Array.from(catSet).sort();
    const chartData = entries.map((entry) => {
      const row: Record<string, any> = { site: entry.site };
      sortedCats.forEach((cat) => {
        row[cat] = entry.values[cat] || 0;
      });
      return row;
    });

    return { chartData, categories: sortedCats };
  }, [data]);

  const getCategoryColor = (_cat: string, idx: number) => SERIES_COLORS[idx % SERIES_COLORS.length];

  const tableRows = chartData.map((row) => ({
    ...row,
    total: categories.reduce((sum, cat) => sum + (Number(row[cat]) || 0), 0),
  }));
  const grandTotal = tableRows.reduce((sum, r) => sum + r.total, 0);
  const hasData = !!data && chartData.length > 0 && grandTotal > 0;

  const handleDownload = () => {
    const csvContent = [
      ["Site", ...categories],
      ...chartData.map((row) =>
        [row.site, ...categories.map((c) => row[c])].join(",")
      ),
    ]
      .map((row) => row.join(","))
      .join("\n");

    const blob = new Blob([csvContent], { type: "text/csv" });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "site_wise_dry_waste_segregation.csv";
    a.click();
    window.URL.revokeObjectURL(url);
  };

  return (
    <AnalyticsCard
      title="Site Wise Waste Segregation"
      subtitle={hasData ? `${grandTotal.toLocaleString()} kg across ${chartData.length} sites` : undefined}
      info="Waste segregation is measured in KG, broken down by site and waste category."
      onDownload={onDownload}
    >
      {!hasData ? (
        <div className="an-empty">No data available for the selected period</div>
      ) : (
        <>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} margin={{ top: 5, right: 10, left: 0, bottom: 5 }} barSize={24}>
                <CartesianGrid stroke="rgba(26,26,24,.08)" vertical={false} />
                <XAxis tick={<WrappedAxisTick />} interval={0} height={60}
                  dataKey="site"
                 
                 
                 
                 
                  axisLine={false}
                  tickLine={false}
                 
                />
                <YAxis tick={{ fill: "rgba(26,26,24,.48)", fontSize: 11 }} axisLine={false} tickLine={false} />
                <Tooltip
                  cursor={{ fill: "rgba(26,26,24,.04)" }}
                  contentStyle={{ borderRadius: 12, border: "1px solid rgba(26,26,24,.09)", fontSize: 12, boxShadow: "0 4px 16px rgba(26,26,24,.08)" }}
                />
                <Legend wrapperStyle={{ fontSize: 11, paddingTop: 8 }} />
                {categories.map((cat, idx) => (
                  <Bar
                    key={cat}
                    dataKey={cat}
                    stackId="a"
                    fill={getCategoryColor(cat, idx)}
                    name={cat}
                    radius={idx === categories.length - 1 ? [6, 6, 0, 0] : [0, 0, 0, 0]}
                    minPointSize={3}
                  />
                ))}
              </BarChart>
            </ResponsiveContainer>
          </div>
          <div className="mt-4">
            <AnalyticsTable
              storageKey="dashboard-site-wise-waste-segregation"
              data={tableRows}
              columns={[
                { key: "site", label: "Site" },
                ...categories.map((cat) => ({ key: cat, label: cat })),
                { key: "total", label: "Total" },
              ]}
              renderCell={(row, key) => {
                const v = (row as any)[key];
                if (key === "site" || key === "total") return <span className="font-semibold">{v}</span>;
                return v ?? 0;
              }}
            />
          </div>
        </>
      )}
    </AnalyticsCard>
  );
};
