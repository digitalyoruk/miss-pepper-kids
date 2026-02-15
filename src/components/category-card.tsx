"use client";

import Link from "next/link";
import Image from "next/image";
import { useState, useCallback } from "react";

interface CategoryCardProps {
  id: string;
  name: string;
  slug: string;
  productCount: number;
  categoryImage: string | null;
  productImages: string[];
}

export default function CategoryCard({
  id,
  name,
  slug,
  productCount,
  categoryImage,
  productImages,
}: CategoryCardProps) {
  // Prefer products with valid image URLs, then show up to 4
  const PLACEHOLDER = "/placeholder.svg";
  const hasValidImageUrl = (url: string) =>
    typeof url === "string" &&
    url.trim().length > 0 &&
    (url.startsWith("http") || url.startsWith("/"));
  const withUrl = productImages.filter(hasValidImageUrl);
  const withoutUrl = productImages.filter((u) => u && !hasValidImageUrl(u));
  const displayImages = [...withUrl, ...withoutUrl].slice(0, 4);
  const imagesToShow = displayImages.length > 0 ? displayImages : [PLACEHOLDER];

  const [failedIndices, setFailedIndices] = useState<Set<number>>(new Set());
  const handleImageError = useCallback((idx: number) => {
    setFailedIndices((prev) => new Set(prev).add(idx));
  }, []);

  const getImageSrc = (img: string, idx: number) => {
    if (failedIndices.has(idx)) return PLACEHOLDER;
    return hasValidImageUrl(img) ? img : PLACEHOLDER;
  };

  return (
    <Link
      href={`/${slug}`}
      className="group relative bg-white rounded-2xl border border-gray-200 hover:border-gray-300 transition-colors overflow-hidden block p-6 min-h-[220px] flex flex-col"
    >
      <div className="flex flex-col items-center flex-1">
        {/* Title - aligned to top */}
        <h3 className="font-bold text-xl tracking-tight text-gray-900 text-center">
          {name}
        </h3>

        {/* Spacer pushes images + count to bottom */}
        <div className="flex-1 min-h-4" />

        {/* Images + product count - aligned to bottom */}
        <div className="flex flex-col items-center gap-3 mt-auto">
          <div className="flex items-center justify-center -space-x-1.5 sm:-space-x-2">
            {imagesToShow.map((img, idx) => {
              const src = getImageSrc(img, idx);
              return (
              <div
                key={idx}
                className="relative w-14 h-14 sm:w-20 sm:h-20 rounded-full border-2 border-gray-200 overflow-hidden bg-gray-100 flex-shrink-0"
              >
                <Image
                  src={src}
                  alt={`${name} ürün ${idx + 1}`}
                  fill
                  className="object-cover"
                  sizes="(max-width: 640px) 56px, 80px"
                  unoptimized={src.startsWith("http")}
                  onError={() => handleImageError(idx)}
                />
              </div>
            );
            })}
          </div>
          <p className="text-sm text-gray-600 text-center mt-4">
            {productCount} {productCount === 1 ? "ürün" : "ürün"}
          </p>
        </div>
      </div>
    </Link>
  );
}
