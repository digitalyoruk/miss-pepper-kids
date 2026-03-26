/** Sipariş artış miktarı (increment order qty). Geçersiz veya eksikse 1. */
export function effectiveIoq(ioq: unknown): number {
  const n = typeof ioq === "number" ? ioq : Number(ioq);
  const i = Number.isFinite(n) ? Math.floor(n) : 1;
  return Math.max(1, i);
}

/** Adeti IOQ’nun katına aşağı yuvarlar; 0 veya negatifse 0. */
export function snapQuantityDownToIoq(quantity: number, ioq: unknown): number {
  const step = effectiveIoq(ioq);
  if (quantity <= 0) return 0;
  return Math.floor(quantity / step) * step;
}
