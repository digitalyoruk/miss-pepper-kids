"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import { getOrderWithItems, type OrderDetail } from "@/lib/actions/orders";
import { formatPrice } from "@/lib/cart";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

const PLACEHOLDER = "/placeholder.svg";

function getItemImageSrc(image: string | null | undefined): string {
  if (image == null || typeof image !== "string") return PLACEHOLDER;
  const t = image.trim();
  return t.length > 0 && (t.startsWith("http") || t.startsWith("/"))
    ? t
    : PLACEHOLDER;
}

interface OrderDetailModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  referenceNumber: string | null;
}

export function OrderDetailModal({
  open,
  onOpenChange,
  referenceNumber,
}: OrderDetailModalProps) {
  const [order, setOrder] = useState<OrderDetail | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(false);

  useEffect(() => {
    if (!open || !referenceNumber) {
      setOrder(null);
      setError(false);
      return;
    }
    setLoading(true);
    setError(false);
    getOrderWithItems(referenceNumber)
      .then((data) => {
        setOrder(data);
        if (!data) setError(true);
      })
      .catch(() => setError(true))
      .finally(() => setLoading(false));
  }, [open, referenceNumber]);

  const createdAtFormatted =
    order?.created_at &&
    new Date(order.created_at).toLocaleDateString("tr-TR", {
      day: "numeric",
      month: "long",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="verflow-hidden flex flex-col p-0 gap-0 h-screen max-h-screen md:h-auto md:max-h-[90vh]">
        <DialogHeader className="px-6 pt-6 pb-4 shrink-0 border-b border-border">
          <DialogTitle>Sipariş detayları</DialogTitle>
        </DialogHeader>
        <div className="overflow-y-auto p-6 flex-1 min-h-0">
          {loading && (
            <div className="py-12 text-center text-muted-foreground">
              Yükleniyor…
            </div>
          )}
          {error && !loading && (
            <div className="py-12 text-center text-destructive">
              Sipariş yüklenemedi.
            </div>
          )}
          {order && !loading && (
            <div className="space-y-4">
              <div className="rounded-lg border border-border bg-muted/30 p-4 space-y-3 text-sm">
                <p>
                  <span className="text-muted-foreground font-medium">
                    Referans no:
                  </span>{" "}
                  <span className="font-mono font-semibold">
                    {order.reference_number}
                  </span>
                </p>
                <p>
                  <span className="text-muted-foreground font-medium">
                    Firma / İsim:
                  </span>{" "}
                  {order.name}
                </p>
                <p>
                  <span className="text-muted-foreground font-medium">
                    Telefon:
                  </span>{" "}
                  <a
                    href={`tel:${order.phone}`}
                    className="text-primary hover:underline"
                  >
                    {order.phone}
                  </a>
                </p>
                {order.email && (
                  <p>
                    <span className="text-muted-foreground font-medium">
                      E-posta:
                    </span>{" "}
                    {order.email}
                  </p>
                )}
                {order.address && (
                  <p>
                    <span className="text-muted-foreground font-medium">
                      Adres:
                    </span>{" "}
                    <span className="whitespace-pre-wrap">{order.address}</span>
                  </p>
                )}
                {order.note && (
                  <p>
                    <span className="text-muted-foreground font-medium">
                      Not:
                    </span>{" "}
                    {order.note}
                  </p>
                )}
                <p>
                  <span className="text-muted-foreground font-medium">
                    Tarih:
                  </span>{" "}
                  {createdAtFormatted}
                </p>
              </div>

              <div className="rounded-lg border border-border bg-muted/30 p-3 space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Toplam Ürün</span>
                  <span className="font-medium">{order.items.length}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Toplam Adet</span>
                  <span className="font-medium">{order.totalQuantity}</span>
                </div>
                <div className="flex justify-between pt-2 border-t border-border">
                  <span className="font-medium">Toplam Fiyat</span>
                  <span className="font-semibold">
                    {formatPrice(String(order.totalPrice))}
                  </span>
                </div>
              </div>

              {order.items.length > 0 && (
                <div className="rounded-lg border border-border bg-muted/30 p-4">
                  <h3 className="font-semibold mb-3">Siparişteki ürünler</h3>
                  <ul className="space-y-3">
                    {order.items.map((item) => {
                      const imageSrc = getItemImageSrc(item.image);
                      return (
                      <li
                        key={item.id}
                        className="flex gap-3 py-2 border-b border-border last:border-0 last:pb-0"
                      >
                        <div className="relative w-14 h-14 shrink-0 rounded-md overflow-hidden bg-muted">
                          <Image
                            src={imageSrc}
                            alt={item.name}
                            fill
                            className="object-cover"
                            sizes="56px"
                            unoptimized={imageSrc.startsWith("http")}
                          />
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="font-medium text-sm">{item.name}</p>
                          <p className="text-xs text-muted-foreground">
                            {item.quantity} adet · {formatPrice(item.price)}
                          </p>
                        </div>
                      </li>
                    );
                    })}
                  </ul>
                </div>
              )}
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
