"use server";

import { createAdminClient } from "@/lib/supabase/admin";
import { resolveMediaUploadPrefix } from "@/lib/image-optimize-shared";
import { optimizeImageBuffer } from "@/lib/image-optimize-server";

const BUCKET = "media";

const MAX_DIMENSION: Record<string, number> = {
  products: 1200,
  categories: 800,
};

async function optimizeFileBuffer(
  file: File,
  pathPrefix: string
): Promise<{ buffer: Buffer; contentType: string; ext: string } | { error: string }> {
  try {
    const input = Buffer.from(await file.arrayBuffer());
    const maxDim = MAX_DIMENSION[pathPrefix] ?? MAX_DIMENSION.products;
    const buffer = await optimizeImageBuffer(input, maxDim);
    return { buffer, contentType: "image/webp", ext: "webp" };
  } catch {
    return { error: "Görsel işlenemedi. Lütfen geçerli bir JPEG, PNG veya WebP yükleyin." };
  }
}

/**
 * Upload an optimized WebP to the media bucket and return its public URL.
 * Product images go to products/optimized/; originals elsewhere are untouched.
 */
export async function uploadToMediaBucket(
  file: File,
  pathPrefix: string
): Promise<{ url: string } | { error: string }> {
  if (!file.type.startsWith("image/")) {
    return { error: "Yalnızca görsel dosyaları yüklenebilir." };
  }

  const optimized = await optimizeFileBuffer(file, pathPrefix);
  if ("error" in optimized) return optimized;

  const supabase = createAdminClient();
  const storagePrefix = resolveMediaUploadPrefix(pathPrefix);
  const path = `${storagePrefix}/${crypto.randomUUID()}.${optimized.ext}`;

  const { data, error } = await supabase.storage.from(BUCKET).upload(path, optimized.buffer, {
    contentType: optimized.contentType,
    upsert: false,
    cacheControl: "31536000",
  });

  if (error) {
    return { error: error.message };
  }

  const {
    data: { publicUrl },
  } = supabase.storage.from(BUCKET).getPublicUrl(data.path);
  return { url: publicUrl };
}
