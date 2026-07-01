/** Supabase Storage public object URL → wsrv.nl resize URL helpers. */

const WSRV_ORIGIN = "https://wsrv.nl";

const SUPABASE_OBJECT_PUBLIC_RE =
  /^(.+\/storage\/v1)\/object\/public\/(.+)$/;

const SUPABASE_RENDER_PUBLIC_RE =
  /^(.+\/storage\/v1)\/render\/image\/public\/(.+)$/;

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

/** Normalize Supabase object or legacy render URLs to a public object URL. */
function toObjectPublicUrl(url: string): string | null {
  const trimmed = url.trim().split("?")[0]!;
  const objectMatch = trimmed.match(SUPABASE_OBJECT_PUBLIC_RE);
  if (objectMatch) {
    return `${objectMatch[1]}/object/public/${objectMatch[2]}`;
  }
  const renderMatch = trimmed.match(SUPABASE_RENDER_PUBLIC_RE);
  if (renderMatch) {
    return `${renderMatch[1]}/object/public/${renderMatch[2]}`;
  }
  return null;
}

/**
 * Return a wsrv.nl transform URL sized for the given preset.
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

  const objectUrl = toObjectPublicUrl(trimmed);
  if (!objectUrl) return trimmed;

  const { width, height, quality, resize, format } = PRESETS[preset];
  const out = new URL(`${WSRV_ORIGIN}/`);
  out.searchParams.set("url", objectUrl);
  out.searchParams.set("w", String(width));
  if (height != null) out.searchParams.set("h", String(height));
  out.searchParams.set("q", String(quality));
  out.searchParams.set("fit", resize === "cover" ? "cover" : "inside");
  if (format === "origin") {
    out.searchParams.set("output", "jpg");
  } else {
    out.searchParams.set("output", "webp");
  }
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
