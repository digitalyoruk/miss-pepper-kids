/** Supabase Storage public object URL → render/transform URL helpers. */

const SUPABASE_OBJECT_PUBLIC_RE =
  /^(.+\/storage\/v1)\/object\/public\/(.+)$/;

export type MediaImagePreset =
  | "thumb"
  | "card"
  | "category"
  | "lightbox"
  | "pdf";

const PRESETS: Record<
  MediaImagePreset,
  {
    width: number;
    height?: number;
    quality: number;
    resize: "contain" | "cover";
    format?: "origin";
  }
> = {
  /** Cart, order rows, panel table thumbnails (~64px display). */
  thumb: { width: 128, quality: 70, resize: "contain" },
  /** Product grid cards (~200–400px display). */
  card: { width: 400, quality: 75, resize: "contain" },
  /** Homepage category circles (~80px display) — square crop required. */
  category: { width: 160, height: 160, quality: 75, resize: "cover" },
  /** Lightbox / zoom view. */
  lightbox: { width: 1200, quality: 82, resize: "contain" },
  /** PDF catalog & order PDF embeds (keep source format for pdf-lib). */
  pdf: { width: 320, quality: 75, resize: "contain", format: "origin" },
};

export function isSupabaseMediaUrl(url: string): boolean {
  const t = url.trim();
  return (
    t.includes(".supabase.co/storage/v1/object/public/") ||
    t.includes(".supabase.co/storage/v1/render/image/public/")
  );
}

function toRenderBaseUrl(url: string): string | null {
  const trimmed = url.trim().split("?")[0]!;
  const objectMatch = trimmed.match(SUPABASE_OBJECT_PUBLIC_RE);
  if (objectMatch) {
    return `${objectMatch[1]}/render/image/public/${objectMatch[2]}`;
  }
  if (trimmed.includes("/storage/v1/render/image/public/")) {
    return trimmed;
  }
  return null;
}

/**
 * Return a Supabase transform URL sized for the given preset.
 * Non-Supabase and local paths are returned unchanged.
 */
export function getMediaImageUrl(
  url: string | null | undefined,
  preset: MediaImagePreset
): string {
  if (url == null || typeof url !== "string") return "";
  const trimmed = url.trim();
  if (!trimmed) return "";
  if (!trimmed.startsWith("http")) return trimmed;

  const renderBase = toRenderBaseUrl(trimmed);
  if (!renderBase) return trimmed;

  const { width, height, quality, resize, format } = PRESETS[preset];
  const out = new URL(renderBase);
  out.searchParams.set("width", String(width));
  if (height != null) out.searchParams.set("height", String(height));
  out.searchParams.set("quality", String(quality));
  out.searchParams.set("resize", resize);
  if (format) out.searchParams.set("format", format);
  return out.toString();
}

export function isValidImageUrl(url: string | null | undefined): boolean {
  if (url == null || typeof url !== "string") return false;
  const t = url.trim();
  return t.length > 0 && (t.startsWith("http") || t.startsWith("/"));
}

export const PLACEHOLDER_IMAGE = "/placeholder.svg";

export function resolveImageUrl(
  url: string | null | undefined,
  preset: MediaImagePreset
): string {
  if (!isValidImageUrl(url)) return PLACEHOLDER_IMAGE;
  const trimmed = url!.trim();
  if (trimmed.startsWith("/")) return trimmed;
  if (isSupabaseMediaUrl(trimmed)) return getMediaImageUrl(trimmed, preset);
  return trimmed;
}
