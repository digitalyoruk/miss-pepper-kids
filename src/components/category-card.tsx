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
  // Use category image if available, otherwise use product images
  const displayImages = categoryImage
    ? [categoryImage]
    : productImages.filter(Boolean).slice(0, 4); // Show up to 4 product images

  return (
    <Link
      href={`/${slug}`}
      className="group relative bg-white rounded-lg shadow-md hover:shadow-lg transition-shadow overflow-hidden block"
    >
      <div className="aspect-square relative bg-gray-100">
        {displayImages.length > 0 ? (
          categoryImage ? (
            // Single category image
            <Image
              src={categoryImage}
              alt={name}
              fill
              className="object-cover group-hover:scale-105 transition-transform duration-300"
              sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 25vw"
            />
          ) : displayImages.length === 1 ? (
            // Single product image
            <Image
              src={displayImages[0]}
              alt={name}
              fill
              className="object-cover group-hover:scale-105 transition-transform duration-300"
              sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 25vw"
            />
          ) : (
            // Avatar stack for multiple product images
            <div className="w-full h-full grid grid-cols-2 gap-0.5 p-0.5">
              {displayImages.slice(0, 4).map((img, idx) => (
                <div key={idx} className="relative overflow-hidden">
                  <Image
                    src={img}
                    alt={`${name} ürün ${idx + 1}`}
                    fill
                    className="object-cover"
                    sizes="(max-width: 768px) 50vw, 25vw"
                  />
                </div>
              ))}
            </div>
          )
        ) : (
          // Placeholder when no images
          <div className="w-full h-full flex items-center justify-center text-gray-400">
            <svg
              className="w-16 h-16"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"
              />
            </svg>
          </div>
        )}
      </div>
      <div className="p-4">
        <h3 className="font-semibold text-lg mb-1 group-hover:text-primary transition-colors">
          {name}
        </h3>
        <p className="text-sm text-muted-foreground">
          {productCount} {productCount === 1 ? "ürün" : "ürün"}
        </p>
      </div>
    </Link>
  );
}
