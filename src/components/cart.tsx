"use client";

import { useCallback, useEffect, useState } from "react";
import Image from "next/image";
import { useQueryState, parseAsStringLiteral } from "nuqs";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  formatPrice,
  getCart,
  getOrderForm,
  setOrderForm,
  setCartQuantity,
  clearCart as clearCartStorage,
} from "@/lib/cart";
import { getProductsByIds } from "@/lib/actions/products";
import type { Product } from "@/db/schema";
import { ShoppingCart, X, Minus, Plus, Trash2, ArrowLeft } from "lucide-react";

const CART_PARAM = "cart";
const OPEN_VALUE = "open";

function useCartCount(): number {
  const [count, setCount] = useState(0);
  const refresh = useCallback(() => {
    const cart = getCart();
    setCount(Object.keys(cart).length);
  }, []);
  useEffect(() => {
    refresh();
    window.addEventListener("cart-updated", refresh);
    return () => window.removeEventListener("cart-updated", refresh);
  }, [refresh]);
  return count;
}

export function CartButton() {
  const count = useCartCount();
  const [cartOpen, setCartOpen] = useQueryState(
    CART_PARAM,
    parseAsStringLiteral([OPEN_VALUE] as const)
  );
  const isOpen = cartOpen === OPEN_VALUE;
  return (
    <Button
      size="sm"
      variant={isOpen ? "secondary" : "default"}
      onClick={() => setCartOpen(isOpen ? null : OPEN_VALUE)}
      className="relative"
      aria-label={`Sepet${count > 0 ? ` (${count} ürün)` : ""}`}
    >
      <ShoppingCart className="h-5 w-5" />
      Sepet
      {count > 0 && (
        <span className="absolute -top-1.5 -right-1.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-primary-foreground px-1.5 text-xs font-medium text-primary">
          {count}
        </span>
      )}
    </Button>
  );
}

export function CartDrawer() {
  const [cartOpen, setCartOpen] = useQueryState(
    CART_PARAM,
    parseAsStringLiteral([OPEN_VALUE] as const)
  );
  const [cart, setCartState] = useState<Record<string, number>>({});
  const [products, setProducts] = useState<Product[]>([]);
  const [showOrderForm, setShowOrderForm] = useState(false);
  const [formValues, setFormValues] = useState({ firma: "", telefon: "", siparisNotu: "" });

  useEffect(() => {
    if (cartOpen === OPEN_VALUE) setFormValues(getOrderForm());
  }, [cartOpen]);

  useEffect(() => {
    if (cartOpen !== OPEN_VALUE) setShowOrderForm(false);
  }, [cartOpen]);

  const refreshCart = useCallback(() => {
    const next = getCart();
    setCartState(next);
  }, []);

  useEffect(() => {
    refreshCart();
    window.addEventListener("cart-updated", refreshCart);
    return () => window.removeEventListener("cart-updated", refreshCart);
  }, [refreshCart]);

  useEffect(() => {
    const ids = Object.keys(cart);
    if (ids.length === 0) {
      setProducts([]);
      return;
    }
    getProductsByIds(ids).then(setProducts);
  }, [cart]);

  const isOpen = cartOpen === OPEN_VALUE;
  const cartEntries = Object.entries(cart).filter(([, qty]) => qty > 0);
  const productMap = new Map(products.map((p) => [p.id, p]));

  const handleQuantity = (productId: string, delta: number) => {
    const current = cart[productId] ?? 0;
    const next = Math.max(0, current + delta);
    setCartQuantity(productId, next);
    refreshCart();
  };

  const handleRemove = (productId: string) => {
    setCartQuantity(productId, 0);
    refreshCart();
  };

  const handleClearAll = () => {
    clearCartStorage();
    refreshCart();
  };

  const handleSiparisVerClick = () => {
    setShowOrderForm(true);
  };

  const handleFormChange = (field: keyof typeof formValues, value: string) => {
    const next = { ...formValues, [field]: value };
    setFormValues(next);
    setOrderForm(next);
  };

  if (!isOpen) return null;

  return (
    <>
      <div
        className="fixed inset-0 z-40 bg-black/50"
        aria-hidden
        onClick={() => setCartOpen(null)}
      />
      <div
        className="fixed right-0 top-0 z-50 flex h-full w-full max-w-lg flex-col border-l border-border bg-background shadow-xl transition-transform duration-300 ease-out"
        role="dialog"
        aria-modal="true"
        aria-label="Sepet"
      >
        <div className="flex items-center justify-between border-b border-border px-4 py-3">
          <h2 className="text-lg font-semibold">Sepet</h2>
          <Button
            variant="ghost"
            size="icon"
            onClick={() => setCartOpen(null)}
            aria-label="Kapat"
          >
            <X className="h-5 w-5" />
          </Button>
        </div>

        <div className="flex flex-1 flex-col overflow-hidden">
          {showOrderForm ? (
            <div className="flex flex-1 flex-col overflow-y-auto p-4">
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="mb-2 -ml-2 w-fit"
                onClick={() => setShowOrderForm(false)}
              >
                <ArrowLeft className="h-4 w-4 mr-1" />
                Geri
              </Button>
              <form
                className="flex flex-col gap-3 flex-1"
                onSubmit={(e) => {
                  e.preventDefault();
                  // No-op for now
                }}
              >
                <div className="space-y-2">
                  <label htmlFor="cart-firma" className="text-sm font-medium leading-none">
                    Firma İsmi
                  </label>
                  <Input
                    id="cart-firma"
                    value={formValues.firma}
                    onChange={(e) => handleFormChange("firma", e.target.value)}
                    placeholder="Firma ismi"
                    className="w-full"
                  />
                </div>
                <div className="space-y-2">
                  <label htmlFor="cart-telefon" className="text-sm font-medium leading-none">
                    Telefon
                  </label>
                  <Input
                    id="cart-telefon"
                    type="tel"
                    value={formValues.telefon}
                    onChange={(e) => handleFormChange("telefon", e.target.value)}
                    placeholder="Telefon"
                    className="w-full"
                  />
                </div>
                <div className="space-y-2">
                  <label htmlFor="cart-not" className="text-sm font-medium leading-none">
                    Sipariş Notu
                  </label>
                  <textarea
                    id="cart-not"
                    value={formValues.siparisNotu}
                    onChange={(e) => handleFormChange("siparisNotu", e.target.value)}
                    placeholder="Sipariş notu (isteğe bağlı)"
                    rows={3}
                    className="flex w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                  />
                </div>
                <Button type="submit" className="w-full mt-auto">
                  Sipariş Ver
                </Button>
              </form>
            </div>
          ) : (
            <>
              <div className="flex-1 overflow-y-auto p-4 space-y-4">
                {cartEntries.length === 0 ? (
                  <p className="text-muted-foreground py-8 text-center text-sm">
                    Sepetiniz boş.
                  </p>
                ) : (
                  <>
                    <ul className="space-y-4">
                      {cartEntries.map(([productId, qty]) => {
                        const product = productMap.get(productId);
                        if (!product) return null;
                        return (
                          <li
                            key={productId}
                            className="flex gap-3 rounded-lg border border-border p-3"
                          >
                            <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-md bg-muted">
                              <Image
                                src={product.image ?? "/placeholder.svg"}
                                alt={product.name}
                                fill
                                className="object-contain"
                                sizes="64px"
                              />
                            </div>
                            <div className="min-w-0 flex-1">
                              <p className="truncate text-sm font-medium">
                                {product.name}
                              </p>
                              <p className="text-sm text-muted-foreground">
                                {formatPrice(product.price)}
                              </p>
                              <div className="mt-2 flex items-center gap-1">
                                <Button
                                  type="button"
                                  variant="outline"
                                  size="icon"
                                  className="h-7 w-7"
                                  onClick={() => handleQuantity(productId, -1)}
                                  aria-label="Azalt"
                                >
                                  <Minus className="h-3.5 w-3.5" />
                                </Button>
                                <span className="min-w-6 text-center text-sm tabular-nums">
                                  {qty}
                                </span>
                                <Button
                                  type="button"
                                  variant="outline"
                                  size="icon"
                                  className="h-7 w-7"
                                  onClick={() => handleQuantity(productId, 1)}
                                  aria-label="Artır"
                                >
                                  <Plus className="h-3.5 w-3.5" />
                                </Button>
                                <Button
                                  type="button"
                                  variant="ghost"
                                  size="icon"
                                  className="ml-1 h-7 w-7 text-destructive hover:text-destructive"
                                  onClick={() => handleRemove(productId)}
                                  aria-label="Kaldır"
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                </Button>
                              </div>
                            </div>
                          </li>
                        );
                      })}
                    </ul>
                    <Button
                      variant="outline"
                      size="sm"
                      className="w-full text-destructive hover:bg-destructive/10 hover:text-destructive"
                      onClick={handleClearAll}
                    >
                      Sepeti temizle
                    </Button>
                  </>
                )}
              </div>
              {cartEntries.length > 0 && (
                <div className="shrink-0 border-t border-border bg-background p-4">
                  <Button className="w-full" onClick={handleSiparisVerClick}>
                    Sipariş Ver
                  </Button>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </>
  );
}
