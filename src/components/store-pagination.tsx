/**
 * Pagination for category/store pages. Uses the core Pagination with basePath.
 * For panel and other pages, use @/components/pagination directly.
 */
import Pagination from "@/components/pagination";

export { type SortValue } from "@/lib/sort";

interface CategoryPaginationProps {
  currentPage: number;
  totalPages: number;
  basePath: string;
}

export default function CategoryPagination({
  currentPage,
  totalPages,
  basePath,
}: CategoryPaginationProps) {
  return (
    <Pagination
      currentPage={currentPage}
      totalPages={totalPages}
      basePath={basePath}
    />
  );
}
