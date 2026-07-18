import { toast } from "sonner";
import { effectiveIoq, snapQuantityDownToIoq } from "@/lib/ioq";

/** Demo clone: ayrı key — localhost'ta Elif sepetiyle karışmasın. */
const CART_STORAGE_KEY = "miss-pepper-kids-cart";
const CART_ORDER_FORM_KEY = "miss-pepper-kids-cart-order-form";

export type Cart = Record<string, number>;

export type OrderForm = {
  firma: string;
  telefon: string;
  email: string;
  adres: string;
  siparisNotu: string;
};

const DEFAULT_ORDER_FORM: OrderForm = {
  firma: "",
  telefon: "",
  email: "",
  adres: "",
  siparisNotu: "",
};

function getOrderFormFromStorage(): OrderForm {
  if (typeof window === "undefined") return DEFAULT_ORDER_FORM;
  try {
    const raw = localStorage.getItem(CART_ORDER_FORM_KEY);
    if (!raw) return DEFAULT_ORDER_FORM;
    const parsed = JSON.parse(raw) as Partial<OrderForm>;
    return {
      firma: typeof parsed.firma === "string" ? parsed.firma : "",
      telefon: typeof parsed.telefon === "string" ? parsed.telefon : "",
      email: typeof parsed.email === "string" ? parsed.email : "",
      adres: typeof parsed.adres === "string" ? parsed.adres : "",
      siparisNotu: typeof parsed.siparisNotu === "string" ? parsed.siparisNotu : "",
    };
  } catch {
    return DEFAULT_ORDER_FORM;
  }
}

export function getOrderForm(): OrderForm {
  return getOrderFormFromStorage();
}

export function setOrderForm(form: Partial<OrderForm>): void {
  if (typeof window === "undefined") return;
  const prev = getOrderFormFromStorage();
  const next: OrderForm = {
    firma: form.firma ?? prev.firma,
    telefon: form.telefon ?? prev.telefon,
    email: form.email ?? prev.email,
    adres: form.adres ?? prev.adres,
    siparisNotu: form.siparisNotu ?? prev.siparisNotu,
  };
  localStorage.setItem(CART_ORDER_FORM_KEY, JSON.stringify(next));
}

export function formatPrice(price: string | null): string {
  if (!price) return "$0.00";
  const numPrice = parseFloat(price);
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(numPrice);
}

function getCartFromStorage(): Cart {
  if (typeof window === "undefined") return {};
  try {
    const raw = localStorage.getItem(CART_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as Cart;
    return typeof parsed === "object" && parsed !== null ? parsed : {};
  } catch {
    return {};
  }
}

function saveCartToStorage(cart: Cart): void {
  if (typeof window === "undefined") return;
  localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cart));
  window.dispatchEvent(new Event("cart-updated"));
}

export function getCart(): Cart {
  return getCartFromStorage();
}

export function getCartQuantity(productId: string): number {
  const cart = getCartFromStorage();
  return cart[productId] ?? 0;
}

export function setCartQuantity(productId: string, quantity: number): void {
  const cart = getCartFromStorage();
  if (quantity <= 0) {
    const { [productId]: _, ...rest } = cart;
    saveCartToStorage(rest);
    return;
  }
  saveCartToStorage({ ...cart, [productId]: quantity });
}

export function addToCart(productId: string, delta: number = 1): number {
  const cart = getCartFromStorage();
  const current = cart[productId] ?? 0;
  const next = Math.max(0, current + delta);
  if (next === 0) {
    const { [productId]: _, ...rest } = cart;
    saveCartToStorage(rest);
    return 0;
  }
  saveCartToStorage({ ...cart, [productId]: next });
  return next;
}

export function clearCart(): void {
  saveCartToStorage({});
}

/** Sepetten DB'de bulunamayan ürün ID'lerini siler (eski/başka proje sepeti). */
export function pruneMissingCartProducts(foundProductIds: string[]): void {
  const found = new Set(foundProductIds);
  const cart = getCartFromStorage();
  let changed = false;
  const next: Cart = {};
  for (const [id, qty] of Object.entries(cart)) {
    if (qty > 0 && found.has(id)) {
      next[id] = qty;
    } else if (qty > 0 && !found.has(id)) {
      changed = true;
    }
  }
  if (changed) {
    saveCartToStorage(next);
  }
}

/** Sepetteki adetleri ürün IOQ katlarına indirir (çekmece açıldığında eski/uyumsuz sepet için). */
export function reconcileCartWithProducts(
  products: { id: string | null; ioq?: number | null }[]
): void {
  const byId = new Map(
    products
      .filter((p): p is typeof p & { id: string } => Boolean(p.id))
      .map((p) => [p.id, p])
  );
  const cart = getCartFromStorage();
  let changed = false;
  const next: Cart = { ...cart };
  for (const pid of Object.keys(next)) {
    const qty = next[pid];
    if (qty <= 0) continue;
    const p = byId.get(pid);
    if (!p) continue;
    const snapped = snapQuantityDownToIoq(qty, p.ioq);
    if (snapped !== qty) {
      changed = true;
      if (snapped <= 0) {
        delete next[pid];
      } else {
        next[pid] = snapped;
      }
    }
  }
  if (changed) {
    saveCartToStorage(next);
  }
}

/**
 * Add to cart (or adjust by delta), update localStorage, and show toast.
 * Returns the new quantity for the product.
 */
export function addToCartWithFeedback(
  productId: string,
  delta: number,
  productName: string
): number {
  const next = addToCart(productId, delta);
  if (next === 0) {
    toast.info("Sepetten çıkarıldı", {
      description: `${productName} sepetten çıkarıldı.`,
    });
  } else if (next === delta) {
    toast.success("Sepete eklendi", {
      description: `${productName} sepete eklendi.`,
    });
  } else {
    toast.success("Adet güncellendi", {
      description: `${productName} – ${next} adet`,
    });
  }
  return next;
}

/**
 * Change quantity by delta (positive or negative), update localStorage, and show toast.
 * Returns the new quantity.
 */
export function changeCartQuantityWithFeedback(
  productId: string,
  delta: number,
  productName: string
): number {
  const current = getCartQuantity(productId);
  const next = Math.max(0, current + delta);
  setCartQuantity(productId, next);
  if (next === 0) {
    toast.info("Sepetten çıkarıldı", {
      description: `${productName} sepetten çıkarıldı.`,
    });
  } else {
    toast.success("Adet güncellendi", {
      description: `${productName} – ${next} adet`,
    });
  }
  return next;
}

/**
 * Set absolute quantity, update localStorage, and show toast when changed.
 */
export function setCartQuantityWithFeedback(
  productId: string,
  quantity: number,
  productName: string,
  ioq: number | null | undefined = 1
): void {
  const prev = getCartQuantity(productId);
  const snapped =
    quantity <= 0 ? 0 : snapQuantityDownToIoq(quantity, effectiveIoq(ioq));
  setCartQuantity(productId, snapped);
  if (snapped === 0 && prev > 0) {
    toast.info("Sepetten çıkarıldı", {
      description: `${productName} sepetten çıkarıldı.`,
    });
  } else if (snapped !== prev && snapped > 0) {
    toast.success("Adet güncellendi", {
      description: `${productName} – ${snapped} adet`,
    });
  }
}
