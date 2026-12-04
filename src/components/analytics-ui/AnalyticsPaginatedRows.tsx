import React, { useEffect, useState } from "react";
import "./analytics-ui.css";

export const ANALYTICS_PAGE_SIZE = 10;

export interface AnalyticsPaginatedRowsProps<T> {
  data: T[];
  pageSize?: number;
  /** Renders the rows of the current page. */
  children: (rows: T[]) => React.ReactNode;
}

/**
 * Client-side pagination for analytics tables: 10 rows per page with a footer that reads
 * a centred "Previous  Page 1 of 17  Next" footer. Tables that fit on one page get no footer.
 */
export function AnalyticsPaginatedRows<T>({
  data,
  pageSize = ANALYTICS_PAGE_SIZE,
  children,
}: AnalyticsPaginatedRowsProps<T>) {
  const total = Array.isArray(data) ? data.length : 0;
  const last = Math.max(1, Math.ceil(total / pageSize));
  const [page, setPage] = useState(1);

  // New data set (different size) or a page that no longer exists: go back to a valid page.
  useEffect(() => {
    setPage((p) => Math.min(p, last));
  }, [last]);
  useEffect(() => {
    setPage(1);
  }, [total]);

  if (total <= pageSize) return <>{children(data)}</>;

  const start = (page - 1) * pageSize;
  const rows = data.slice(start, start + pageSize);

  return (
    <div>
      {children(rows)}
      <div className="an-pager" role="navigation" aria-label="Pagination">
        <button
          type="button"
          className="an-pager-btn"
          disabled={page === 1}
          onClick={() => setPage(page - 1)}
        >
          Previous
        </button>
        <span className="an-pager-info">
          Page {page} of {last}
        </span>
        <button
          type="button"
          className="an-pager-btn"
          disabled={page === last}
          onClick={() => setPage(page + 1)}
        >
          Next
        </button>
      </div>
    </div>
  );
}
