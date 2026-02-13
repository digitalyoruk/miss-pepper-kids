import Link from "next/link";
import Image from "next/image";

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
  // Use product images, show up to 4 circular images
  const displayImages = productImages.filter(Boolean).slice(0, 4);

  return (
    <Link
      href={`/${slug}`}
      className="group relative bg-white rounded-2xl border border-gray-200 hover:border-gray-300 transition-colors overflow-hidden block p-6"
    >
      <div className="flex flex-col items-center space-y-6">
        {/* Title */}
        <h3 className="font-bold text-xl tracking-tight text-gray-900 text-center">
          {name}
        </h3>

        {/* Circular Product Images Row */}
        <div className="flex items-center justify-center -space-x-2">
          {displayImages.map((img, idx) => (
            <div
              key={idx}
              className="relative w-20 h-20 rounded-full border-2 border-gray-200 overflow-hidden bg-gray-100 flex-shrink-0"
            >
              <Image
                src={img}
                alt={`${name} ürün ${idx + 1}`}
                fill
                className="object-cover"
                sizes="80px"
              />
            </div>
          ))}
        </div>

        {/* Product count */}
        <p className="text-sm text-gray-600 text-center">
          {productCount} {productCount === 1 ? "ürün" : "ürün"}
        </p>
      </div>
    </Link>
  );
}
