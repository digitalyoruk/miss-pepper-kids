// Turkish char to ASCII for URL slug (same as import script)
const TR_MAP: [string, string][] = [
  ["Ğ", "g"], ["ğ", "g"], ["Ü", "u"], ["ü", "u"],
  ["Ş", "s"], ["ş", "s"], ["Ö", "o"], ["ö", "o"],
  ["Ç", "c"], ["ç", "c"], ["İ", "i"], ["I", "i"], ["ı", "i"],
];

export function slugify(text: string): string {
  let s = text.trim();
  for (const [from, to] of TR_MAP) {
    s = s.split(from).join(to);
  }
  return s
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "") || "item";
}

/**
 * Returns a slug that is unique among existingSlugs. Mutates existingSlugs by adding the returned slug.
 */
export function ensureUniqueSlug(baseSlug: string, existingSlugs: Set<string>): string {
  let candidate = baseSlug;
  let n = 0;
  while (existingSlugs.has(candidate)) {
    candidate = `${baseSlug}-${++n}`;
  }
  existingSlugs.add(candidate);
  return candidate;
}
