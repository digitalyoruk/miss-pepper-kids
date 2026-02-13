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
import { Trash2 } from "lucide-react";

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

  return (
    <>
      <div className="overflow-x-auto">
        <table className="w-full text-left">
          <thead>
            <tr className="border-b border-border bg-muted/50">
              <th className="px-4 py-3 font-medium">Referans</th>
              <th className="px-4 py-3 font-medium">Firma / İsim</th>
              <th className="px-4 py-3 font-medium">Telefon</th>
              <th className="px-4 py-3 font-medium hidden sm:table-cell">
                Tarih
              </th>
              <th className="px-4 py-3 font-medium text-right">Adet</th>
              <th className="px-4 py-3 font-medium text-right">Toplam</th>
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
                <td className="px-4 py-3 hidden sm:table-cell text-muted-foreground text-sm">
                  {new Date(order.created_at).toLocaleDateString("tr-TR", {
                    day: "numeric",
                    month: "short",
                    year: "numeric",
                    hour: "2-digit",
                    minute: "2-digit",
                  })}
                </td>
                <td className="px-4 py-3 text-right">{order.item_count}</td>
                <td className="px-4 py-3 text-right font-medium">
                  {formatPrice(order.total_price)}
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
        <DialogContent showClose={!deleting}>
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
