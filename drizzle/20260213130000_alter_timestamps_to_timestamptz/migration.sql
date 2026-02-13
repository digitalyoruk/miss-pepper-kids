-- Convert existing timestamp columns to timestamptz.
-- Run this manually if you already have product/category/order with plain timestamp.
-- Safe if columns are already timestamptz.

-- product
ALTER TABLE "product"
  ALTER COLUMN "created_at" TYPE timestamptz USING created_at::timestamptz,
  ALTER COLUMN "updated_at" TYPE timestamptz USING updated_at::timestamptz,
  ALTER COLUMN "deleted_at" TYPE timestamptz USING deleted_at::timestamptz;

-- category
ALTER TABLE "category"
  ALTER COLUMN "created_at" TYPE timestamptz USING created_at::timestamptz,
  ALTER COLUMN "updated_at" TYPE timestamptz USING updated_at::timestamptz,
  ALTER COLUMN "deleted_at" TYPE timestamptz USING deleted_at::timestamptz;

-- order (in case it was created with timestamp before migration was updated)
ALTER TABLE "order"
  ALTER COLUMN "created_at" TYPE timestamptz USING created_at::timestamptz;
