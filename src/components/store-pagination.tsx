/**
 * Store-only pagination: Previous and Next buttons only (no page numbers, first/last).
 * Used on category and search pages. Panel and other pages use @/components/pagination.
 */
import {
  Pagination as ShadcnPagination,
  PaginationContent,
  PaginationItem,
  PaginationNext,
  PaginationPrevious,
} from "@/components/ui/pagination";

export { type SortValue } from "@/lib/sort";

interface CategoryPaginationProps {
  currentPage: number;
  totalPages: number;
  basePath: string;
}

function getPageUrl(basePath: string, page: number): string {
  if (page === 1) return basePath;
  const sep = basePath.includes("?") ? "&" : "?";
  return `${basePath}${sep}page=${page}`;
}

export default function CategoryPagination({
  currentPage,
  totalPages,
  basePath,
}: CategoryPaginationProps) {
  if (totalPages <= 1) return null;

  return (
    <ShadcnPagination className="mt-8">
      <PaginationContent className="flex items-center gap-2">
        <PaginationItem>
          <PaginationPrevious
            href={currentPage > 1 ? getPageUrl(basePath, currentPage - 1) : "#"}
            className={
              currentPage <= 1 ? "pointer-events-none opacity-50" : undefined
            }
          />
        </PaginationItem>
        <PaginationItem>
          <PaginationNext
            href={
              currentPage < totalPages
                ? getPageUrl(basePath, currentPage + 1)
                : "#"
            }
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
