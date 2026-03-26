"use server";

import { createAdminClient } from "@/lib/supabase/admin";
import { getProductsByIds } from "@/lib/actions/products";
import { sendOrderEmails } from "@/lib/email/order";
import { formatPrice } from "@/lib/cart";
import { effectiveIoq, snapQuantityDownToIoq } from "@/lib/ioq";

const REF_CHARS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
const REF_LENGTH = 6;
const MAX_REF_RETRIES = 10;

function generateReference(): string {
  let s = "";
  for (let i = 0; i < REF_LENGTH; i++) {
    s += REF_CHARS[Math.floor(Math.random() * REF_CHARS.length)];
  }
  return s;
}

export type CreateOrderInput = {
  name: string;
  phone: string;
  email: string | null;
  address: string | null;
  note: string | null;
  cart: Record<string, number>;
};

export type CreateOrderResult =
  | { success: true; referenceNumber: string }
  | { success: false; error: string };

export async function createOrder(input: CreateOrderInput): Promise<CreateOrderResult> {
  const name = (input.name ?? "").trim();
  const phone = (input.phone ?? "").trim();
  const email = input.email?.trim() || null;
  const address = (input.address ?? "").trim() || null;
  const note = input.note?.trim() || null;

  if (!name) {
    return { success: false, error: "Firma ismi gerekli." };
  }
  if (!phone) {
    return { success: false, error: "Telefon gerekli." };
  }
  // Address is required when placing order from cart
  if (!address) {
    return { success: false, error: "Adres gerekli." };
  }

  const cartEntries = Object.entries(input.cart).filter(([, qty]) => qty > 0);
  if (cartEntries.length === 0) {
    return { success: false, error: "Sepetiniz boş." };
  }

  const productIds = cartEntries.map(([id]) => id);
  const products = await getProductsByIds(productIds);
  const productMap = new Map(products.map((p) => [p.id, p]));

  const lineItems: { productId: string; name: string; quantity: number; price: string; image: string | null }[] = [];
  for (const [productId, qty] of cartEntries) {
    const product = productMap.get(productId);
    if (!product) continue;
    const quantity = snapQuantityDownToIoq(qty, product.ioq);
    if (quantity <= 0) continue;
    lineItems.push({
      productId: product.id,
      name: product.name,
      quantity,
      price: formatPrice(product.price),
      image: product.image ?? null,
    });
  }

  if (lineItems.length === 0) {
    return { success: false, error: "Sepette geçerli ürün bulunamadı." };
  }

  const supabase = createAdminClient();

  let referenceNumber = generateReference();
  for (let attempt = 0; attempt < MAX_REF_RETRIES; attempt++) {
    const { data: existing } = await supabase
      .from("order")
      .select("id")
      .eq("reference_number", referenceNumber)
      .limit(1)
      .maybeSingle();
    if (!existing) break;
    if (attempt === MAX_REF_RETRIES - 1) {
      return { success: false, error: "Referans numarası oluşturulamadı. Lütfen tekrar deneyin." };
    }
    referenceNumber = generateReference();
  }

  const { data: insertedOrder, error: insertError } = await supabase
    .from("order")
    .insert({
      reference_number: referenceNumber,
      name,
      phone,
      email: email || null,
      address: address || null,
      note: note || null,
    })
    .select("id")
    .single();

  if (insertError || !insertedOrder) {
    console.error("Store order insert error:", insertError);
    return { success: false, error: "Sipariş kaydedilemedi. Lütfen tekrar deneyin." };
  }

  const productPriceMap = new Map(products.map((p) => [p.id, p.price]));
  const orderItemsRows = lineItems.map((item) => ({
    order_id: insertedOrder.id,
    product_id: item.productId,
    name: item.name,
    price: productPriceMap.get(item.productId) ?? "0",
    image: item.image,
    quantity: String(item.quantity),
  }));

  const { error: itemsError } = await supabase.from("order_item").insert(orderItemsRows);

  if (itemsError) {
    console.error("Store order_item insert error:", itemsError);
    return { success: false, error: "Sipariş kalemleri kaydedilemedi. Lütfen tekrar deneyin." };
  }

  const totalQuantity = lineItems.reduce((sum, i) => sum + i.quantity, 0);
  const totalPriceNum = lineItems.reduce(
    (sum, i) => sum + Number(productPriceMap.get(i.productId) ?? 0) * i.quantity,
    0
  );

  await sendOrderEmails({
    referenceNumber,
    name,
    phone,
    email,
    address,
    note,
    lineItems: lineItems.map(({ name, quantity, price, image }) => ({ name, quantity, price, image })),
    totals: {
      totalProductCount: lineItems.length,
      totalQuantity,
      totalFormatted: formatPrice(String(totalPriceNum)),
    },
  });

  return { success: true, referenceNumber };
}

// Normalize Turkish characters for search (so "sipariş" and "siparis" both match)
function normalizeTurkishForSearch(s: string): string {
  const map: Record<string, string> = {
    ı: "i",
    İ: "i",
    I: "i",
    ş: "s",
    Ş: "s",
    ğ: "g",
    Ğ: "g",
    ü: "u",
    Ü: "u",
    ö: "o",
    Ö: "o",
    ç: "c",
    Ç: "c",
  };
  return s
    .split("")
    .map((c) => map[c] ?? c)
    .join("")
    .toLowerCase();
}

export type OrderRow = {
  id: string;
  reference_number: string;
  name: string;
  phone: string;
  email: string | null;
  address: string | null;
  note: string | null;
  created_at: string;
  item_count: number;
  total_price: string;
};

const DEFAULT_PAGE_SIZE = 15;

export async function getOrdersList(params: {
  page?: number;
  pageSize?: number;
  q?: string;
}): Promise<{ orders: OrderRow[]; totalCount: number; page: number; pageSize: number }> {
  const page = Math.max(1, params.page ?? 1);
  const pageSize = Math.min(50, Math.max(5, params.pageSize ?? DEFAULT_PAGE_SIZE));
  const q = (params.q ?? "").trim();
  const supabase = createAdminClient();

  const orderQuery = supabase
    .from("order")
    .select("id, reference_number, name, phone, email, address, note, created_at", { count: "exact" })
    .order("created_at", { ascending: false });

  if (q) {
    const normalized = normalizeTurkishForSearch(q);
    const raw = q.toLowerCase().replace(/,/g, " ");
    const safeRaw = raw.replace(/%/g, "\\%");
    const safeNorm = normalized.replace(/,/g, " ").replace(/%/g, "\\%");
    const patternRaw = `%${safeRaw}%`;
    const patternNorm = `%${safeNorm}%`;
    orderQuery.or(
      `name.ilike.${patternRaw},reference_number.ilike.${patternRaw},phone.ilike.${patternRaw},email.ilike.${patternRaw},address.ilike.${patternRaw},note.ilike.${patternRaw},name.ilike.${patternNorm},reference_number.ilike.${patternNorm},phone.ilike.${patternNorm},email.ilike.${patternNorm},address.ilike.${patternNorm},note.ilike.${patternNorm}`
    );
  }

  const from = (page - 1) * pageSize;
  const { data: orders, count: totalCount, error } = await orderQuery.range(from, from + pageSize - 1);

  if (error) {
    console.error("getOrdersList error:", error);
    return { orders: [], totalCount: 0, page, pageSize };
  }

  const list = orders ?? [];
  if (list.length === 0) {
    return { orders: [], totalCount: totalCount ?? 0, page, pageSize };
  }

  const orderIds = list.map((o) => o.id);
  const { data: items } = await supabase
    .from("order_item")
    .select("order_id, price, quantity")
    .in("order_id", orderIds);

  const byOrder = new Map<string, { count: number; total: number }>();
  for (const o of list) {
    byOrder.set(o.id, { count: 0, total: 0 });
  }
  for (const item of items ?? []) {
    const cur = byOrder.get(item.order_id);
    if (cur) {
      cur.count += Number(item.quantity) ?? 0;
      cur.total += Number(item.price) * (Number(item.quantity) || 0);
    }
  }

  const ordersWithTotals: OrderRow[] = list.map((o) => {
    const agg = byOrder.get(o.id) ?? { count: 0, total: 0 };
    return {
      id: o.id,
      reference_number: o.reference_number,
      name: o.name,
      phone: o.phone,
      email: o.email ?? null,
      address: o.address ?? null,
      note: o.note ?? null,
      created_at: o.created_at,
      item_count: agg.count,
      total_price: String(agg.total),
    };
  });

  return {
    orders: ordersWithTotals,
    totalCount: totalCount ?? 0,
    page,
    pageSize,
  };
}

export type OrderItemDetail = {
  id: string;
  name: string;
  price: string;
  image: string | null;
  quantity: string;
  /** Ürün hâlâ bağlıysa sepetteki gibi adet artış adımı; yoksa 1. */
  ioq: number;
};

export type OrderDetail = {
  id: string;
  reference_number: string;
  name: string;
  phone: string;
  email: string | null;
  address: string | null;
  note: string | null;
  created_at: string;
  items: OrderItemDetail[];
  totalQuantity: number;
  totalPrice: number;
};

export async function getOrderWithItems(
  referenceNumber: string
): Promise<OrderDetail | null> {
  const ref = referenceNumber?.trim();
  if (!ref) return null;
  const supabase = createAdminClient();

  const { data: order, error } = await supabase
    .from("order")
    .select("id, reference_number, name, phone, email, address, note, created_at")
    .eq("reference_number", ref)
    .limit(1)
    .maybeSingle();

  if (error || !order) return null;

  const { data: itemsData } = await supabase
    .from("order_item")
    .select("id, name, price, image, quantity, product_id")
    .eq("order_id", order.id)
    .order("id", { ascending: true });

  const rawItems = itemsData ?? [];
  const productIds = [
    ...new Set(
      rawItems
        .map((row: { product_id?: string | null }) => row.product_id)
        .filter((id): id is string => Boolean(id))
    ),
  ];
  const products = productIds.length > 0 ? await getProductsByIds(productIds) : [];
  const ioqByProductId = new Map(products.map((p) => [p.id, effectiveIoq(p.ioq)]));

  const items: OrderItemDetail[] = rawItems.map(
    (row: {
      id: string;
      name: string;
      price: string;
      image: string | null;
      quantity: string;
      product_id?: string | null;
    }) => ({
      id: row.id,
      name: row.name,
      price: row.price,
      image: row.image ?? null,
      quantity: row.quantity,
      ioq: row.product_id ? (ioqByProductId.get(row.product_id) ?? 1) : 1,
    })
  );
  const totalQuantity = items.reduce((sum, i) => sum + Number(i.quantity), 0);
  const totalPrice = items.reduce(
    (sum, i) => sum + Number(i.price) * Number(i.quantity),
    0
  );

  return {
    id: order.id,
    reference_number: order.reference_number,
    name: order.name,
    phone: order.phone,
    email: order.email ?? null,
    address: order.address ?? null,
    note: order.note ?? null,
    created_at: order.created_at,
    items,
    totalQuantity,
    totalPrice,
  };
}

export type DeleteOrderResult = { success: true } | { success: false; error: string };

export async function deleteOrder(orderId: string): Promise<DeleteOrderResult> {
  const id = orderId?.trim();
  if (!id) return { success: false, error: "Geçersiz sipariş." };
  const supabase = createAdminClient();

  const { error: itemsError } = await supabase
    .from("order_item")
    .delete()
    .eq("order_id", id);

  if (itemsError) {
    console.error("deleteOrder order_item error:", itemsError);
    return { success: false, error: "Sipariş kalemleri silinemedi." };
  }

  const { error: orderError } = await supabase.from("order").delete().eq("id", id);

  if (orderError) {
    console.error("deleteOrder order error:", orderError);
    return { success: false, error: "Sipariş silinemedi." };
  }

  return { success: true };
}

export type OrderMutationResult = { success: true } | { success: false; error: string };

function parsePriceInput(s: string): number | null {
  const t = s.trim().replace(/\s/g, "").replace(",", ".");
  if (t === "") return null;
  const n = Number(t);
  if (!Number.isFinite(n) || n < 0) return null;
  return n;
}

function parseQuantityInput(s: string): number | null {
  const t = s.trim().replace(/\s/g, "").replace(",", ".");
  if (t === "") return null;
  const n = Number(t);
  if (!Number.isFinite(n)) return null;
  return n;
}

export async function updateOrderNote(
  orderId: string,
  note: string | null
): Promise<OrderMutationResult> {
  const id = orderId?.trim();
  if (!id) return { success: false, error: "Geçersiz sipariş." };
  const normalized = (note ?? "").trim();
  const supabase = createAdminClient();
  const { error } = await supabase
    .from("order")
    .update({ note: normalized.length > 0 ? normalized : null })
    .eq("id", id);
  if (error) {
    console.error("updateOrderNote error:", error);
    return { success: false, error: "Not kaydedilemedi." };
  }
  return { success: true };
}

export async function deleteOrderItem(
  orderId: string,
  orderItemId: string
): Promise<OrderMutationResult> {
  const oid = orderId?.trim();
  const iid = orderItemId?.trim();
  if (!oid || !iid) return { success: false, error: "Geçersiz kalem." };
  const supabase = createAdminClient();
  const { data: existing } = await supabase
    .from("order_item")
    .select("id")
    .eq("id", iid)
    .eq("order_id", oid)
    .maybeSingle();
  if (!existing) return { success: false, error: "Satır bulunamadı." };
  const { error } = await supabase.from("order_item").delete().eq("id", iid).eq("order_id", oid);
  if (error) {
    console.error("deleteOrderItem error:", error);
    return { success: false, error: "Ürün satırı silinemedi." };
  }
  return { success: true };
}

export type AdjustOrderItemQuantityResult =
  | { success: true; removed: boolean }
  | { success: false; error: string };

export async function adjustOrderItemQuantity(
  orderId: string,
  orderItemId: string,
  direction: "up" | "down"
): Promise<AdjustOrderItemQuantityResult> {
  const oid = orderId?.trim();
  const iid = orderItemId?.trim();
  if (!oid || !iid) return { success: false, error: "Geçersiz kalem." };
  const supabase = createAdminClient();

  const { data: row, error: fetchError } = await supabase
    .from("order_item")
    .select("id, quantity, product_id")
    .eq("id", iid)
    .eq("order_id", oid)
    .maybeSingle();

  if (fetchError || !row) {
    return { success: false, error: "Satır bulunamadı." };
  }

  const current = Number(row.quantity);
  if (!Number.isFinite(current) || current <= 0) {
    return { success: false, error: "Geçersiz adet." };
  }

  let step = 1;
  if (row.product_id) {
    const [product] = await getProductsByIds([row.product_id]);
    step = product ? effectiveIoq(product.ioq) : 1;
  }

  const delta = direction === "up" ? step : -step;
  const next = current + delta;

  if (direction === "down" && next <= 0) {
    const { error: delError } = await supabase
      .from("order_item")
      .delete()
      .eq("id", iid)
      .eq("order_id", oid);
    if (delError) {
      console.error("adjustOrderItemQuantity delete error:", delError);
      return { success: false, error: "Satır silinemedi." };
    }
    return { success: true, removed: true };
  }

  if (next <= 0) {
    return { success: false, error: "Adet geçersiz." };
  }

  const { error: updateError } = await supabase
    .from("order_item")
    .update({ quantity: String(next) })
    .eq("id", iid)
    .eq("order_id", oid);

  if (updateError) {
    console.error("adjustOrderItemQuantity update error:", updateError);
    return { success: false, error: "Adet güncellenemedi." };
  }
  return { success: true, removed: false };
}

export type SetOrderItemQuantityResult =
  | { success: true; removed: boolean }
  | { success: false; error: string };

/** Panel: elle girilen adet (IOQ yuvarlaması yok; 0 veya negatifse satır silinir). */
export async function setOrderItemQuantity(
  orderId: string,
  orderItemId: string,
  quantityInput: string
): Promise<SetOrderItemQuantityResult> {
  const oid = orderId?.trim();
  const iid = orderItemId?.trim();
  if (!oid || !iid) return { success: false, error: "Geçersiz kalem." };
  const parsed = parseQuantityInput(quantityInput);
  if (parsed === null) return { success: false, error: "Geçersiz adet." };

  const supabase = createAdminClient();
  const { data: row, error: fetchError } = await supabase
    .from("order_item")
    .select("id")
    .eq("id", iid)
    .eq("order_id", oid)
    .maybeSingle();

  if (fetchError || !row) {
    return { success: false, error: "Satır bulunamadı." };
  }

  if (parsed <= 0) {
    const { error: delError } = await supabase
      .from("order_item")
      .delete()
      .eq("id", iid)
      .eq("order_id", oid);
    if (delError) {
      console.error("setOrderItemQuantity delete error:", delError);
      return { success: false, error: "Satır silinemedi." };
    }
    return { success: true, removed: true };
  }

  const qtyStr = String(Math.floor(parsed));
  if (Number(qtyStr) <= 0) {
    return { success: false, error: "Adet en az 1 olmalı." };
  }

  const { error: updateError } = await supabase
    .from("order_item")
    .update({ quantity: qtyStr })
    .eq("id", iid)
    .eq("order_id", oid);

  if (updateError) {
    console.error("setOrderItemQuantity update error:", updateError);
    return { success: false, error: "Adet güncellenemedi." };
  }
  return { success: true, removed: false };
}

export async function setOrderItemPrice(
  orderId: string,
  orderItemId: string,
  priceInput: string
): Promise<OrderMutationResult> {
  const oid = orderId?.trim();
  const iid = orderItemId?.trim();
  if (!oid || !iid) return { success: false, error: "Geçersiz kalem." };
  const parsed = parsePriceInput(priceInput);
  if (parsed === null) return { success: false, error: "Geçersiz fiyat." };
  const supabase = createAdminClient();
  const { error } = await supabase
    .from("order_item")
    .update({ price: String(parsed) })
    .eq("id", iid)
    .eq("order_id", oid);
  if (error) {
    console.error("setOrderItemPrice error:", error);
    return { success: false, error: "Fiyat güncellenemedi." };
  }
  return { success: true };
}
