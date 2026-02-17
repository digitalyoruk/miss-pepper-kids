import { createClient } from "@/lib/supabase/server";
import { notFound } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import { Button } from "@/components/ui/button";
import { formatPrice } from "@/lib/cart";

interface SiparisPageProps {
  searchParams: Promise<{ ref?: string }>;
}

export default async function SiparisPage({ searchParams }: SiparisPageProps) {
  const { ref: refParam } = await searchParams;
  if (!refParam?.trim()) {
    notFound();
  }

  const supabase = await createClient();
  const { data: order, error } = await supabase
    .from("order")
    .select("id, reference_number, name, phone, email, address, note, created_at")
    .eq("reference_number", refParam.trim())
    .limit(1)
    .maybeSingle();

  if (error || !order) {
    notFound();
  }

  const { data: itemsData } = await supabase
    .from("order_item")
    .select("id, name, price, image, quantity")
    .eq("order_id", order.id)
    .order("id", { ascending: true });

  const items = itemsData ?? [];

  function getItemImageSrc(image: string | null | undefined): string {
    if (image == null || typeof image !== "string") return "/placeholder.svg";
    const t = image.trim();
    return t.length > 0 && (t.startsWith("http") || t.startsWith("/"))
      ? t
      : "/placeholder.svg";
  }

  const totalQuantity = items.reduce((sum, i) => sum + Number(i.quantity), 0);
  const totalPrice = items.reduce(
    (sum, i) => sum + Number(i.price) * Number(i.quantity),
    0
  );

  const d = new Date(order.created_at);
  const dateStr = d.toLocaleDateString("tr-TR", { dateStyle: "long" });
  const timeStr = d.toLocaleTimeString("tr-TR", {
    hour: "2-digit",
    minute: "2-digit",
  });
  const createdAtFormatted = `${dateStr}, ${timeStr}`;

  return (
    <div className="container mx-auto px-4 py-12 max-w-2xl">
      <h1 className="text-2xl font-bold mb-6">Sipariş detayları</h1>
      <div className="rounded-lg border border-border bg-card p-6 space-y-4">
        <p>
          <span className="text-muted-foreground font-medium">Referans no:</span>{" "}
          <span className="font-mono font-semibold">{order.reference_number}</span>
        </p>
        <p>
          <span className="text-muted-foreground font-medium">Firma / İsim:</span>{" "}
          {order.name}
        </p>
        <p>
          <span className="text-muted-foreground font-medium">Telefon:</span>{" "}
          {order.phone}
        </p>
        {order.email && (
          <p>
            <span className="text-muted-foreground font-medium">E-posta:</span>{" "}
            {order.email}
          </p>
        )}
        {order.address && (
          <p>
            <span className="text-muted-foreground font-medium">Adres:</span>{" "}
            <span className="whitespace-pre-wrap">{order.address}</span>
          </p>
        )}
        {order.note && (
          <p>
            <span className="text-muted-foreground font-medium">Not:</span>{" "}
            {order.note}
          </p>
        )}
        <p>
          <span className="text-muted-foreground font-medium">Tarih:</span>{" "}
          {createdAtFormatted}
        </p>
      </div>

      {items.length > 0 && (
        <div className="rounded-lg border border-border bg-card p-6 mt-6">
          <h2 className="text-lg font-semibold mb-4">Siparişteki ürünler</h2>
          <ul className="space-y-4">
            {items.map((item) => {
              const imageSrc = getItemImageSrc(item.image);
              return (
              <li
                key={item.id}
                className="flex gap-4 py-3 border-b border-border last:border-0 last:pb-0"
              >
                <div className="relative w-16 h-16 shrink-0 rounded-md overflow-hidden bg-muted">
                  <Image
                    src={imageSrc}
                    alt={item.name}
                    fill
                    className="object-cover"
                    sizes="64px"
                    unoptimized={imageSrc.startsWith("http")}
                  />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="font-medium text-foreground">{item.name}</p>
                  <p className="text-sm text-muted-foreground">
                    {item.quantity} adet · {formatPrice(item.price)}
                  </p>
                </div>
              </li>
            );
            })}
          </ul>
        </div>
      )}

      <div className="rounded-lg border border-border bg-card p-3 space-y-2 text-sm mt-4">
        <div className="flex justify-between">
          <span className="text-muted-foreground">Toplam Ürün</span>
          <span className="font-medium">{items?.length}</span>
        </div>
        <div className="flex justify-between">
          <span className="text-muted-foreground">Toplam Adet</span>
          <span className="font-medium">{totalQuantity ?? 0}</span>
        </div>
        <div className="flex justify-between pt-2 border-t border-border">
          <span className="font-medium">Toplam Fiyat</span>
          <span className="font-semibold">{formatPrice(String(totalPrice ?? 0))}</span>
        </div>
      </div>

      <div className="mt-8">
        <Button asChild variant="outline">
          <Link href="/">Ana sayfaya dön</Link>
        </Button>
      </div>
    </div>
  );
}
