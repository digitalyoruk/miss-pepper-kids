import { toast } from "sonner";

const CART_STORAGE_KEY = "elifisegitimi-cart";
const CART_ORDER_FORM_KEY = "elifisegitimi-cart-order-form";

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
  if (!price) return "₺0,00";
  const numPrice = parseFloat(price);
  return new Intl.NumberFormat("tr-TR", {
    style: "currency",
    currency: "TRY",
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
  productName: string
): void {
  const prev = getCartQuantity(productId);
  setCartQuantity(productId, quantity);
  if (quantity === 0 && prev > 0) {
    toast.info("Sepetten çıkarıldı", {
      description: `${productName} sepetten çıkarıldı.`,
    });
  } else if (quantity !== prev && quantity > 0) {
    toast.success("Adet güncellendi", {
      description: `${productName} – ${quantity} adet`,
    });
  }
}
