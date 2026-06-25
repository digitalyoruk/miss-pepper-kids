"use client";

import Image from "next/image";
import { useEffect, useState } from "react";
import Lightbox from "yet-another-react-lightbox";
import "yet-another-react-lightbox/styles.css";
import { Product } from "@/db/schema";
import { Button } from "@/components/ui/button";
import { QuantityAdjuster } from "@/components/quantity-adjuster";
import { formatPrice, getCartQuantity, addToCartWithFeedback } from "@/lib/cart";
import { effectiveIoq } from "@/lib/ioq";
import {
  isValidImageUrl,
  PLACEHOLDER_IMAGE,
  resolveImageUrl,
} from "@/lib/media-image";

interface ProductCardProps {
  product: Product;
}

export default function ProductCard({ product }: ProductCardProps) {
  const productId = product.id ?? "";
  const [quantity, setQuantity] = useState(0);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const hasValidId = Boolean(productId);
  const [imgError, setImgError] = useState(false);
  const hasRemoteImage = isValidImageUrl(product.image) && product.image!.trim().startsWith("http");
  const thumbSrc = imgError
    ? PLACEHOLDER_IMAGE
    : resolveImageUrl(product.image, "card");
  const lightboxSrc = resolveImageUrl(product.image, "lightbox");

  useEffect(() => {
    setImgError(false);
  }, [productId, product.image]);

  useEffect(() => {
    setQuantity(getCartQuantity(productId));
  }, [productId]);

  useEffect(() => {
    const onCartUpdate = () => setQuantity(getCartQuantity(productId));
    window.addEventListener("cart-updated", onCartUpdate);
    return () => window.removeEventListener("cart-updated", onCartUpdate);
  }, [productId]);

  const handleAdd = () => {
    if (!hasValidId) return;
    const next = addToCartWithFeedback(
      productId,
      effectiveIoq(product.ioq),
      product.name
    );
    setQuantity(next);
  };

  return (
    <div className="bg-card rounded-lg border border-border overflow-hidden flex flex-col">
      <button
        type="button"
        onClick={() => setLightboxOpen(true)}
        className="relative w-full aspect-square border-b border-border rounded-t-lg overflow-hidden bg-muted/30 flex items-center justify-center p-2 cursor-zoom-in focus:outline-none focus:ring-2 focus:ring-primary focus:ring-inset"
        aria-label={`${product.name} büyüt`}
      >
        <Image
          src={thumbSrc}
          alt={product.name}
          fill
          className="object-contain"
          sizes="(max-width: 768px) 50vw, (max-width: 1200px) 33vw, 20vw"
          unoptimized={hasRemoteImage}
          loading="lazy"
          onError={() => setImgError(true)}
        />
      </button>

      <Lightbox
        open={lightboxOpen}
        close={() => setLightboxOpen(false)}
        slides={
          lightboxOpen
            ? [{ src: lightboxSrc, alt: product.name }]
            : []
        }
        carousel={{ finite: true }}
        render={{
          buttonPrev: () => null,
          buttonNext: () => null,
        }}
      />
      <div className="p-3 flex flex-col gap-2 flex-1 min-h-0">
        <div className="flex flex-col items-start gap-1">
          <p className="text-lg font-bold text-primary">
            {formatPrice(product.price)}
          </p>
          <h3 className=" text-sm leading-tight text-card-foreground text-left">
            {product.name}
          </h3>
        </div>
        <div className="w-full mt-auto pt-4">
          {quantity === 0 ? (
            <Button
              onClick={handleAdd}
              className="w-full h-7"
              size="sm"
              variant="destructive"
              disabled={!hasValidId}
            >
              Sepete Ekle
            </Button>
          ) : (
            <QuantityAdjuster
              productId={productId}
              productName={product.name}
              quantity={quantity}
              ioq={product.ioq}
              className="w-full min-w-0"
            />
          )}
        </div>
      </div>
    </div>
  );
}
