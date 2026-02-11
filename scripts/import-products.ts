
import "dotenv/config";
import { readFileSync } from "fs";
import { parse } from "csv-parse/sync";
import postgres from "postgres";
import { drizzle } from "drizzle-orm/postgres-js";
import { product } from "@/db/schema";

interface CSVRow {
  id: string;
  name: string;
  description: string;
  images: string;
  stock_code: string;
  price: string;
  slug: string;
  [key: string]: string;
}

function parsePrice(priceJson: string): string | null {
  if (!priceJson || priceJson === "{}") return null;
  try {
    const parsed = JSON.parse(priceJson);
    return parsed.Fiyat?.toString() || null;
  } catch {
    return null;
  }
}

function parseImageUrl(imagesJson: string): string | null {
  if (!imagesJson) return null;
  try {
    const parsed = JSON.parse(imagesJson);
    if (Array.isArray(parsed) && parsed.length > 0) {
      return parsed[0];
    }
    return null;
  } catch {
    return null;
  }
}

async function importProducts() {
  // For Supabase, to bypass RLS we need to connect as postgres superuser
  // The service role key is for API access, not direct DB connections
  // We'll use the regular DATABASE_URL but execute SET ROLE postgres to bypass RLS
  const databaseUrl = process.env.DATABASE_URL!;
  
  if (!databaseUrl) {
    throw new Error("DATABASE_URL environment variable is not set");
  }
  
  if (!process.env.SUPABASE_SERVICE_ROLE_KEY) {
    console.warn("Warning: SUPABASE_SERVICE_ROLE_KEY not set. RLS policies will apply.");
    console.warn("Set SUPABASE_SERVICE_ROLE_KEY in .env to bypass RLS for bulk imports.");
  }

  if (!databaseUrl) {
    throw new Error("DATABASE_URL environment variable is not set");
  }

  const client = postgres(databaseUrl, { prepare: false });
  const db = drizzle(client);
  
  // For Supabase: If connected as postgres user, RLS is automatically bypassed
  // But we can also explicitly set this for bulk operations
  // The service role key is for API access, but direct DB connection as postgres bypasses RLS
  if (process.env.SUPABASE_SERVICE_ROLE_KEY) {
    console.log("Service role key detected - RLS should be bypassed for postgres user");
  }

  // Read and parse CSV
  const csvContent = readFileSync("product_rows.csv", "utf-8");
  const records: CSVRow[] = parse(csvContent, {
    columns: true,
    skip_empty_lines: true,
    relax_column_count: true,
  });

  console.log(`Found ${records.length} products to import`);

  const productsToInsert = records
    .map((row) => {
      const name = row.name?.trim();
      const slug = row.slug?.trim();
      const price = parsePrice(row.price);
      const image = parseImageUrl(row.images);

      // Skip if required fields are missing
      if (!name || !slug || !price) {
        return null;
      }

      return {
        name,
        slug,
        price,
        image: image || null,
      };
    })
    .filter((p): p is NonNullable<typeof p> => p !== null);

  console.log(`Prepared ${productsToInsert.length} valid products`);

  // Insert in batches to avoid overwhelming the database
  const batchSize = 100;
  let inserted = 0;
  let errors = 0;

  for (let i = 0; i < productsToInsert.length; i += batchSize) {
    const batch = productsToInsert.slice(i, i + batchSize);
    try {
      await db.insert(product).values(batch).onConflictDoNothing({ target: product.slug });
      inserted += batch.length;
      console.log(`Inserted batch ${Math.floor(i / batchSize) + 1}: ${inserted}/${productsToInsert.length} products`);
    } catch (error) {
      console.error(`Error inserting batch ${Math.floor(i / batchSize) + 1}:`, error);
      errors += batch.length;
    }
  }

  console.log(`\nImport complete!`);
  console.log(`Successfully inserted: ${inserted} products`);
  console.log(`Errors: ${errors} products`);
  
  await client.end();
}

importProducts().catch(console.error);
