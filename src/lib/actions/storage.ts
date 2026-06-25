"use server";

import sharp from "sharp";
import { createAdminClient } from "@/lib/supabase/admin";

const BUCKET = "media";

const MAX_DIMENSION: Record<string, number> = {
  products: 1200,
  categories: 800,
};

const JPEG_QUALITY = 82;

async function optimizeImageBuffer(
  file: File,
  pathPrefix: string
): Promise<{ buffer: Buffer; contentType: string; ext: string } | { error: string }> {
  try {
    const input = Buffer.from(await file.arrayBuffer());
    const maxDim = MAX_DIMENSION[pathPrefix] ?? MAX_DIMENSION.products;

    const buffer = await sharp(input)
      .rotate()
      .flatten({ background: { r: 255, g: 255, b: 255 } })
      .resize(maxDim, maxDim, {
        fit: "inside",
        withoutEnlargement: true,
      })
      .jpeg({ quality: JPEG_QUALITY, mozjpeg: true })
      .toBuffer();

    return { buffer, contentType: "image/jpeg", ext: "jpg" };
  } catch {
    return { error: "Görsel işlenemedi. Lütfen geçerli bir JPEG, PNG veya WebP yükleyin." };
  }
}

/**
 * Upload an optimized JPEG to the media bucket and return its public URL.
 * Images are resized (max 1200px products / 800px categories) before upload.
 */
export async function uploadToMediaBucket(
  file: File,
  pathPrefix: string
): Promise<{ url: string } | { error: string }> {
  if (!file.type.startsWith("image/")) {
    return { error: "Yalnızca görsel dosyaları yüklenebilir." };
  }

  const optimized = await optimizeImageBuffer(file, pathPrefix);
  if ("error" in optimized) return optimized;

  const supabase = createAdminClient();
  const path = `${pathPrefix}/${crypto.randomUUID()}.${optimized.ext}`;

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
