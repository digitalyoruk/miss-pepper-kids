"use server";

import { db } from "@/lib/db";
import { category } from "@/db/schema";
import { and, eq, isNull, asc, count } from "drizzle-orm";
import { slugify, ensureUniqueSlug } from "@/lib/slug";
import { uploadToMediaBucket } from "@/lib/actions/storage";

const PAGE_SIZE_DEFAULT = 10;

export type CategoryListItem = {
  id: string;
  name: string;
  slug: string;
  image: string | null;
};

export async function getCategoriesForPanel(opts: {
  page?: number;
  pageSize?: number;
}): Promise<{
  categories: CategoryListItem[];
  totalCount: number;
  page: number;
  pageSize: number;
}> {
  const page = Math.max(1, opts.page ?? 1);
  const pageSize = Math.min(100, Math.max(1, opts.pageSize ?? PAGE_SIZE_DEFAULT));
  const offset = (page - 1) * pageSize;

  const [categories, countResult] = await Promise.all([
    db
      .select({
        id: category.id,
        name: category.name,
        slug: category.slug,
        image: category.image,
      })
      .from(category)
      .where(isNull(category.deletedAt))
      .orderBy(asc(category.name))
      .limit(pageSize)
      .offset(offset),
    db
      .select({ count: count() })
      .from(category)
      .where(isNull(category.deletedAt)),
  ]);

  const totalCount = Number(countResult[0]?.count ?? 0);
  return {
    categories: categories as CategoryListItem[],
    totalCount,
    page,
    pageSize,
  };
}

/** For selects (e.g. product form): all non-deleted categories */
export async function getCategoriesForSelect(): Promise<CategoryListItem[]> {
  const rows = await db
    .select({
      id: category.id,
      name: category.name,
      slug: category.slug,
      image: category.image,
    })
    .from(category)
    .where(isNull(category.deletedAt))
    .orderBy(asc(category.name));
  return rows as CategoryListItem[];
}

export type CreateCategoryResult =
  | { success: true; id: string }
  | { success: false; error: string };

export async function createCategory(
  formData: FormData
): Promise<CreateCategoryResult> {
  const name = (formData.get("name") as string)?.trim();
  if (!name) return { success: false, error: "Kategori adı gerekli." };

  let slug = (formData.get("slug") as string)?.trim();
  const imageFile = formData.get("image") as File | null;

  let imageUrl: string | null = null;
  if (imageFile && imageFile.size > 0) {
    const result = await uploadToMediaBucket(imageFile, "categories");
    if ("error" in result) return { success: false, error: result.error };
    imageUrl = result.url;
  }

  if (!slug) slug = slugify(name) || "kategori";
  const existingSlugs = new Set(
    (
      await db
        .select({ slug: category.slug })
        .from(category)
        .where(isNull(category.deletedAt))
    ).map((r) => r.slug)
  );
  const uniqueSlug = ensureUniqueSlug(slug, existingSlugs);

  const [inserted] = await db
    .insert(category)
    .values({
      name,
      slug: uniqueSlug,
      image: imageUrl,
    })
    .returning({ id: category.id });

  if (!inserted) return { success: false, error: "Kategori oluşturulamadı." };
  return { success: true, id: inserted.id };
}

export type UpdateCategoryResult = { success: true } | { success: false; error: string };

export async function updateCategory(
  id: string,
  formData: FormData
): Promise<UpdateCategoryResult> {
  const name = (formData.get("name") as string)?.trim();
  const slug = (formData.get("slug") as string)?.trim();
  const imageFile = formData.get("image") as File | null;

  if (!name) return { success: false, error: "Kategori adı gerekli." };
  if (!slug) return { success: false, error: "Uzantı gerekli." };

  const existing = await db
    .select({ id: category.id, slug: category.slug })
    .from(category)
    .where(and(eq(category.id, id), isNull(category.deletedAt)))
    .limit(1);

  if (existing.length === 0) {
    return { success: false, error: "Kategori bulunamadı." };
  }

  const slugInUse = await db
    .select({ id: category.id })
    .from(category)
    .where(and(eq(category.slug, slug), isNull(category.deletedAt)))
    .limit(1);
  if (slugInUse.length > 0 && slugInUse[0].id !== id) {
    return { success: false, error: "Bu slug başka bir kategori tarafından kullanılıyor." };
  }

  let imageUrl: string | null | undefined = undefined;
  if (imageFile && imageFile.size > 0) {
    const result = await uploadToMediaBucket(imageFile, "categories");
    if ("error" in result) return { success: false, error: result.error };
    imageUrl = result.url;
  }

  const updatePayload: { name: string; slug: string; image?: string | null } = {
    name,
    slug,
  };
  if (imageUrl !== undefined) updatePayload.image = imageUrl;

  await db
    .update(category)
    .set({ ...updatePayload, updatedAt: new Date() })
    .where(eq(category.id, id));

  return { success: true };
}
