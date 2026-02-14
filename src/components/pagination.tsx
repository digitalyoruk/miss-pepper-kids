import * as React from "react";
import { cn } from "@/lib/utils";
import {
  Pagination as ShadcnPagination,
  PaginationContent,
  PaginationEllipsis,
  PaginationFirst,
  PaginationItem,
  PaginationLast,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from "@/components/ui/pagination";

export { type SortValue } from "@/lib/sort";

interface PaginationProps {
  currentPage: number;
  totalPages: number;
  /** Base path for simple URLs (e.g. "/panel/kategoriler"). Page 1 = basePath, page N = basePath?page=N or &page=N */
  basePath?: string;
  /** Custom URL for each page. Use when you need to preserve query params (q, sort, etc.). Overrides basePath when set. */
  getPageUrl?: (page: number) => string;
  className?: string;
}

function defaultGetPageUrl(basePath: string, page: number): string {
  if (page === 1) return basePath;
  const sep = basePath.includes("?") ? "&" : "?";
  return `${basePath}${sep}page=${page}`;
}

export default function Pagination({
  currentPage,
  totalPages,
  basePath = "",
  getPageUrl: getPageUrlProp,
  className,
}: PaginationProps) {
  if (totalPages <= 1) return null;

  const getPageUrl = getPageUrlProp ?? ((page: number) => defaultGetPageUrl(basePath, page));

  const pages = Array.from({ length: totalPages }, (_, i) => i + 1).filter(
    (page) =>
      page === 1 ||
      page === totalPages ||
      (page >= currentPage - 1 && page <= currentPage + 1)
  );

  return (
    <ShadcnPagination className={cn("mt-8", className)}>
      {/* Mobile: First | Prev | X / Y | Next | Last */}
      <PaginationContent className="flex sm:hidden gap-1">
        <PaginationItem>
          <PaginationFirst
            href={getPageUrl(1)}
            className={
              currentPage <= 1 ? "pointer-events-none opacity-50" : undefined
            }
          />
        </PaginationItem>
        <PaginationItem>
          <PaginationPrevious
            href={currentPage > 1 ? getPageUrl(currentPage - 1) : "#"}
            className={
              currentPage <= 1
                ? "pointer-events-none opacity-50"
                : undefined
            }
          />
        </PaginationItem>
        <PaginationItem className="flex items-center">
          <span
            className="text-sm text-muted-foreground tabular-nums px-2"
            aria-live="polite"
          >
            {currentPage} / {totalPages}
          </span>
        </PaginationItem>
        <PaginationItem>
          <PaginationNext
            href={
              currentPage < totalPages
                ? getPageUrl(currentPage + 1)
                : "#"
            }
            className={
              currentPage >= totalPages
                ? "pointer-events-none opacity-50"
                : undefined
            }
          />
        </PaginationItem>
        <PaginationItem>
          <PaginationLast
            href={getPageUrl(totalPages)}
            className={
              currentPage >= totalPages
                ? "pointer-events-none opacity-50"
                : undefined
            }
          />
        </PaginationItem>
      </PaginationContent>

      {/* Desktop: First | Prev | page numbers | Next | Last */}
      <PaginationContent className="hidden sm:flex">
        <PaginationItem>
          <PaginationFirst
            href={getPageUrl(1)}
            className={
              currentPage <= 1 ? "pointer-events-none opacity-50" : undefined
            }
          />
        </PaginationItem>
        <PaginationItem>
          <PaginationPrevious
            href={currentPage > 1 ? getPageUrl(currentPage - 1) : "#"}
            className={
              currentPage <= 1
                ? "pointer-events-none opacity-50"
                : undefined
            }
          />
        </PaginationItem>

        {pages.map((page, idx) => {
          const prevPage = pages[idx - 1];
          const showEllipsisBefore =
            prevPage !== undefined && page - prevPage > 1;

          return (
            <React.Fragment key={page}>
              {showEllipsisBefore && (
                <PaginationItem>
                  <PaginationEllipsis />
                </PaginationItem>
              )}
              <PaginationItem>
                <PaginationLink
                  href={getPageUrl(page)}
                  isActive={page === currentPage}
                >
                  {page}
                </PaginationLink>
              </PaginationItem>
            </React.Fragment>
          );
        })}

        <PaginationItem>
          <PaginationNext
            href={
              currentPage < totalPages
                ? getPageUrl(currentPage + 1)
                : "#"
            }
            className={
              currentPage >= totalPages
                ? "pointer-events-none opacity-50"
                : undefined
            }
          />
        </PaginationItem>
        <PaginationItem>
          <PaginationLast
            href={getPageUrl(totalPages)}
            className={
              currentPage >= totalPages
                ? "pointer-events-none opacity-50"
                : undefined
            }
          />
        </PaginationItem>
      </PaginationContent>
    </ShadcnPagination>
  );
}
