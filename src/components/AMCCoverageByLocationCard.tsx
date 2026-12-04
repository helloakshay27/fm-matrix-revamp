import React, { useState } from "react";
import { AnalyticsCard, AnalyticsKpiCard, AnalyticsKpiGrid, AnalyticsPaginatedRows } from "@/components/analytics-ui";
import {
  MapPin,
  ChevronRight,
  ChevronDown,
  Building2,
  Home,
  Map,
} from "lucide-react";
import { EnhancedTable, type ColumnConfig } from "@/components/enhanced-table/EnhancedTable";
import { TableRow, TableCell } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { AMCLocationCoverageNode } from "@/services/amcAnalyticsAPI";

interface AMCCoverageByLocationCardProps {
  data: AMCLocationCoverageNode[] | null;
  onDownload: () => Promise<void>;
  colorPalette?: {
    primary: string;
    secondary: string;
    tertiary: string;
    primaryLight: string;
    secondaryLight: string;
    tertiaryLight: string;
  };
  headerClassName?: string;
}

const COVERAGE_COLUMNS: ColumnConfig[] = [
  { key: "name", label: "Location", sortable: false, draggable: false, hideable: false, defaultVisible: true },
  { key: "total", label: "Assets", sortable: false, draggable: false, hideable: false, defaultVisible: true },
  { key: "covered", label: "Under AMC", sortable: false, draggable: false, hideable: false, defaultVisible: true },
  { key: "percent", label: "Coverage", sortable: false, draggable: false, hideable: false, defaultVisible: true },
];

interface ExpandedNodes {
  [key: string]: boolean;
}

export function AMCCoverageByLocationCard({
  data,
  onDownload,
  colorPalette,
  headerClassName,
}: AMCCoverageByLocationCardProps) {
  const [expandedNodes, setExpandedNodes] = useState<ExpandedNodes>({});

  const palette = colorPalette || {
    primary: "#C4B99D",
    secondary: "#DAD6CA",
    tertiary: "#D5DBDB",
    primaryLight: "#DDD4C4",
    secondaryLight: "#E8E5DD",
    tertiaryLight: "#E5E9E9",
  };

  const toggleNode = (nodeId: string) => {
    setExpandedNodes((prev) => ({
      ...prev,
      [nodeId]: !prev[nodeId],
    }));
  };

  const getLocationIcon = (level?: string) => {
    const cls = "w-4 h-4 flex-shrink-0";
    const style = { color: "rgba(26,26,24,.48)" };
    switch (String(level || "").toLowerCase()) {
      case "site":
        return <Building2 className={cls} style={style} />;
      case "building":
        return <Home className={cls} style={style} />;
      case "floor":
        return <Map className={cls} style={style} />;
      default:
        return <MapPin className={cls} style={style} />;
    }
  };

  const getCoverageStyle = (coveragePercentage?: number): React.CSSProperties => {
    const p = Number(coveragePercentage ?? 0);
    if (p >= 80) return { color: "#12A150", background: "rgba(18,161,80,.1)" };
    if (p >= 40) return { color: "#B77A00", background: "rgba(242,163,18,.14)" };
    return { color: "#E5484D", background: "rgba(229,72,77,.1)" };
  };

  type CoverageRow = {
    id: string;
    name: string;
    level: string;
    total: number;
    covered: number;
    percent: number;
    depth: number;
    children?: CoverageRow[];
  };

  const toRow = (node: any, depth: number, parentId: string): CoverageRow => {
    const id = `${parentId}/${String(node?.name ?? "node")}-${depth}`;
    const total = Number(node?.total ?? 0);
    const covered = Number(node?.covered ?? 0);
    const percent = Number.isFinite(Number(node?.percent))
      ? Number(node?.percent)
      : total > 0
        ? (covered / total) * 100
        : 0;
    const kids = Array.isArray(node?.children) ? node.children : [];
    return {
      id,
      name: node?.name ?? "—",
      level: node?.level ?? "location",
      total,
      covered,
      percent,
      depth,
      children: kids.map((c: any, i: number) => toRow(c, depth + 1, `${id}#${i}`)),
    };
  };

  const rows: CoverageRow[] = (Array.isArray(data) ? data : data ? [data as any] : []).map(
    (n: any, i: number) => toRow(n, 0, `root${i}`)
  );

  const renderCell = (row: CoverageRow, key: string): React.ReactNode => {
    switch (key) {
      case "name":
        return (
          <div className="flex items-center gap-2.5 min-w-0" style={{ paddingLeft: row.depth * 20 }}>
            {getLocationIcon(row.level)}
            <div className="min-w-0">
              <div className="text-[12.5px] font-medium truncate" style={{ color: "#1A1A18" }}>
                {row.name}
              </div>
              <div className="text-[11px] capitalize" style={{ color: "rgba(26,26,24,.48)" }}>
                {row.level}
              </div>
            </div>
          </div>
        );
      case "total":
        return <span className="font-semibold tabular-nums">{row.total}</span>;
      case "covered":
        return <span className="font-semibold tabular-nums">{row.covered}</span>;
      case "percent":
        return (
          <span
            className="inline-flex items-center justify-center min-w-[52px] px-2 py-0.5 rounded-full text-[11px] font-semibold tabular-nums"
            style={getCoverageStyle(row.percent)}
          >
            {row.percent.toFixed(1)}%
          </span>
        );
      default:
        return null;
    }
  };

  const renderChildRows = (children: CoverageRow[]): React.ReactNode =>
    children.map((child) => {
      const hasChildren = !!child.children?.length;
      const isExpanded = !!expandedNodes[child.id];
      return (
        <React.Fragment key={child.id}>
          <TableRow>
            <TableCell className="p-4 text-center w-12 min-w-12">
              {hasChildren && (
                <Button
                  size="sm"
                  variant="ghost"
                  className="h-6 w-6 p-0"
                  onClick={() => toggleNode(child.id)}
                >
                  {isExpanded ? <ChevronDown className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
                </Button>
              )}
            </TableCell>
            {COVERAGE_COLUMNS.map((c) => (
              <TableCell key={c.key}>{renderCell(child, c.key)}</TableCell>
            ))}
          </TableRow>
          {hasChildren && isExpanded && renderChildRows(child.children!)}
        </React.Fragment>
      );
    });

  // Calculate summary statistics safely
  const totalLocations = Array.isArray(data) ? data.length : 0;
  const totalAssets = (Array.isArray(data) ? data : []).reduce(
    (sum, location: any) => sum + Number(location?.total ?? 0),
    0
  );
  const totalAssetsUnderAMC = (Array.isArray(data) ? data : []).reduce(
    (sum, location: any) => sum + Number(location?.covered ?? 0),
    0
  );
  const overallCoverage =
    totalAssets > 0 ? (totalAssetsUnderAMC / totalAssets) * 100 : 0;

  return (
    <AnalyticsCard
      title="Coverage by Location"
      subtitle={
        totalAssets > 0
          ? `${totalAssetsUnderAMC.toLocaleString()} of ${totalAssets.toLocaleString()} assets are under AMC (${overallCoverage.toFixed(1)}%)`
          : undefined
      }
      onDownload={() => {
        onDownload();
      }}
      className="h-full flex flex-col"
    >
      <AnalyticsKpiGrid columns={4}>
        <AnalyticsKpiCard label="Locations" value={totalLocations.toLocaleString()} icon={<Building2 className="w-[18px] h-[18px]" />} delay={0} />
        <AnalyticsKpiCard label="Total Assets" value={totalAssets.toLocaleString()} icon={<Home className="w-[18px] h-[18px]" />} delay={1} />
        <AnalyticsKpiCard label="Under AMC" value={totalAssetsUnderAMC.toLocaleString()} icon={<MapPin className="w-[18px] h-[18px]" />} delay={2} />
        <AnalyticsKpiCard label="Coverage" value={`${overallCoverage.toFixed(1)}%`} icon={<Map className="w-[18px] h-[18px]" />} delay={3} />
      </AnalyticsKpiGrid>

      <div className="flex items-center gap-4 mb-3 text-[11px]" style={{ color: "rgba(26,26,24,.48)" }}>
        <span className="font-semibold uppercase tracking-wide">Coverage</span>
        {[
          ["#12A150", "80%+"],
          ["#F2A312", "60-79%"],
          ["#F2A312", "40-59%"],
          ["#E5484D", "<40%"],
        ].map(([c, l]) => (
          <span key={l} className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-[3px]" style={{ background: c, opacity: l === "40-59%" ? 0.55 : 1 }} />
            {l}
          </span>
        ))}
      </div>

      <AnalyticsPaginatedRows data={rows}>
        {(pageRows) => (
          <EnhancedTable
            data={pageRows}
            columns={COVERAGE_COLUMNS}
            renderCell={renderCell}
            storageKey="amc-coverage-by-location"
            emptyMessage="No location coverage data available"
            collapsible
            renderChildrenRows={(children) => renderChildRows(children as CoverageRow[])}
            enableSearch={false}
            pagination={false}
            hideTableSearch
            hideTableExport
            hideColumnsButton
          />
        )}
      </AnalyticsPaginatedRows>
    </AnalyticsCard>
  );
}
