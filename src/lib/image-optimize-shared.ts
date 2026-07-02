/** Client-safe image optimization helpers (no Node/sharp). */

export const IMAGE_OPTIMIZE_MAX_DIMENSION = 1200;
export const IMAGE_OPTIMIZE_WEBP_QUALITY = 82;
/** Max products listed per scan / optimize run. */
export const IMAGE_OPTIMIZE_QUEUE_LIMIT = 500;
/**
 * Optimized product images live under this storage path segment.
 * URLs without it point at originals (not yet processed).
 */
export const PRODUCTS_OPTIMIZED_STORAGE_SEGMENT = "/products/optimized/";
/** Upload prefix for new product images (panel + optimizer). */
export const PRODUCTS_OPTIMIZED_UPLOAD_PREFIX = "products/optimized";

const SUPABASE_STORAGE_PATH_RE =
  /\/storage\/v1\/object\/public\/([^/]+)\/(.+)$/;

export function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes < 0) return "—";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function stripImageUrlForFetch(url: string): string {
  return url.trim().split("?")[0]!.split("#")[0]!;
}

export function isOptimizedImageUrl(url: string | null | undefined): boolean {
  if (url == null || typeof url !== "string") return false;
  return stripImageUrlForFetch(url).includes(PRODUCTS_OPTIMIZED_STORAGE_SEGMENT);
}

export function parseSupabaseStoragePath(
  publicUrl: string
): { bucket: string; path: string } | null {
  const trimmed = stripImageUrlForFetch(publicUrl);
  const match = trimmed.match(SUPABASE_STORAGE_PATH_RE);
  if (!match) return null;
  return { bucket: match[1]!, path: match[2]! };
}

export function detectFormatFromUrl(url: string): string {
  const path = stripImageUrlForFetch(url).toLowerCase();
  if (path.endsWith(".webp")) return "webp";
  if (path.endsWith(".jpg") || path.endsWith(".jpeg")) return "jpeg";
  if (path.endsWith(".png")) return "png";
  if (path.endsWith(".gif")) return "gif";
  return "unknown";
}

/** Map panel upload prefix to storage path (products → optimized subfolder). */
export function resolveMediaUploadPrefix(pathPrefix: string): string {
  if (pathPrefix === "products") return PRODUCTS_OPTIMIZED_UPLOAD_PREFIX;
  return pathPrefix;
}
