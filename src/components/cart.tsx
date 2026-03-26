"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Image from "next/image";
import { useQueryState, parseAsStringLiteral } from "nuqs";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  formatPrice,
  getCart,
  getOrderForm,
  setOrderForm,
  clearCart as clearCartStorage,
  reconcileCartWithProducts,
} from "@/lib/cart";
import { getProductsByIds } from "@/lib/actions/products";
import { createOrder } from "@/lib/actions/orders";
import type { Product } from "@/db/schema";
import { QuantityAdjuster } from "@/components/quantity-adjuster";
import { ShoppingCart, X, ArrowLeft, Loader2 } from "lucide-react";
import { toast } from "sonner";

const CART_PARAM = "cart";
const OPEN_VALUE = "open";
const PLACEHOLDER = "/placeholder.svg";

function getCartImageSrc(image: string | null | undefined): string {
  if (image == null || typeof image !== "string") return PLACEHOLDER;
  const t = image.trim();
  return t.length > 0 && (t.startsWith("http") || t.startsWith("/"))
    ? t
    : PLACEHOLDER;
}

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
  const [formValues, setFormValues] = useState({
    firma: "",
    telefon: "",
    email: "",
    adres: "",
    siparisNotu: "",
  });
  const [isSubmitting, setIsSubmitting] = useState(false);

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

  // Only refetch when the set of product IDs in the cart changes, not on quantity-only changes
  const cartProductIds = useMemo(
    () =>
      Object.keys(cart)
        .filter((id) => cart[id] > 0)
        .sort()
        .join(","),
    [cart]
  );

  useEffect(() => {
    if (!cartProductIds) {
      setProducts([]);
      return;
    }
    const ids = cartProductIds.split(",");
    getProductsByIds(ids).then((list) => {
      setProducts(list);
      reconcileCartWithProducts(list);
    });
  }, [cartProductIds]);

  const isOpen = cartOpen === OPEN_VALUE;
  const cartEntries = Object.entries(cart).filter(([, qty]) => qty > 0);
  const productMap = new Map(products.map((p) => [p.id, p]));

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

  const handleClose = () => {
    if (!isSubmitting) setCartOpen(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;
    const addressTrimmed = formValues.adres?.trim() ?? "";
    if (!addressTrimmed) {
      toast.error("Adres gerekli.");
      return;
    }
    const cartSnapshot = getCart();
    const cartFiltered = Object.fromEntries(
      Object.entries(cartSnapshot).filter(([, qty]) => qty > 0)
    );
    if (Object.keys(cartFiltered).length === 0) {
      toast.error("Sepetiniz boş.");
      return;
    }
    setIsSubmitting(true);
    const result = await createOrder({
      name: formValues.firma,
      phone: formValues.telefon,
      email: formValues.email || null,
      address: addressTrimmed,
      note: formValues.siparisNotu || null,
      cart: cartFiltered,
    });
    if (result.success) {
      clearCartStorage();
      refreshCart();
      setFormValues((prev) => ({ ...prev, siparisNotu: "", adres: "" }));
      setOrderForm({ siparisNotu: "", adres: "" });
      setCartOpen(null);
      // Full navigation so redirect is not overridden by nuqs URL update
      window.location.href = "/siparis-basarili";
    } else {
      setIsSubmitting(false);
      toast.error(result.error);
    }
  };

  if (!isOpen) return null;

  return (
    <>
      <div
        className="fixed inset-0 z-40 bg-black/50"
        aria-hidden
        onClick={handleClose}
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
            onClick={handleClose}
            disabled={isSubmitting}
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
                disabled={isSubmitting}
              >
                <ArrowLeft className="h-4 w-4 mr-1" />
                Ürünlere dön
              </Button>
              <form
                className="flex flex-col gap-3 flex-1"
                onSubmit={handleSubmit}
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
                    disabled={isSubmitting}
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
                    disabled={isSubmitting}
                  />
                </div>
                <div className="space-y-2">
                  <label htmlFor="cart-email" className="text-sm font-medium leading-none">
                    E-posta
                  </label>
                  <Input
                    id="cart-email"
                    type="email"
                    value={formValues.email}
                    onChange={(e) => handleFormChange("email", e.target.value)}
                    placeholder="E-posta (isteğe bağlı)"
                    className="w-full"
                    disabled={isSubmitting}
                  />
                </div>
                <div className="space-y-2">
                  <label htmlFor="cart-adres" className="text-sm font-medium leading-none">
                    Adres <span className="text-destructive">*</span>
                  </label>
                  <textarea
                    id="cart-adres"
                    value={formValues.adres}
                    onChange={(e) => handleFormChange("adres", e.target.value)}
                    placeholder="Teslimat adresi (zorunlu)"
                    rows={3}
                    required
                    className="flex w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                    disabled={isSubmitting}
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
                    disabled={isSubmitting}
                  />
                </div>
                <Button type="submit" className="w-full mt-auto" disabled={isSubmitting}>
                  {isSubmitting ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin mr-2" />
                      İşleniyor…
                    </>
                  ) : (
                    "Sipariş Oluştur"
                  )}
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
                        const imageSrc = getCartImageSrc(product.image);
                        return (
                          <li
                            key={productId}
                            className="flex gap-3 rounded-lg border border-border p-3"
                          >
                            <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-md bg-muted">
                              <Image
                                src={imageSrc}
                                alt={product.name}
                                fill
                                className="object-contain"
                                sizes="64px"
                                unoptimized={imageSrc.startsWith("http")}
                              />
                            </div>
                            <div className="min-w-0 flex-1">
                              <p className="truncate text-sm font-medium">
                                {product.name}
                              </p>
                              <p className="text-sm text-muted-foreground">
                                {formatPrice(product.price)}
                              </p>
                              <div className="mt-2">
                                <QuantityAdjuster
                                  productId={productId}
                                  productName={product.name}
                                  quantity={qty}
                                  ioq={product.ioq}
                                  showRemoveButton
                                />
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
                    <div className="rounded-lg border border-border bg-muted/50 p-3 space-y-2 text-sm">
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">Toplam Ürün</span>
                        <span className="font-medium">{cartEntries.length}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">Toplam Adet</span>
                        <span className="font-medium">
                          {cartEntries.reduce((sum, [, qty]) => sum + qty, 0)}
                        </span>
                      </div>
                      <div className="flex justify-between pt-2 border-t border-border">
                        <span className="font-medium">Toplam Fiyat</span>
                        <span className="font-semibold">
                          {formatPrice(
                            String(
                              cartEntries.reduce((sum, [id, qty]) => {
                                const p = productMap.get(id);
                                return sum + (p ? Number(p.price) * qty : 0);
                              }, 0)
                            )
                          )}
                        </span>
                      </div>
                    </div>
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
