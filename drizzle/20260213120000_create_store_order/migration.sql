-- Create order table for B2B cart checkout ("order" is reserved in SQL, so quoted)
CREATE TABLE IF NOT EXISTS "order" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "reference_number" text NOT NULL UNIQUE,
  "name" text NOT NULL,
  "phone" text NOT NULL,
  "email" text,
  "note" text,
  "created_at" timestamptz DEFAULT now() NOT NULL
);

-- Enable Row Level Security
ALTER TABLE "order" ENABLE ROW LEVEL SECURITY;

-- Policy: Anyone can read (SELECT) - for public order view by ref
CREATE POLICY "anon_read_order"
ON "order"
FOR SELECT
TO anon
USING (true);

-- Policy: Authenticated users can read
CREATE POLICY "authenticated_read_order"
ON "order"
FOR SELECT
TO authenticated
USING (true);

-- Policy: Authenticated users can insert (server uses service role to bypass)
CREATE POLICY "authenticated_insert_order"
ON "order"
FOR INSERT
TO authenticated
WITH CHECK (true);

-- Policy: Authenticated users can update
CREATE POLICY "authenticated_update_order"
ON "order"
FOR UPDATE
TO authenticated
USING (true)
WITH CHECK (true);

-- Policy: Authenticated users can delete
CREATE POLICY "authenticated_delete_order"
ON "order"
FOR DELETE
TO authenticated
USING (true);
