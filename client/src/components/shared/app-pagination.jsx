"use client";

import {
  Pagination,
  PaginationContent,
  PaginationEllipsis,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from "@/components/ui/pagination";

function pageWindow(current, total) {
  if (total <= 7) {
    return Array.from({ length: total }, (_, i) => i + 1);
  }
  const pages = new Set([1, total, current, current - 1, current + 1].filter(
    (p) => p >= 1 && p <= total
  ));
  return Array.from(pages).sort((a, b) => a - b);
}

export function AppPagination({ page, totalPages, onPageChange, hrefBuilder }) {
  if (!totalPages || totalPages <= 1) return null;

  const pages = pageWindow(page, totalPages);

  const go = (p) => {
    if (p < 1 || p > totalPages || p === page) return;
    onPageChange?.(p);
  };

  return (
    <Pagination className="mt-6">
      <PaginationContent>
        <PaginationItem>
          <PaginationPrevious
            href={hrefBuilder ? hrefBuilder(Math.max(1, page - 1)) : "#"}
            onClick={(e) => {
              if (!hrefBuilder) e.preventDefault();
              go(page - 1);
            }}
            aria-disabled={page <= 1}
            className={page <= 1 ? "pointer-events-none opacity-50" : undefined}
          />
        </PaginationItem>
        {pages.map((p, idx) => {
          const prev = pages[idx - 1];
          const showEllipsis = prev && p - prev > 1;
          return (
            <span key={p} className="contents">
              {showEllipsis ? (
                <PaginationItem>
                  <PaginationEllipsis />
                </PaginationItem>
              ) : null}
              <PaginationItem>
                <PaginationLink
                  href={hrefBuilder ? hrefBuilder(p) : "#"}
                  isActive={p === page}
                  onClick={(e) => {
                    if (!hrefBuilder) e.preventDefault();
                    go(p);
                  }}
                >
                  {p}
                </PaginationLink>
              </PaginationItem>
            </span>
          );
        })}
        <PaginationItem>
          <PaginationNext
            href={hrefBuilder ? hrefBuilder(Math.min(totalPages, page + 1)) : "#"}
            onClick={(e) => {
              if (!hrefBuilder) e.preventDefault();
              go(page + 1);
            }}
            aria-disabled={page >= totalPages}
            className={page >= totalPages ? "pointer-events-none opacity-50" : undefined}
          />
        </PaginationItem>
      </PaginationContent>
    </Pagination>
  );
}
