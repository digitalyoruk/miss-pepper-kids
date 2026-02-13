-- Order items: snapshot of cart at order time
CREATE TABLE IF NOT EXISTS "order_item" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "order_id" uuid NOT NULL REFERENCES "order" ("id") ON DELETE CASCADE,
  "product_id" uuid REFERENCES "product" ("id"),
  "name" text NOT NULL,
  "price" numeric NOT NULL,
  "image" text,
  "quantity" numeric NOT NULL
);

-- Index for loading items by order
CREATE INDEX IF NOT EXISTS "order_item_order_id_idx" ON "order_item" ("order_id");

-- Enable Row Level Security
ALTER TABLE "order_item" ENABLE ROW LEVEL SECURITY;

-- Policy: Anyone can read (for public order view by ref)
CREATE POLICY "anon_read_order_item"
ON "order_item"
FOR SELECT
TO anon
USING (true);

-- Policy: Authenticated users can read
CREATE POLICY "authenticated_read_order_item"
ON "order_item"
FOR SELECT
TO authenticated
USING (true);

-- Policy: Authenticated users can insert
CREATE POLICY "authenticated_insert_order_item"
ON "order_item"
FOR INSERT
TO authenticated
WITH CHECK (true);

-- Policy: Authenticated users can update
CREATE POLICY "authenticated_update_order_item"
ON "order_item"
FOR UPDATE
TO authenticated
USING (true)
WITH CHECK (true);

-- Policy: Authenticated users can delete
CREATE POLICY "authenticated_delete_order_item"
ON "order_item"
FOR DELETE
TO authenticated
USING (true);
