import "server-only";

import sharp from "sharp";
import {
  IMAGE_OPTIMIZE_MAX_DIMENSION,
  IMAGE_OPTIMIZE_WEBP_QUALITY,
} from "@/lib/image-optimize-shared";

export async function optimizeImageBuffer(
  input: Buffer,
  maxDimension = IMAGE_OPTIMIZE_MAX_DIMENSION
): Promise<Buffer> {
  return sharp(input)
    .rotate()
    .flatten({ background: { r: 255, g: 255, b: 255 } })
    .resize(maxDimension, maxDimension, {
      fit: "inside",
      withoutEnlargement: true,
    })
    .webp({ quality: IMAGE_OPTIMIZE_WEBP_QUALITY, effort: 4 })
    .toBuffer();
}

export async function readImageMeta(input: Buffer): Promise<{
  width: number | null;
  height: number | null;
  format: string | null;
}> {
  try {
    const meta = await sharp(input).metadata();
    return {
      width: meta.width ?? null,
      height: meta.height ?? null,
      format: meta.format ?? null,
    };
  } catch {
    return { width: null, height: null, format: null };
  }
}
