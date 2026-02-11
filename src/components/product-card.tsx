"use client";

import Image from "next/image";
import { useEffect, useState } from "react";
import { Product } from "@/db/schema";
import { Button } from "@/components/ui/button";
import {
  formatPrice,
  getCartQuantity,
  addToCartWithFeedback,
  changeCartQuantityWithFeedback,
  setCartQuantityWithFeedback,
} from "@/lib/cart";

interface ProductCardProps {
  product: Product;
}

export default function ProductCard({ product }: ProductCardProps) {
  const productId = product.id ?? "";
  const [quantity, setQuantity] = useState(0);
  const hasValidId = Boolean(productId);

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
    const next = addToCartWithFeedback(productId, 1, product.name);
    setQuantity(next);
  };

  const handleChangeQty = (delta: number) => {
    if (!hasValidId) return;
    const next = changeCartQuantityWithFeedback(productId, delta, product.name);
    setQuantity(next);
  };

  const handleBlurQuantity = () => {
    const q = Math.max(0, Math.floor(quantity));
    setQuantity(q);
    if (!hasValidId) return;
    setCartQuantityWithFeedback(productId, q, product.name);
  };

  return (
    <div className="bg-card rounded-lg border border-border overflow-hidden flex flex-col">
      <div className="relative w-full aspect-square border-b border-border rounded-t-lg overflow-hidden bg-muted/30 flex items-center justify-center p-2">
        <Image
          src={product.image ?? "/placeholder.svg"}
          alt={product.name}
          fill
          className="object-contain"
          sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 25vw"
        />
      </div>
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
              variant="outline"
              disabled={!hasValidId}
            >
              Sepete Ekle
            </Button>
          ) : (
            <div className="flex items-center gap-2 w-full min-w-0">
              <Button
                type="button"
                variant="outline"
                size="icon"
                className="h-7 w-7 shrink-0"
                onClick={() => handleChangeQty(-1)}
                aria-label="Azalt"
              >
                −
              </Button>
              <input
                type="number"
                min={0}
                value={quantity}
                onChange={(e) => {
                  const v = e.target.value;
                  if (v === "") {
                    setQuantity(0);
                    return;
                  }
                  const n = parseInt(v, 10);
                  if (!Number.isNaN(n) && n >= 0) setQuantity(n);
                }}
                onBlur={handleBlurQuantity}
                onKeyDown={(e) => {
                  if (e.key === "Enter") (e.target as HTMLInputElement).blur();
                }}
                className="h-7 flex-1 min-w-0 text-center text-sm font-medium tabular-nums border border-input rounded-md bg-background px-2 [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                aria-label="Adet"
              />
              <Button
                type="button"
                variant="outline"
                size="icon"
                className="h-7 w-7 shrink-0"
                onClick={() => handleChangeQty(1)}
                aria-label="Artır"
              >
                +
              </Button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
