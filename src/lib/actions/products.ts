"use server";

import { db } from "@/lib/db";
import { product, category } from "@/db/schema";
import { and, inArray, isNull, count, eq, sql } from "drizzle-orm";
import { getProductOrderBy, parseSort } from "@/lib/sort";
import { uploadToMediaBucket } from "@/lib/actions/storage";
import { toTurkishSearchPattern } from "@/lib/turkish-search";
import { effectiveIoq } from "@/lib/ioq";

export async function getProductsByIds(ids: string[]) {
  if (ids.length === 0) return [];
  const rows = await db
    .select()
    .from(product)
    .where(and(inArray(product.id, ids), isNull(product.deletedAt)));
  return rows;
}

const PDF_CATALOG_MAX_PRODUCTS = 1000;

/** Products for PDF catalog: filter by category + search, optional sort, up to limit */
export async function getProductsForPdfCatalog(opts: {
  categoryId?: string;
  q?: string;
  sort?: string;
}): Promise<ProductListItem[]> {
  const searchQuery = (opts.q ?? "").trim();
  const categoryId = (opts.categoryId ?? "").trim() || undefined;
  const sort = parseSort(opts.sort);

  const conditions = [isNull(product.deletedAt)];
  if (searchQuery) {
    const pattern = toTurkishSearchPattern(searchQuery);
    conditions.push(sql`${turkishNormalizeSql} ILIKE ${pattern}`);
  }
  if (categoryId) {
    conditions.push(eq(product.categoryId, categoryId));
  }
  const whereClause = and(...conditions);

  const rows = await db
    .select({
      id: product.id,
      name: product.name,
      price: product.price,
      ioq: product.ioq,
      image: product.image,
      categoryId: product.categoryId,
      categoryName: category.name,
    })
    .from(product)
    .leftJoin(category, and(eq(product.categoryId, category.id), isNull(category.deletedAt)))
    .where(whereClause)
    .orderBy(...getProductOrderBy(sort))
    .limit(PDF_CATALOG_MAX_PRODUCTS);

  return rows.map((p) => ({
    id: p.id,
    name: p.name,
    price: String(p.price),
    ioq: effectiveIoq(p.ioq),
    image: p.image,
    categoryId: p.categoryId,
    categoryName: p.categoryName ?? null,
  }));
}

const PAGE_SIZE_DEFAULT = 10;

export type ProductListItem = {
  id: string;
  name: string;
  price: string;
  ioq: number;
  image: string | null;
  categoryId: string | null;
  categoryName: string | null;
};

/** Turkish-normalized product name for ILIKE search (same as store arama). */
const turkishNormalizeSql = sql`lower(replace(replace(replace(replace(replace(replace(replace(replace(replace(replace(replace(replace(replace(${product.name}, 'Ğ','g'), 'ğ','g'), 'Ü','u'), 'ü','u'), 'Ş','s'), 'ş','s'), 'Ö','o'), 'ö','o'), 'Ç','c'), 'ç','c'), 'İ','i'), 'I','i'), 'ı','i'))`;

export async function getProductsForPanel(opts: {
  page?: number;
  pageSize?: number;
  q?: string;
  categoryId?: string;
  sort?: string;
}): Promise<{
  products: ProductListItem[];
  totalCount: number;
  page: number;
  pageSize: number;
}> {
  const page = Math.max(1, opts.page ?? 1);
  const pageSize = Math.min(100, Math.max(1, opts.pageSize ?? PAGE_SIZE_DEFAULT));
  const offset = (page - 1) * pageSize;
  const searchQuery = (opts.q ?? "").trim();
  const categoryId = (opts.categoryId ?? "").trim() || undefined;
  const sort = parseSort(opts.sort);

  const conditions = [isNull(product.deletedAt)];
  if (searchQuery) {
    const pattern = toTurkishSearchPattern(searchQuery);
    conditions.push(sql`${turkishNormalizeSql} ILIKE ${pattern}`);
  }
  if (categoryId) {
    conditions.push(eq(product.categoryId, categoryId));
  }
  const whereClause = and(...conditions);

  const productsWithCategory = await db
    .select({
      id: product.id,
      name: product.name,
      price: product.price,
      ioq: product.ioq,
      image: product.image,
      categoryId: product.categoryId,
      categoryName: category.name,
    })
    .from(product)
    .leftJoin(category, and(eq(product.categoryId, category.id), isNull(category.deletedAt)))
    .where(whereClause)
    .orderBy(...getProductOrderBy(sort))
    .limit(pageSize)
    .offset(offset);

  const [countResult] = await db
    .select({ count: count() })
    .from(product)
    .where(whereClause);

  const totalCount = Number(countResult?.count ?? 0);
  const products: ProductListItem[] = productsWithCategory.map((p) => ({
    id: p.id,
    name: p.name,
    price: String(p.price),
    ioq: effectiveIoq(p.ioq),
    image: p.image,
    categoryId: p.categoryId,
    categoryName: p.categoryName ?? null,
  }));

  return {
    products,
    totalCount,
    page,
    pageSize,
  };
}

export type CreateProductResult =
  | { success: true; id: string }
  | { success: false; error: string };

export async function createProduct(
  formData: FormData
): Promise<CreateProductResult> {
  const name = (formData.get("name") as string)?.trim();
  const priceRaw = (formData.get("price") as string)?.trim();
  const ioqRaw = (formData.get("ioq") as string)?.trim();
  const categoryId = (formData.get("categoryId") as string)?.trim() || null;
  const imageFile = formData.get("image") as File | null;

  if (!name) return { success: false, error: "Ürün adı gerekli." };
  const price = priceRaw ? String(parseFloat(priceRaw.replace(",", ".")) || 0) : "0";
  const ioq = ioqRaw === "" ? 1 : effectiveIoq(parseInt(ioqRaw, 10));

  let imageUrl: string | null = null;
  if (imageFile && imageFile.size > 0) {
    const result = await uploadToMediaBucket(imageFile, "products");
    if ("error" in result) return { success: false, error: result.error };
    imageUrl = result.url;
  }

  const [inserted] = await db
    .insert(product)
    .values({
      name,
      price,
      ioq,
      image: imageUrl,
      categoryId: categoryId || null,
    })
    .returning({ id: product.id });

  if (!inserted) return { success: false, error: "Ürün oluşturulamadı." };
  return { success: true, id: inserted.id };
}

export type UpdateProductResult =
  | { success: true }
  | { success: false; error: string };

export async function updateProduct(
  id: string,
  formData: FormData
): Promise<UpdateProductResult> {
  const name = (formData.get("name") as string)?.trim();
  const priceRaw = (formData.get("price") as string)?.trim();
  const ioqRaw = (formData.get("ioq") as string)?.trim();
  const categoryId = (formData.get("categoryId") as string)?.trim() || null;
  const imageFile = formData.get("image") as File | null;

  if (!name) return { success: false, error: "Ürün adı gerekli." };
  const price = priceRaw ? String(parseFloat(priceRaw.replace(",", ".")) || 0) : "0";
  const ioq = ioqRaw === "" ? 1 : effectiveIoq(parseInt(ioqRaw, 10));

  const existing = await db
    .select({ id: product.id })
    .from(product)
    .where(and(eq(product.id, id), isNull(product.deletedAt)))
    .limit(1);

  if (existing.length === 0) {
    return { success: false, error: "Ürün bulunamadı." };
  }

  let imageUrl: string | null | undefined = undefined;
  if (imageFile && imageFile.size > 0) {
    const result = await uploadToMediaBucket(imageFile, "products");
    if ("error" in result) return { success: false, error: result.error };
    imageUrl = result.url;
  }

  const updatePayload: {
    name: string;
    price: string;
    ioq: number;
    categoryId: string | null;
    image?: string | null;
  } = { name, price, ioq, categoryId: categoryId || null };
  if (imageUrl !== undefined) updatePayload.image = imageUrl;

  await db
    .update(product)
    .set({ ...updatePayload, updatedAt: new Date() })
    .where(eq(product.id, id));

  return { success: true };
}

export type DeleteProductResult =
  | { success: true }
  | { success: false; error: string };

export async function deleteProduct(id: string): Promise<DeleteProductResult> {
  const existing = await db
    .select({ id: product.id })
    .from(product)
    .where(and(eq(product.id, id), isNull(product.deletedAt)))
    .limit(1);

  if (existing.length === 0) {
    return { success: false, error: "Ürün bulunamadı." };
  }

  await db
    .update(product)
    .set({ deletedAt: new Date() })
    .where(eq(product.id, id));

  return { success: true };
}

export type CloneProductResult =
  | { success: true; id: string }
  | { success: false; error: string };

/** Clone a product into another category (same name, price, image). */
export async function cloneProduct(
  productId: string,
  targetCategoryId: string
): Promise<CloneProductResult> {
  const [source] = await db
    .select({
      name: product.name,
      price: product.price,
      ioq: product.ioq,
      image: product.image,
    })
    .from(product)
    .where(and(eq(product.id, productId), isNull(product.deletedAt)))
    .limit(1);

  if (!source) return { success: false, error: "Ürün bulunamadı." };

  const [inserted] = await db
    .insert(product)
    .values({
      name: source.name,
      price: source.price,
      ioq: effectiveIoq(source.ioq),
      image: source.image,
      categoryId: targetCategoryId || null,
    })
    .returning({ id: product.id });

  if (!inserted) return { success: false, error: "Ürün kopyalanamadı." };
  return { success: true, id: inserted.id };
}

export type BulkUpdatePricesResult =
  | { success: true; updatedCount: number }
  | { success: false; error: string };

/** Tüm ürünlerin fiyatını yüzde olarak toplu artırır veya azaltır. Tek SQL ile. */
export async function bulkUpdatePricesByPercent(
  percent: number,
  direction: "increase" | "decrease"
): Promise<BulkUpdatePricesResult> {
  const p = Math.abs(Number(percent));
  if (p <= 0 || p > 100) {
    return { success: false, error: "Yüzde 0–100 arasında olmalı." };
  }
  const multiplier = direction === "increase" ? 1 + p / 100 : 1 - p / 100;
  if (multiplier <= 0) {
    return { success: false, error: "Azaltma sonrası fiyat negatif olamaz." };
  }

  // Tek sorguda: fiyat = fiyat * çarpan, 2 ondalık, negatif olmasın
  await db
    .update(product)
    .set({
      price: sql`GREATEST(0, ROUND((price::numeric * ${multiplier})::numeric, 2))`,
      updatedAt: new Date(),
    })
    .where(isNull(product.deletedAt));

  const [countRow] = await db
    .select({ count: count() })
    .from(product)
    .where(isNull(product.deletedAt));
  const updatedCount = Number(countRow?.count ?? 0);

  return { success: true, updatedCount };
}
