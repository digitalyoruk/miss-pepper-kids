-- Add nullable address column to order table
ALTER TABLE "order" ADD COLUMN IF NOT EXISTS "address" text;
