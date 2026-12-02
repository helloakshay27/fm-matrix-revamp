import React from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";

interface ListPaginationProps {
  currentPage: number;
  totalPages: number;
  totalItems: number;
  /** Zero-based index of the first row on the page. */
  startIndex: number;
  /** Exclusive end index, as produced by `slice`. */
  endIndex: number;
  /** Plural noun for the count line, e.g. "lock functions". */
  itemLabel: string;
  onPageChange: (page: number) => void;
}

/**
 * The pager shared by the access-control lists.
 *
 * It was duplicated line for line across the lock function and lock
 * sub function screens, and missing entirely from the lock module screen, so
 * the three levels of one hierarchy paged differently or not at all.
 */
export const ListPagination = ({
  currentPage,
  totalPages,
  totalItems,
  startIndex,
  endIndex,
  itemLabel,
  onPageChange,
}: ListPaginationProps) => {
  if (totalItems === 0) return null;

  const windowed = Array.from({ length: totalPages }, (_, index) => index + 1)
    .filter((page) => page >= currentPage - 2 && page <= currentPage + 2);

  return (
    <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
      <div className="text-sm text-muted-foreground">
        Showing {totalItems === 0 ? 0 : startIndex + 1} to{" "}
        {Math.min(endIndex, totalItems)} of {totalItems} {itemLabel}
      </div>

      <div className="flex items-center space-x-2">
        <Button
          variant="outline"
          size="sm"
          onClick={() => onPageChange(currentPage - 1)}
          disabled={currentPage <= 1}
        >
          <ChevronLeft className="h-4 w-4" />
          Previous
        </Button>

        <div className="flex items-center space-x-1">
          {currentPage > 3 && (
            <>
              <Button
                variant="outline"
                size="sm"
                onClick={() => onPageChange(1)}
                className="h-8 w-8 p-0"
              >
                1
              </Button>
              {currentPage > 4 && <span className="px-2">...</span>}
            </>
          )}

          {windowed.map((page) => (
            <Button
              key={page}
              variant={currentPage === page ? "default" : "outline"}
              size="sm"
              onClick={() => onPageChange(page)}
              className="h-8 w-8 p-0"
            >
              {page}
            </Button>
          ))}

          {currentPage < totalPages - 2 && (
            <>
              {currentPage < totalPages - 3 && <span className="px-2">...</span>}
              <Button
                variant="outline"
                size="sm"
                onClick={() => onPageChange(totalPages)}
                className="h-8 w-8 p-0"
              >
                {totalPages}
              </Button>
            </>
          )}
        </div>

        <Button
          variant="outline"
          size="sm"
          onClick={() => onPageChange(currentPage + 1)}
          disabled={currentPage >= totalPages}
        >
          Next
          <ChevronRight className="h-4 w-4" />
        </Button>
      </div>
    </div>
  );
};

export default ListPagination;
