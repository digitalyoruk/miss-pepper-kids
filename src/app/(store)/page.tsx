import { db } from "@/lib/db";
import { category, product } from "@/db/schema";
import { sql, eq, isNull, and } from "drizzle-orm";
import CategoryCard from "@/components/category-card";

interface CategoryWithImages {
  id: string;
  name: string;
  slug: string;
  image: string | null;
  productCount: number;
  productImages: string[];
}

async function getCategoriesWithProductCounts(): Promise<CategoryWithImages[]> {
  // Get categories with product counts
  const categoriesWithCounts = await db
    .select({
      id: category.id,
      name: category.name,
      slug: category.slug,
      image: category.image,
      productCount: sql<number>`COUNT(${product.id})::int`.as("product_count"),
    })
    .from(category)
    .leftJoin(product, and(
      eq(product.categoryId, category.id),
      isNull(product.deletedAt)
    ))
    .where(isNull(category.deletedAt))
    .groupBy(category.id, category.name, category.slug, category.image)
    .orderBy(category.name);

  // Get product images for all categories (up to 4 per category)
  const productImagesMap = new Map<string, string[]>();
  
  if (categoriesWithCounts.length > 0) {
    const allProductImages = await Promise.all(
      categoriesWithCounts.map(async (cat) => {
        const images = await db
          .select({ image: product.image })
          .from(product)
          .where(and(
            eq(product.categoryId, cat.id),
            sql`${product.image} IS NOT NULL`,
            isNull(product.deletedAt)
          ))
          .limit(4);
        
        return {
          categoryId: cat.id,
          images: images.map(img => img.image).filter(Boolean) as string[],
        };
      })
    );

    allProductImages.forEach(({ categoryId, images }) => {
      if (images.length > 0) {
        productImagesMap.set(categoryId, images);
      }
    });
  }

  // Combine data
  return categoriesWithCounts.map((cat) => ({
    ...cat,
    productCount: Number(cat.productCount) || 0,
    productImages: productImagesMap.get(cat.id) || [],
  }));
}

export default async function StorePage() {
  const categories = await getCategoriesWithProductCounts();

  return (
    <div className="container mx-auto px-4 py-8">
      <h1 className="text-4xl font-bold mb-4">Mağaza</h1>
      <p className="text-lg text-muted-foreground mb-8">
        Mağazamıza hoş geldiniz. Kategorilerimizi inceleyin ve ihtiyacınız olanı bulun.
      </p>

      {categories.length === 0 ? (
        <p className="text-muted-foreground">Kategori bulunamadı.</p>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {categories.map((cat) => (
            <CategoryCard
              key={cat.id}
              id={cat.id}
              name={cat.name}
              slug={cat.slug}
              productCount={cat.productCount}
              categoryImage={cat.image}
              productImages={cat.productImages}
            />
          ))}
        </div>
      )}
    </div>
  );
}
