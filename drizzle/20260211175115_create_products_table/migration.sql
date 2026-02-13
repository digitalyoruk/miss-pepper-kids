-- Migration: Create products table with RLS policies

CREATE TABLE IF NOT EXISTS "product" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"name" text NOT NULL,
	"price" numeric NOT NULL,
	"image" text,
	"created_at" timestamptz DEFAULT now() NOT NULL,
	"updated_at" timestamptz DEFAULT now() NOT NULL,
	"deleted_at" timestamptz
);

-- Enable Row Level Security on products table
ALTER TABLE product ENABLE ROW LEVEL SECURITY;

-- Policy: Anonymous users can read (SELECT)
CREATE POLICY "anon_read_products"
ON product
FOR SELECT
TO anon
USING (true);

-- Policy: Authenticated users can create (INSERT)
CREATE POLICY "authenticated_create_products"
ON product
FOR INSERT
TO authenticated
WITH CHECK (true);

-- Policy: Authenticated users can update (UPDATE)
CREATE POLICY "authenticated_update_products"
ON product
FOR UPDATE
TO authenticated
USING (true)
WITH CHECK (true);

-- Policy: Authenticated users can delete (DELETE)
CREATE POLICY "authenticated_delete_products"
ON product
FOR DELETE
TO authenticated
USING (true);
