import { product } from "@/db/schema";
import { asc, desc } from "drizzle-orm";

export const SORT_VALUES = [
  "newest",
  "oldest",
  "updated",
  "updated-asc",
  "price-asc",
  "price-desc",
  "a-z",
  "z-a",
] as const;
export type SortValue = (typeof SORT_VALUES)[number];

/** Parse sort from URL search params (server-safe, no nuqs). */
export function parseSort(value: string | undefined): SortValue {
  if (value && SORT_VALUES.includes(value as SortValue)) return value as SortValue;
  return "newest";
}

/** Parse 1-based page number from URL search params (server-safe). */
export function parsePage(value: string | undefined): number {
  const n = parseInt(value ?? "1", 10);
  return Number.isFinite(n) && n >= 1 ? n : 1;
}

export function getProductOrderBy(sort: SortValue) {
  switch (sort) {
    case "newest":
      return [desc(product.createdAt)] as const;
    case "oldest":
      return [asc(product.createdAt)] as const;
    case "updated":
      return [desc(product.updatedAt)] as const;
    case "updated-asc":
      return [asc(product.updatedAt)] as const;
    case "price-asc":
      return [asc(product.price)] as const;
    case "price-desc":
      return [desc(product.price)] as const;
    case "a-z":
      return [asc(product.name)] as const;
    case "z-a":
      return [desc(product.name)] as const;
    default:
      return [desc(product.createdAt)] as const;
  }
}
