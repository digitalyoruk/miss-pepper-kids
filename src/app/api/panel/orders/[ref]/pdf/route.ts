import { NextResponse } from "next/server";
import { getOrderWithItems } from "@/lib/actions/orders";
import { renderOrderPdfBuffer } from "@/lib/pdf/render-order-pdf";
import { createClient } from "@/lib/supabase/server";

export const runtime = "nodejs";

export async function GET(
  request: Request,
  context: { params: Promise<{ ref: string }> }
) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json({ error: "Yetkisiz" }, { status: 401 });
  }

  const { ref } = await context.params;
  const reference = decodeURIComponent(ref ?? "").trim();
  if (!reference) {
    return NextResponse.json({ error: "Geçersiz referans" }, { status: 400 });
  }

  const order = await getOrderWithItems(reference);
  if (!order) {
    return NextResponse.json({ error: "Sipariş bulunamadı" }, { status: 404 });
  }

  const origin = new URL(request.url).origin;
  const buffer = await renderOrderPdfBuffer(order, origin);

  const safeName = `siparis-${order.reference_number.replace(/[^\w.-]+/g, "_")}.pdf`;

  return new NextResponse(Buffer.from(buffer), {
    status: 200,
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `inline; filename="${safeName}"; filename*=UTF-8''${encodeURIComponent(safeName)}`,
      "Cache-Control": "private, no-store",
    },
  });
}
