"use server";

import { db } from "@/lib/db";
import { product } from "@/db/schema";
import { and, asc, count, eq, isNull, not, sql } from "drizzle-orm";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import {
  detectFormatFromUrl,
  IMAGE_OPTIMIZE_QUEUE_LIMIT,
  isOptimizedImageUrl,
  PRODUCTS_OPTIMIZED_STORAGE_SEGMENT,
  PRODUCTS_OPTIMIZED_UPLOAD_PREFIX,
  stripImageUrlForFetch,
} from "@/lib/image-optimize-shared";
import { optimizeImageBuffer } from "@/lib/image-optimize-server";

const BUCKET = "media";
const FETCH_TIMEOUT_MS = 45_000;

export type ImageScanItem = {
  productId: string;
  productName: string;
  imageUrl: string;
  format: string;
};

export type ImageScanResult = {
  totalWithImages: number;
  alreadyOptimizedCount: number;
  remainingCount: number;
  queueLimit: number;
  needsOptimization: ImageScanItem[];
};

export type OptimizeProductImageResult =
  | {
      success: true;
      productId: string;
      productName: string;
      beforeBytes: number;
      afterBytes: number;
      savedBytes: number;
      skipped?: false;
    }
  | {
      success: true;
      productId: string;
      productName: string;
      skipped: true;
      message: string;
    }
  | {
      success: false;
      productId: string;
      productName: string;
      error: string;
    };

async function requirePanelUser() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) throw new Error("Yetkisiz");
  return user;
}

const productsWithImagesWhere = and(
  isNull(product.deletedAt),
  sql`${product.image} IS NOT NULL`,
  sql`trim(${product.image}) != ''`
);

const optimizedPathPattern = `%${PRODUCTS_OPTIMIZED_STORAGE_SEGMENT}%`;

const productsNeedingOptimizationWhere = and(
  productsWithImagesWhere,
  not(sql`${product.image} LIKE ${optimizedPathPattern}`)
);

async function downloadImage(url: string): Promise<Buffer> {
  const fetchUrl = stripImageUrlForFetch(url);
  const res = await fetch(fetchUrl, {
    signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
    cache: "no-store",
  });
  if (!res.ok) {
    throw new Error(`Görsel indirilemedi (HTTP ${res.status})`);
  }
  const buf = Buffer.from(await res.arrayBuffer());
  if (buf.length === 0) throw new Error("Görsel boş");
  return buf;
}

/**
 * List up to IMAGE_OPTIMIZE_QUEUE_LIMIT products not in products/optimized/ (instant DB scan).
 */
export async function scanProductImages(): Promise<ImageScanResult> {
  await requirePanelUser();

  const [[totalResult], [optimizedResult], [remainingResult], rows] =
    await Promise.all([
      db.select({ count: count() }).from(product).where(productsWithImagesWhere),
      db
        .select({ count: count() })
        .from(product)
        .where(
          and(
            productsWithImagesWhere,
            sql`${product.image} LIKE ${optimizedPathPattern}`
          )
        ),
      db
        .select({ count: count() })
        .from(product)
        .where(productsNeedingOptimizationWhere),
      db
        .select({
          id: product.id,
          name: product.name,
          image: product.image,
        })
        .from(product)
        .where(productsNeedingOptimizationWhere)
        .orderBy(asc(product.id))
        .limit(IMAGE_OPTIMIZE_QUEUE_LIMIT),
    ]);

  const needsOptimization: ImageScanItem[] = rows
    .map((row) => {
      const imageUrl = row.image?.trim() ?? "";
      if (!imageUrl.startsWith("http")) return null;
      return {
        productId: row.id,
        productName: row.name,
        imageUrl,
        format: detectFormatFromUrl(imageUrl),
      };
    })
    .filter((item): item is ImageScanItem => item != null);

  return {
    totalWithImages: Number(totalResult?.count ?? 0),
    alreadyOptimizedCount: Number(optimizedResult?.count ?? 0),
    remainingCount: Number(remainingResult?.count ?? 0),
    queueLimit: IMAGE_OPTIMIZE_QUEUE_LIMIT,
    needsOptimization,
  };
}

export async function optimizeProductImage(
  productId: string
): Promise<OptimizeProductImageResult> {
  await requirePanelUser();

  const [row] = await db
    .select({
      id: product.id,
      name: product.name,
      image: product.image,
    })
    .from(product)
    .where(and(eq(product.id, productId), isNull(product.deletedAt)))
    .limit(1);

  if (!row?.image?.trim()) {
    return {
      success: false,
      productId,
      productName: row?.name ?? "—",
      error: "Ürün görseli bulunamadı.",
    };
  }

  const imageUrl = row.image.trim();

  if (isOptimizedImageUrl(imageUrl)) {
    return {
      success: true,
      productId,
      productName: row.name,
      skipped: true,
      message: "Görsel zaten optimize klasöründe.",
    };
  }

  if (!imageUrl.startsWith("http")) {
    return {
      success: false,
      productId,
      productName: row.name,
      error: "Geçersiz görsel adresi.",
    };
  }

  try {
    const originalBuffer = await downloadImage(imageUrl);
    const beforeBytes = originalBuffer.length;
    const optimizedBuffer = await optimizeImageBuffer(originalBuffer);
    const afterBytes = optimizedBuffer.length;

    const supabase = createAdminClient();
    const newPath = `${PRODUCTS_OPTIMIZED_UPLOAD_PREFIX}/${crypto.randomUUID()}.webp`;
    const { data: uploadData, error: uploadError } = await supabase.storage
      .from(BUCKET)
      .upload(newPath, optimizedBuffer, {
        contentType: "image/webp",
        upsert: false,
        cacheControl: "31536000",
      });

    if (uploadError || !uploadData) {
      return {
        success: false,
        productId,
        productName: row.name,
        error: uploadError?.message ?? "Yükleme başarısız.",
      };
    }

    const {
      data: { publicUrl: newUrl },
    } = supabase.storage.from(BUCKET).getPublicUrl(uploadData.path);

    await db
      .update(product)
      .set({ image: newUrl, updatedAt: new Date() })
      .where(eq(product.id, productId));

    // Original file in products/ is kept as backup — not deleted.

    return {
      success: true,
      productId,
      productName: row.name,
      beforeBytes,
      afterBytes,
      savedBytes: Math.max(0, beforeBytes - afterBytes),
    };
  } catch (e) {
    return {
      success: false,
      productId,
      productName: row.name,
      error: e instanceof Error ? e.message : "Optimizasyon başarısız.",
    };
  }
}
