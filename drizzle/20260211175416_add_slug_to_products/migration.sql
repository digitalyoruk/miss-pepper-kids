-- Migration: Add slug column to products table

ALTER TABLE "product" ADD COLUMN "slug" text NOT NULL UNIQUE;
