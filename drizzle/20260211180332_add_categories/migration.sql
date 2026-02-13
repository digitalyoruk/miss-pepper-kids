-- Migration: Add categories table and category reference to products

-- Create categories table
CREATE TABLE IF NOT EXISTS "category" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"name" text NOT NULL,
	"slug" text NOT NULL UNIQUE,
	"image" text,
	"parent_id" uuid,
	"created_at" timestamptz DEFAULT now() NOT NULL,
	"updated_at" timestamptz DEFAULT now() NOT NULL,
	"deleted_at" timestamptz
);

-- Add self-referencing foreign key for parent category
ALTER TABLE "category" ADD CONSTRAINT "category_parent_id_category_id_fk" FOREIGN KEY ("parent_id") REFERENCES "category"("id") ON DELETE SET NULL ON UPDATE NO ACTION;

-- Add category_id column to products table
ALTER TABLE "product" ADD COLUMN "category_id" uuid;

-- Add foreign key constraint for product category
ALTER TABLE "product" ADD CONSTRAINT "product_category_id_category_id_fk" FOREIGN KEY ("category_id") REFERENCES "category"("id") ON DELETE SET NULL ON UPDATE NO ACTION;

-- Enable Row Level Security on categories table
ALTER TABLE category ENABLE ROW LEVEL SECURITY;

-- Policy: Anonymous users can read categories (SELECT)
CREATE POLICY "anon_read_categories"
ON category
FOR SELECT
TO anon
USING (true);

-- Policy: Authenticated users can create categories (INSERT)
CREATE POLICY "authenticated_create_categories"
ON category
FOR INSERT
TO authenticated
WITH CHECK (true);

-- Policy: Authenticated users can update categories (UPDATE)
CREATE POLICY "authenticated_update_categories"
ON category
FOR UPDATE
TO authenticated
USING (true)
WITH CHECK (true);

-- Policy: Authenticated users can delete categories (DELETE)
CREATE POLICY "authenticated_delete_categories"
ON category
FOR DELETE
TO authenticated
USING (true);
