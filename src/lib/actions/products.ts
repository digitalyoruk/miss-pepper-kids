"use server";

import { db } from "@/lib/db";
import { product } from "@/db/schema";
import { and, inArray, isNull } from "drizzle-orm";

export async function getProductsByIds(ids: string[]) {
  if (ids.length === 0) return [];
  const rows = await db
    .select()
    .from(product)
    .where(and(inArray(product.id, ids), isNull(product.deletedAt)));
  return rows;
}
