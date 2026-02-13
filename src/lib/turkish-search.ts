/**
 * Normalize Turkish text for search: lowercase and map Turkish characters
 * to ASCII equivalents so "AĞAÇ İLACI" matches "agac ilaci", "Ağac İlaç", etc.
 */
const TURKISH_NORMALIZE_MAP: [string, string][] = [
  ["Ğ", "g"], ["ğ", "g"],
  ["Ü", "u"], ["ü", "u"],
  ["Ş", "s"], ["ş", "s"],
  ["Ö", "o"], ["ö", "o"],
  ["Ç", "c"], ["ç", "c"],
  ["İ", "i"], ["I", "i"], ["ı", "i"],
];

export function normalizeTurkishForSearch(value: string): string {
  let out = value;
  for (const [from, to] of TURKISH_NORMALIZE_MAP) {
    out = out.split(from).join(to);
  }
  return out.toLowerCase();
}

/** Escape LIKE metacharacters % and _ so they are matched literally. */
export function escapeLikePattern(value: string): string {
  return value
    .replace(/\\/g, "\\\\")
    .replace(/%/g, "\\%")
    .replace(/_/g, "\\_");
}

/**
 * Normalize query for Turkish search and wrap in % for ILIKE,
 * with % and _ escaped so they are literal.
 */
export function toTurkishSearchPattern(query: string): string {
  const normalized = normalizeTurkishForSearch(query.trim());
  const escaped = escapeLikePattern(normalized);
  return `%${escaped}%`;
}
