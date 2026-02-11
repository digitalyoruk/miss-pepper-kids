import { db } from "@/lib/db";
import { category, product } from "@/db/schema";
import { eq, isNull, and, sql } from "drizzle-orm";
import { notFound } from "next/navigation";
import ProductCard from "@/components/product-card";
import Pagination, { paginationParams } from "@/components/pagination";

const ITEMS_PER_PAGE = 12;

async function getCategoryBySlug(slug: string) {
  const result = await db
    .select()
    .from(category)
    .where(and(eq(category.slug, slug), isNull(category.deletedAt)))
    .limit(1);

  return result[0] || null;
}

async function getProductsByCategoryId(
  categoryId: string,
  page: number,
  limit: number
) {
  const offset = (page - 1) * limit;

  const products = await db
    .select()
    .from(product)
    .where(and(eq(product.categoryId, categoryId), isNull(product.deletedAt)))
    .orderBy(product.name)
    .limit(limit)
    .offset(offset);

  return products;
}

async function getTotalProductCount(categoryId: string) {
  const result = await db
    .select({ count: sql<number>`COUNT(*)::int` })
    .from(product)
    .where(and(eq(product.categoryId, categoryId), isNull(product.deletedAt)));

  return result[0]?.count || 0;
}

interface CategoryPageProps {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ page?: string }>;
}

export default async function CategoryPage({
  params,
  searchParams,
}: CategoryPageProps) {
  const { slug } = await params;
  const categoryData = await getCategoryBySlug(slug);

  if (!categoryData) {
    notFound();
  }

  // Parse search params using nuqs
  const { page } = await paginationParams.parse(searchParams);
  const currentPage = page;

  const [products, totalCount] = await Promise.all([
    getProductsByCategoryId(categoryData.id, currentPage, ITEMS_PER_PAGE),
    getTotalProductCount(categoryData.id),
  ]);

  const totalPages = Math.ceil(totalCount / ITEMS_PER_PAGE);

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="mb-8">
        <h1 className="text-4xl font-bold mb-2">{categoryData.name}</h1>
        <p className="text-muted-foreground">
          {totalCount} {totalCount === 1 ? "ürün" : "ürün"} bu kategoride
        </p>
      </div>

      {products.length === 0 ? (
        <p className="text-muted-foreground">Bu kategoride ürün bulunamadı.</p>
      ) : (
        <>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {products.map((prod) => (
              <ProductCard key={prod.id} product={prod} />
            ))}
          </div>
          <Pagination
            currentPage={currentPage}
            totalPages={totalPages}
            basePath={`/${slug}`}
          />
        </>
      )}
    </div>
  );
}