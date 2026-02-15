import { Suspense } from "react";
import { db } from "@/lib/db";
import { product } from "@/db/schema";
import { and, isNull, sql, desc } from "drizzle-orm";
import ProductCard from "@/components/product-card";
import Pagination from "@/components/store-pagination";
import { parsePage } from "@/lib/sort";
import { toTurkishSearchPattern } from "@/lib/turkish-search";

const ITEMS_PER_PAGE = 30;

/** Normalize product.name for Turkish search (same rules as toTurkishSearchPattern). */
const turkishNormalizeSql = sql`lower(replace(replace(replace(replace(replace(replace(replace(replace(replace(replace(replace(replace(replace(${product.name}, 'Ğ','g'), 'ğ','g'), 'Ü','u'), 'ü','u'), 'Ş','s'), 'ş','s'), 'Ö','o'), 'ö','o'), 'Ç','c'), 'ç','c'), 'İ','i'), 'I','i'), 'ı','i'))`;

async function getProductsByNameSearch(
  query: string,
  page: number,
  limit: number
) {
  const offset = (page - 1) * limit;
  const pattern = toTurkishSearchPattern(query);

  return db
    .select()
    .from(product)
    .where(
      and(
        sql`${turkishNormalizeSql} ILIKE ${pattern}`,
        isNull(product.deletedAt)
      )
    )
    .orderBy(desc(product.createdAt))
    .limit(limit)
    .offset(offset);
}

async function getTotalProductCountByNameSearch(query: string) {
  const pattern = toTurkishSearchPattern(query);
  const result = await db
    .select({ count: sql<number>`COUNT(*)::int` })
    .from(product)
    .where(
      and(
        sql`${turkishNormalizeSql} ILIKE ${pattern}`,
        isNull(product.deletedAt)
      )
    );

  return result[0]?.count || 0;
}

interface SearchPageProps {
  searchParams: Promise<{ q?: string; page?: string }>;
}

async function SearchPageContent({ searchParams }: SearchPageProps) {
  const resolved = await searchParams;
  const currentPage = parsePage(resolved.page);
  const searchQuery = (resolved.q ?? "").trim();

  if (!searchQuery) {
    return (
      <div className="container mx-auto px-4 py-8">
        <div className="mb-8">
          <h1 className="text-4xl font-bold mb-2">Arama</h1>
          <p className="text-muted-foreground">
            Arama yapmak için üstteki arama çubuğunu kullanın.
          </p>
        </div>
      </div>
    );
  }

  const [products, totalCount] = await Promise.all([
    getProductsByNameSearch(searchQuery, currentPage, ITEMS_PER_PAGE),
    getTotalProductCountByNameSearch(searchQuery),
  ]);

  const totalPages = Math.ceil(totalCount / ITEMS_PER_PAGE);
  const basePath = `/arama?q=${encodeURIComponent(searchQuery)}`;

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="mb-8">
        <h1 className="text-4xl font-bold mb-2 leading-tight">Arama: &ldquo;{searchQuery}&rdquo;</h1>
        <p className="text-muted-foreground">
          {totalCount} {totalCount === 1 ? "ürün" : "ürün"} bulundu
        </p>
      </div>

      {products.length === 0 ? (
        <p className="text-muted-foreground">Bu arama ile eşleşen ürün bulunamadı.</p>
      ) : (
        <>
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-3 xl:grid-cols-5 gap-3 md:gap-6">
            {products.map((prod) => (
              <ProductCard key={prod.id} product={prod} />
            ))}
          </div>
          <Pagination
            currentPage={currentPage}
            totalPages={totalPages}
            basePath={basePath}
          />
        </>
      )}
    </div>
  );
}

function SearchFallback() {
  return (
    <div className="container mx-auto px-4 py-8">
      <div className="mb-8 h-24 animate-pulse rounded bg-muted" />
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-3 xl:grid-cols-5 gap-3 md:gap-6">
        {Array.from({ length: 10 }).map((_, i) => (
          <div key={i} className="h-64 animate-pulse rounded-lg bg-muted" />
        ))}
      </div>
    </div>
  );
}

export default function SearchPage(props: SearchPageProps) {
  return (
    <Suspense fallback={<SearchFallback />}>
      <SearchPageContent {...props} />
    </Suspense>
  );
}
