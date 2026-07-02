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
  thumb: { width: 128, quality: 70, resize: "contain" },
  card: { width: 400, quality: 75, resize: "contain" },
  category: { width: 160, height: 160, quality: 75, resize: "cover" },
  lightbox: { width: 1200, quality: 82, resize: "contain" },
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
export function toObjectPublicUrl(url: string): string | null {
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

export function isValidImageUrl(url: string | null | undefined): boolean {
  if (url == null || typeof url !== "string") return false;
  const t = url.trim();
  return t.length > 0 && (t.startsWith("http") || t.startsWith("/"));
}

export const PLACEHOLDER_IMAGE = "/placeholder.svg";

/** Direct Supabase (or other) URL without wsrv.nl proxy. */
export function getOriginalMediaUrl(url: string | null | undefined): string {
  if (!isValidImageUrl(url)) return PLACEHOLDER_IMAGE;
  const trimmed = url!.trim();
  if (trimmed.startsWith("/")) return trimmed;
  return toObjectPublicUrl(trimmed) ?? trimmed;
}

/**
 * Return a wsrv.nl transform URL sized for the given preset.
 * Non-Supabase HTTP URLs are also proxied through wsrv.nl.
 */
export function getMediaImageUrl(
  url: string | null | undefined,
  preset: MediaImagePreset
): string {
  if (url == null || typeof url !== "string") return "";
  const trimmed = url.trim();
  if (!trimmed) return "";
  if (!trimmed.startsWith("http")) return trimmed;

  const sourceUrl = toObjectPublicUrl(trimmed) ?? trimmed;
  const { width, height, quality, resize, format } = PRESETS[preset];
  const out = new URL(`${WSRV_ORIGIN}/`);
  out.searchParams.set("url", sourceUrl);
  out.searchParams.set("w", String(width));
  if (height != null) out.searchParams.set("h", String(height));
  out.searchParams.set("q", String(quality));
  out.searchParams.set("fit", resize === "cover" ? "cover" : "inside");
  out.searchParams.set("n", "-1");
  if (format === "origin") {
    out.searchParams.set("output", "jpg");
  } else {
    out.searchParams.set("output", "webp");
  }
  return out.toString();
}

export type OptimizedImageSources = {
  /** wsrv.nl optimized URL (or original for local paths). */
  primary: string;
  /** Original Supabase/direct URL — used when wsrv.nl fails. */
  fallback: string;
};

export function getOptimizedImageSources(
  url: string | null | undefined,
  preset: MediaImagePreset
): OptimizedImageSources {
  if (!isValidImageUrl(url)) {
    return { primary: PLACEHOLDER_IMAGE, fallback: PLACEHOLDER_IMAGE };
  }

  const trimmed = url!.trim();
  if (trimmed.startsWith("/")) {
    return { primary: trimmed, fallback: trimmed };
  }

  const original = getOriginalMediaUrl(trimmed);
  const optimized = getMediaImageUrl(trimmed, preset);

  if (optimized === original || optimized === trimmed) {
    return { primary: original, fallback: original };
  }

  return { primary: optimized, fallback: original };
}

/** @deprecated Use getOptimizedImageSources for components with fallback. */
export function resolveImageUrl(
  url: string | null | undefined,
  preset: MediaImagePreset
): string {
  return getOptimizedImageSources(url, preset).primary;
}
