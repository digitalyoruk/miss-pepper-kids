"use client";

import Link from "next/link";
import { OptimizedImage } from "@/components/optimized-image";
import {
  isValidImageUrl,
  PLACEHOLDER_IMAGE,
} from "@/lib/media-image";

interface CategoryCardProps {
  id: string;
  name: string;
  slug: string;
  productCount: number;
  categoryImage: string | null;
  productImages: string[];
}

export default function CategoryCard({
  name,
  slug,
  productCount,
  productImages,
}: CategoryCardProps) {
  const withUrl = productImages.filter((u) => isValidImageUrl(u));
  const withoutUrl = productImages.filter((u) => u && !isValidImageUrl(u));
  const displayImages = [...withUrl, ...withoutUrl].slice(0, 4);
  const imagesToShow = displayImages.length > 0 ? displayImages : [PLACEHOLDER_IMAGE];

  return (
    <Link
      href={`/${slug}`}
      className="group relative bg-white rounded-2xl border border-gray-200 hover:border-gray-300 transition-colors overflow-hidden block p-6 min-h-[220px] flex flex-col"
    >
      <div className="flex flex-col items-center flex-1">
        <h3 className="font-bold text-xl tracking-tight text-gray-900 text-center">
          {name}
        </h3>

        <div className="flex-1 min-h-4" />

        <div className="flex flex-col items-center gap-3 mt-auto">
          <div className="flex items-center justify-center -space-x-1.5 sm:-space-x-2">
            {imagesToShow.map((img, idx) => (
              <div
                key={idx}
                className="relative w-14 h-14 sm:w-20 sm:h-20 rounded-full border-2 border-gray-200 overflow-hidden bg-gray-100 flex-shrink-0"
              >
                <OptimizedImage
                  imageUrl={img === PLACEHOLDER_IMAGE ? null : img}
                  preset="category"
                  alt={`${name} ürün ${idx + 1}`}
                  fill
                  className="object-cover"
                  sizes="(max-width: 640px) 56px, 80px"
                  loading="lazy"
                />
              </div>
            ))}
          </div>
          <p className="text-sm text-gray-600 text-center mt-4">
            {productCount} {productCount === 1 ? "ürün" : "ürün"}
          </p>
        </div>
      </div>
    </Link>
  );
}
