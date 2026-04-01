"use client";

import { useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import type { OrderRow } from "@/lib/actions/orders";
import { deleteOrder } from "@/lib/actions/orders";
import { formatPrice } from "@/lib/cart";
import { OrderDetailModal } from "./order-detail-modal";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { FileDown, Trash2 } from "lucide-react";

interface OrdersTableProps {
  orders: OrderRow[];
}

export function OrdersTable({ orders }: OrdersTableProps) {
  const router = useRouter();
  const [selectedRef, setSelectedRef] = useState<string | null>(null);
  const [orderToDelete, setOrderToDelete] = useState<OrderRow | null>(null);
  const [deleting, setDeleting] = useState(false);

  const open = selectedRef !== null;

  const openModal = useCallback((ref: string) => {
    setSelectedRef(ref);
  }, []);

  const closeModal = useCallback(() => {
    setSelectedRef(null);
  }, []);

  const handleDeleteClick = useCallback((e: React.MouseEvent, order: OrderRow) => {
    e.stopPropagation();
    setOrderToDelete(order);
  }, []);

  const closeDeleteDialog = useCallback(() => {
    if (!deleting) setOrderToDelete(null);
  }, [deleting]);

  const handleConfirmDelete = useCallback(async () => {
    if (!orderToDelete) return;
    setDeleting(true);
    const result = await deleteOrder(orderToDelete.id);
    setDeleting(false);
    setOrderToDelete(null);
    if (result.success) {
      router.refresh();
    }
  }, [orderToDelete, router]);

  const formatOrderDate = (date: string) =>
    new Date(date).toLocaleDateString("tr-TR", {
      day: "numeric",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });

  return (
    <>
      {/* Mobile: cards */}
      <div className="md:hidden space-y-3">
        {orders.map((order) => (
          <article
            key={order.id}
            role="button"
            tabIndex={0}
            onClick={() => openModal(order.reference_number)}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                openModal(order.reference_number);
              }
            }}
            className="rounded-lg border border-border bg-card p-4 hover:bg-muted/20 active:bg-muted/30 transition-colors cursor-pointer text-left"
          >
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0 flex-1 space-y-1.5">
                <p className="font-mono font-semibold text-sm truncate">
                  {order.reference_number}
                </p>
                <p className="font-medium truncate">{order.name}</p>
                <p className="text-sm text-muted-foreground">
                  <a
                    href={`tel:${order.phone}`}
                    className="text-primary hover:underline"
                    onClick={(e) => e.stopPropagation()}
                  >
                    {order.phone}
                  </a>
                </p>
                {order.address && (
                  <p className="text-xs text-muted-foreground line-clamp-2">
                    {order.address}
                  </p>
                )}
                <p className="text-xs text-muted-foreground">
                  {formatOrderDate(order.created_at)}
                </p>
              </div>
                <div className="flex shrink-0 flex-col items-end gap-1">
                <div className="flex items-center gap-0.5">
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="h-9 w-9"
                    title="PDF’yi aç"
                    aria-label="PDF’yi aç"
                    asChild
                  >
                    <a
                      href={`/api/panel/orders/${encodeURIComponent(order.reference_number)}/pdf`}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <FileDown className="h-4 w-4" />
                    </a>
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="h-9 w-9 text-destructive hover:text-destructive hover:bg-destructive/10"
                    onClick={(e) => handleDeleteClick(e, order)}
                    title="Siparişi sil"
                    aria-label="Siparişi sil"
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
                <div className="text-right">
                  <p className="text-sm font-medium">{formatPrice(order.total_price)}</p>
                  <p className="text-xs text-muted-foreground">{order.item_count} adet</p>
                </div>
              </div>
            </div>
          </article>
        ))}
      </div>

      {/* Desktop: table */}
      <div className="hidden md:block overflow-x-auto border border-border rounded-lg">
        <table className="w-full text-left">
          <thead>
            <tr className="border-b border-border bg-muted/50">
              <th className="px-4 py-3 font-medium">Referans</th>
              <th className="px-4 py-3 font-medium">Firma / İsim</th>
              <th className="px-4 py-3 font-medium">Telefon</th>
              <th className="px-4 py-3 font-medium">Adres</th>
              <th className="px-4 py-3 font-medium">Tarih</th>
              <th className="px-4 py-3 font-medium text-right">Adet</th>
              <th className="px-4 py-3 font-medium text-right">Toplam</th>
              <th className="px-4 py-3 w-10" aria-label="PDF" />
              <th className="px-4 py-3 w-10" aria-label="Sil" />
            </tr>
          </thead>
          <tbody>
            {orders.map((order) => (
              <tr
                key={order.id}
                role="button"
                tabIndex={0}
                onClick={() => openModal(order.reference_number)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    openModal(order.reference_number);
                  }
                }}
                className="border-b border-border last:border-0 hover:bg-muted/30 transition-colors cursor-pointer"
              >
                <td className="px-4 py-3">
                  <span className="font-mono font-medium">
                    {order.reference_number}
                  </span>
                </td>
                <td className="px-4 py-3">{order.name}</td>
                <td className="px-4 py-3" onClick={(e) => e.stopPropagation()}>
                  <a
                    href={`tel:${order.phone}`}
                    className="text-primary hover:underline"
                  >
                    {order.phone}
                  </a>
                </td>
                <td className="px-4 py-3 text-muted-foreground text-sm max-w-[180px] truncate" title={order.address ?? undefined}>
                  {order.address ?? "—"}
                </td>
                <td className="px-4 py-3 text-muted-foreground text-sm">
                  {formatOrderDate(order.created_at)}
                </td>
                <td className="px-4 py-3 text-right">{order.item_count}</td>
                <td className="px-4 py-3 text-right font-medium">
                  {formatPrice(order.total_price)}
                </td>
                <td className="px-4 py-3" onClick={(e) => e.stopPropagation()}>
                  <Button variant="ghost" size="icon" className="h-9 w-9" title="PDF’yi aç" aria-label="PDF’yi aç" asChild>
                    <a
                      href={`/api/panel/orders/${encodeURIComponent(order.reference_number)}/pdf`}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      <FileDown className="h-4 w-4" />
                    </a>
                  </Button>
                </td>
                <td className="px-4 py-3" onClick={(e) => e.stopPropagation()}>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="h-9 w-9 text-destructive hover:text-destructive hover:bg-destructive/10"
                    onClick={(e) => handleDeleteClick(e, order)}
                    title="Siparişi sil"
                    aria-label="Siparişi sil"
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <OrderDetailModal
        open={open}
        onOpenChange={(o) => !o && closeModal()}
        referenceNumber={selectedRef}
      />

      <Dialog open={!!orderToDelete} onOpenChange={(o) => !o && closeDeleteDialog()}>
        <DialogContent showClose={!deleting} className="max-w-[90vw] w-md">
          <DialogHeader>
            <DialogTitle>Emin misiniz?</DialogTitle>
            <DialogDescription>
              Bu sipariş kalıcı olarak silinecek. Bu işlem geri alınamaz.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="gap-2 sm:gap-0">
            <Button
              type="button"
              variant="outline"
              onClick={closeDeleteDialog}
              disabled={deleting}
            >
              İptal
            </Button>
            <Button
              type="button"
              variant="destructive"
              onClick={handleConfirmDelete}
              disabled={deleting}
            >
              {deleting ? "Siliniyor…" : "Sil"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
