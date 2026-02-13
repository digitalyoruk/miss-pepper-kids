"use server";

import { createAdminClient } from "@/lib/supabase/admin";
import { getProductsByIds } from "@/lib/actions/products";
import { sendOrderEmails } from "@/lib/email/order";
import { formatPrice } from "@/lib/cart";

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
  const note = input.note?.trim() || null;

  if (!name) {
    return { success: false, error: "Firma ismi gerekli." };
  }
  if (!phone) {
    return { success: false, error: "Telefon gerekli." };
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
    if (product) {
      lineItems.push({
        productId: product.id,
        name: product.name,
        quantity: qty,
        price: formatPrice(product.price),
        image: product.image ?? null,
      });
    }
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
