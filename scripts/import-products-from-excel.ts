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

// Category name (from Excel filename) → slug (as in image). Matching is normalized (NFC) so filenames with different Unicode match.
const CATEGORY_SLUG_MAP: Record<string, string> = {
  "FEN TEKNOLOJİ & DENEY MALZEMELERİ": "fenveteknoloji",
  "AKIL VE ZEKA OYUNU ÇEŞİTLERİ": "zeka-oyunu",
  "KASA ÖNÜ EKONOMİK ÇOK SATANLAR": "kasaonu",
  "SLİME GRUBU MALZEMELERİ HAZIR SLİME": "slime",
  "ATÖLYE BOYAMA AKTİVİTE ÜRÜNLERİ": "aktivite",
  "KIRTASİYE ÜRÜNLERİ KAMPANYALI": "stok",
  "ÇOK SATAN TREND ÜRÜNLER": "trend",
  "KAVANOZLU KASA ÖNÜ ÜRÜNLER": "kavanozlu",
  "ZEKA KÜPÜ ÇEŞİTLERİMİZ": "zekakupleri",
};

function getCategorySlug(categoryNameFromFile: string): string {
  const normalized = categoryNameFromFile.trim().normalize("NFC");
  const direct = CATEGORY_SLUG_MAP[normalized];
  if (direct) return direct;
  for (const [name, slug] of Object.entries(CATEGORY_SLUG_MAP)) {
    if (name.normalize("NFC") === normalized) return slug;
  }
  return slugify(categoryNameFromFile) || "kategori";
}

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
  // Keep only digits, comma and period; use period for decimal
  const str = String(value).replace(/[^0-9,.]/g, "").replace(",", ".");
  const num = parseFloat(str);
  return Number.isFinite(num) ? num : null;
}

interface ExcelRow {
  "Ürün ismi"?: string;
  "Stok kodu"?: string;
  Fiyat?: unknown;
  "E2C Image"?: string;
}

function ensureUniqueProductSlug(baseSlug: string, existingSlugs: Set<string>): string {
  let candidate = baseSlug;
  let n = 0;
  while (existingSlugs.has(candidate)) {
    candidate = `${baseSlug}-${++n}`;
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
    const categorySlug = getCategorySlug(categoryName);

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
    let fileProductsCreated = 0;

    for (const row of rows) {
      const name = row["Ürün ismi"];
      if (!name || String(name).trim() === "") continue;

      // Use 0 when price is missing so every row becomes a product
      const price = parsePrice(row.Fiyat) ?? 0;
      if (price < 0) {
        productsSkipped++;
        continue;
      }

      // Only first URL if multiple (e.g. url1,url2 or url1, url2)
      const imageRaw = row["E2C Image"] ? String(row["E2C Image"]).trim() : "";
      const image = imageRaw ? imageRaw.split(",")[0].trim() || null : null;

      const nameTrimmed = String(name).trim();

      // Every row = one product (no duplicate-name skip); slug uniqueness handles same names
      const baseSlug = slugify(name);
      const slug = ensureUniqueProductSlug(baseSlug, existingProductSlugs);

      await db.insert(product).values({
        name: nameTrimmed,
        slug,
        price: String(price),
        image: image || null,
        categoryId,
      });
      productsCreated++;
      fileProductsCreated++;
    }

    console.log(`  Products from ${file}: ${fileProductsCreated} imported (${rows.filter((r) => r["Ürün ismi"] && String(r["Ürün ismi"]).trim()).length} rows in file).`);
  }

  console.log("\nDone.");
  console.log(`Categories: ${categoriesCreated} created, ${categoriesSkipped} already existed.`);
  console.log(`Products: ${productsCreated} created, ${productsSkipped} skipped (negative price only).`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
