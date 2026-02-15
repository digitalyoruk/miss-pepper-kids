-- Migration: Remove slug column from product table

ALTER TABLE "product" DROP COLUMN IF EXISTS "slug";
