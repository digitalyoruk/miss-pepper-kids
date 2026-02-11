import Link from "next/link";
import { parseAsInteger, createSearchParamsCache } from "nuqs/server";

export const paginationParams = createSearchParamsCache({
  page: parseAsInteger.withDefault(1),
});

interface PaginationProps {
  currentPage: number;
  totalPages: number;
  basePath: string;
}

export default function Pagination({
  currentPage,
  totalPages,
  basePath,
}: PaginationProps) {
  if (totalPages <= 1) return null;

  const getPageUrl = (page: number) => {
    if (page === 1) return basePath;
    return `${basePath}?page=${page}`;
  };

  return (
    <div className="flex items-center justify-center gap-2 mt-8">
      {currentPage > 1 && (
        <Link
          href={getPageUrl(currentPage - 1)}
          className="px-4 py-2 border rounded-md hover:bg-gray-50 transition-colors"
        >
          Önceki
        </Link>
      )}

      <div className="flex items-center gap-1">
        {Array.from({ length: totalPages }, (_, i) => i + 1)
          .filter((page) => {
            // Show first page, last page, current page, and pages around current
            return (
              page === 1 ||
              page === totalPages ||
              (page >= currentPage - 1 && page <= currentPage + 1)
            );
          })
          .map((page, idx, arr) => {
            // Add ellipsis if there's a gap
            const prevPage = arr[idx - 1];
            const showEllipsis = prevPage && page - prevPage > 1;

            return (
              <div key={page} className="flex items-center gap-1">
                {showEllipsis && (
                  <span className="px-2 text-muted-foreground">...</span>
                )}
                {page === currentPage ? (
                  <span className="px-4 py-2 border rounded-md bg-primary text-primary-foreground">
                    {page}
                  </span>
                ) : (
                  <Link
                    href={getPageUrl(page)}
                    className="px-4 py-2 border rounded-md hover:bg-gray-50 transition-colors"
                  >
                    {page}
                  </Link>
                )}
              </div>
            );
          })}
      </div>

      {currentPage < totalPages && (
        <Link
          href={getPageUrl(currentPage + 1)}
          className="px-4 py-2 border rounded-md hover:bg-gray-50 transition-colors"
        >
          Sonraki
        </Link>
      )}
    </div>
  );
}
