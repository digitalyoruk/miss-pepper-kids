/**
 * Import products from legacy Excel files.
 * - Each .xlsx file in legacy-excel-files/ becomes a category (filename = category name).
 * - Rows in the first sheet are products (headers: Ürün ismi, Stok kodu, Fiyat, E2C Image).
 *
 * Run: pnpm run import:products
 * Requires: DATABASE_URL in .env
 */

import "dotenv/config";
import * as fs from "fs";
import * as path from "path";
import * as XLSX from "xlsx";
import { db } from "../src/lib/db";
import { category, product } from "../src/db/schema";
import { and, eq, isNull } from "drizzle-orm";

const LEGACY_DIR = path.join(process.cwd(), "legacy-excel-files");

// Turkish char to ASCII for URL slug
const TR_MAP: [string, string][] = [
  ["Ğ", "g"], ["ğ", "g"], ["Ü", "u"], ["ü", "u"],
  ["Ş", "s"], ["ş", "s"], ["Ö", "o"], ["ö", "o"],
  ["Ç", "c"], ["ç", "c"], ["İ", "i"], ["I", "i"], ["ı", "i"],
];

function slugify(text: string): string {
  let s = text.trim();
  for (const [from, to] of TR_MAP) {
    s = s.split(from).join(to);
  }
  return s
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "") || "urun";
}

function parsePrice(value: unknown): number | null {
  if (value == null || value === "") return null;
  const str = String(value).trim();
  // Remove "Adet:", "₺", spaces; replace Turkish decimal comma
  const cleaned = str
    .replace(/Adet\s*:\s*/gi, "")
    .replace(/₺/g, "")
    .replace(/\s/g, "")
    .replace(",", ".");
  const num = parseFloat(cleaned);
  return Number.isFinite(num) ? num : null;
}

interface ExcelRow {
  "Ürün ismi"?: string;
  "Stok kodu"?: string;
  Fiyat?: unknown;
  "E2C Image"?: string;
}

function ensureUniqueProductSlug(baseSlug: string, existingSlugs: Set<string>, stockCode?: string): string {
  let slug = baseSlug;
  if (stockCode?.trim()) {
    const suffix = slugify(stockCode).slice(0, 20);
    if (suffix) slug = `${slug}-${suffix}`;
  }
  let candidate = slug;
  let n = 0;
  while (existingSlugs.has(candidate)) {
    candidate = `${slug}-${++n}`;
  }
  existingSlugs.add(candidate);
  return candidate;
}

async function main() {
  if (!process.env.DATABASE_URL) {
    console.error("DATABASE_URL is not set. Create a .env file with DATABASE_URL.");
    process.exit(1);
  }

  if (!fs.existsSync(LEGACY_DIR)) {
    console.error(`Directory not found: ${LEGACY_DIR}`);
    process.exit(1);
  }

  const files = fs.readdirSync(LEGACY_DIR).filter((f) => f.endsWith(".xlsx"));
  if (files.length === 0) {
    console.error(`No .xlsx files in ${LEGACY_DIR}`);
    process.exit(1);
  }

  const existingProductSlugs = new Set<string>();
  const existingRows = await db.select({ slug: product.slug }).from(product).where(isNull(product.deletedAt));
  existingRows.forEach((r) => existingProductSlugs.add(r.slug));

  let categoriesCreated = 0;
  let categoriesSkipped = 0;
  let productsCreated = 0;
  let productsSkipped = 0;

  for (const file of files) {
    const categoryName = file.replace(/\.xlsx$/i, "").trim();
    const categorySlug = slugify(categoryName) || "kategori";

    const filePath = path.join(LEGACY_DIR, file);
    const workbook = XLSX.readFile(filePath);
    const sheetName = workbook.SheetNames[0];
    if (!sheetName) {
      console.warn(`No sheet in ${file}, skipping.`);
      continue;
    }
    const sheet = workbook.Sheets[sheetName];
    const rows = XLSX.utils.sheet_to_json<ExcelRow>(sheet);

    // Find or create category
    let cat = await db
      .select()
      .from(category)
      .where(and(eq(category.slug, categorySlug), isNull(category.deletedAt)))
      .limit(1)
      .then((r) => r[0]);

    if (!cat) {
      const [inserted] = await db
        .insert(category)
        .values({ name: categoryName, slug: categorySlug })
        .returning({ id: category.id });
      if (!inserted) {
        console.warn(`Failed to create category: ${categoryName}`);
        continue;
      }
      cat = await db.select().from(category).where(eq(category.id, inserted.id)).limit(1).then((r) => r[0]);
      categoriesCreated++;
      console.log(`Category created: ${categoryName} (${categorySlug})`);
    } else {
      categoriesSkipped++;
    }

    const categoryId = cat.id;

    for (const row of rows) {
      const name = row["Ürün ismi"];
      if (!name || String(name).trim() === "") continue;

      const price = parsePrice(row.Fiyat);
      if (price == null || price < 0) {
        productsSkipped++;
        continue;
      }

      const image = row["E2C Image"] ? String(row["E2C Image"]).trim() : null;
      const stockCode = row["Stok kodu"] ? String(row["Stok kodu"]).trim() : undefined;

      const nameTrimmed = String(name).trim();

      // Skip if product with same name in this category already exists (idempotent re-runs)
      const existingInCategory = await db
        .select({ id: product.id })
        .from(product)
        .where(
          and(
            eq(product.categoryId, categoryId),
            eq(product.name, nameTrimmed),
            isNull(product.deletedAt)
          )
        )
        .limit(1);
      if (existingInCategory.length > 0) {
        productsSkipped++;
        continue;
      }

      const baseSlug = slugify(name);
      const slug = ensureUniqueProductSlug(baseSlug, existingProductSlugs, stockCode);

      await db.insert(product).values({
        name: nameTrimmed,
        slug,
        price: String(price),
        image: image || null,
        categoryId,
      });
      productsCreated++;
    }

    console.log(`  Products from ${file}: ${rows.filter((r) => r["Ürün ismi"] && parsePrice(r.Fiyat) != null).length} imported.`);
  }

  console.log("\nDone.");
  console.log(`Categories: ${categoriesCreated} created, ${categoriesSkipped} already existed.`);
  console.log(`Products: ${productsCreated} created, ${productsSkipped} skipped (no name or invalid price).`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
