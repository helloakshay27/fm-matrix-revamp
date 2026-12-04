import React from "react";
import "./analytics-ui.css";
import { AnalyticsPaginatedRows } from "./AnalyticsPaginatedRows";
import { EnhancedTable, type ColumnConfig } from "@/components/enhanced-table/EnhancedTable";
import type { ColumnGroup } from "@/components/enhanced-table/EnhancedTable";

export type AnalyticsTableColumn = Pick<ColumnConfig, "key" | "label"> & { sortable?: boolean };

export interface AnalyticsTableProps<T extends Record<string, any>> {
  data: T[];
  columns: AnalyticsTableColumn[];
  /** Unique per table: EnhancedTable persists column state under this key. */
  storageKey: string;
  renderCell?: (item: T, columnKey: string) => React.ReactNode;
  emptyMessage?: string;
  /** Spanning group header row above the column headers (e.g. "No. of Days"). */
  columnGroups?: ColumnGroup[];
  pagination?: boolean;
  pageSize?: number;
  className?: string;
  loading?: boolean;
}

/**
 * The project's EnhancedTable, set up for use inside an analytics card:
 * no search, export, column menu or pagination unless asked for.
 */
export function AnalyticsTable<T extends Record<string, any>>({
  data,
  columns,
  storageKey,
  renderCell,
  emptyMessage = "No data available",
  columnGroups,
  pagination = true,
  pageSize = 10,
  className,
  loading,
}: AnalyticsTableProps<T>) {
  const cols: ColumnConfig[] = columns.map((c) => ({
    key: c.key,
    label: c.label,
    sortable: c.sortable ?? false,
    draggable: false,
    hideable: false,
    defaultVisible: true,
  }));
  // Nothing to show: a plain empty state instead of an empty table.
  if (!loading && (!Array.isArray(data) || data.length === 0)) {
    return <div className="an-empty">{emptyMessage}</div>;
  }

  // EnhancedTable renders nothing in a cell unless told how, so default to the field's value.
  const cell =
    renderCell ??
    ((item: T, key: string) => {
      const v = (item as Record<string, unknown>)[key];
      return v === null || v === undefined || v === "" ? "--" : (v as React.ReactNode);
    });

  if (!pagination) {
    return (
      <EnhancedTable
        data={data}
        columns={cols}
        renderCell={cell}
        storageKey={storageKey}
        emptyMessage={emptyMessage}
        columnGroups={columnGroups}
        pagination={false}
        loading={loading}
        className={className}
        enableSearch={false}
        hideTableSearch
        hideTableExport
        hideColumnsButton
      />
    );
  }

  return (
    <AnalyticsPaginatedRows data={data} pageSize={pageSize}>
      {(rows) => (
    <EnhancedTable
      data={rows}
      columns={cols}
      renderCell={cell}
      storageKey={storageKey}
      emptyMessage={emptyMessage}
      columnGroups={columnGroups}
      pagination={false}
      loading={loading}
      className={className}
      enableSearch={false}
      hideTableSearch
      hideTableExport
      hideColumnsButton
    />
      )}
    </AnalyticsPaginatedRows>
  );
}
