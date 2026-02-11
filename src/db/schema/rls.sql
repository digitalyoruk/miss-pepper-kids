-- ============================================
-- ROW LEVEL SECURITY POLICIES
-- ============================================
-- This file contains RLS policies for reference
-- Policies are also included in migrations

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

-- ============================================
-- CATEGORIES RLS POLICIES
-- ============================================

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
