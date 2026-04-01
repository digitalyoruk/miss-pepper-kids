"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import {
  getOrderWithItems,
  type OrderDetail,
  type OrderItemDetail,
  updateOrderNote,
  deleteOrderItem,
  setOrderItemQuantity,
  setOrderItemPrice,
} from "@/lib/actions/orders";
import { formatPrice } from "@/lib/cart";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { FileDown, Loader2, Minus, Plus, Trash2 } from "lucide-react";

const PLACEHOLDER = "/placeholder.svg";

function getItemImageSrc(image: string | null | undefined): string {
  if (image == null || typeof image !== "string") return PLACEHOLDER;
  const t = image.trim();
  return t.length > 0 && (t.startsWith("http") || t.startsWith("/"))
    ? t
    : PLACEHOLDER;
}

function priceInputFromStored(p: string): string {
  const n = Number(p);
  if (!Number.isFinite(n)) return "";
  return String(n);
}

function parseQtyLocal(s: string): number | null {
  const t = s.trim().replace(/\s/g, "").replace(",", ".");
  if (t === "") return null;
  const n = Number(t);
  return Number.isFinite(n) ? n : null;
}

function parsePriceLocal(s: string): number | null {
  const t = s.trim().replace(/\s/g, "").replace(",", ".");
  if (t === "") return null;
  const n = Number(t);
  if (!Number.isFinite(n) || n < 0) return null;
  return n;
}

function qtyFieldDirty(raw: string, serverQty: string): boolean {
  const trimmed = raw.trim();
  const serv = Math.floor(Number(serverQty));
  if (!Number.isFinite(serv)) return trimmed !== "";
  if (trimmed === "") return serv > 0;
  const parsed = parseQtyLocal(raw);
  if (parsed === null) return true;
  if (parsed <= 0) return serv > 0;
  return Math.floor(parsed) !== serv;
}

function priceFieldDirty(raw: string, serverPrice: string): boolean {
  const parsed = parsePriceLocal(raw);
  const serv = Number(serverPrice);
  if (!Number.isFinite(serv)) return raw.trim() !== "";
  if (parsed === null) return raw.trim() !== "";
  return Math.abs(parsed - serv) > 1e-6;
}

/** Kayıtlı değer + taslak alanlardan anlık satır tutarı (önizleme). */
function previewLineTotal(
  item: { quantity: string; price: string },
  qIn: string | undefined,
  pIn: string | undefined
): number {
  const pq = parseQtyLocal(qIn ?? "");
  const q =
    pq !== null && pq > 0
      ? Math.floor(pq)
      : Math.floor(Number(item.quantity)) || 0;
  const pp = parsePriceLocal(pIn ?? "");
  const p = pp !== null ? pp : Number(item.price);
  if (!Number.isFinite(q) || !Number.isFinite(p)) return 0;
  return q * p;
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
  const router = useRouter();
  const [order, setOrder] = useState<OrderDetail | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(false);
  const [noteDraft, setNoteDraft] = useState("");
  const [qtyInputs, setQtyInputs] = useState<Record<string, string>>({});
  const [priceInputs, setPriceInputs] = useState<Record<string, string>>({});
  const [pendingDeleteIds, setPendingDeleteIds] = useState<Set<string>>(
    () => new Set()
  );
  const [savingAll, setSavingAll] = useState(false);
  const [itemToDelete, setItemToDelete] = useState<{
    id: string;
    name: string;
  } | null>(null);

  const loadOrder = useCallback(async () => {
    if (!referenceNumber) return null;
    return getOrderWithItems(referenceNumber);
  }, [referenceNumber]);

  const syncDraftsFromOrder = useCallback((data: OrderDetail) => {
    setNoteDraft(data.note ?? "");
    setPendingDeleteIds(new Set());
    setQtyInputs(
      Object.fromEntries(
        data.items.map((i) => [
          i.id,
          String(Number.isFinite(Number(i.quantity)) ? Number(i.quantity) : i.quantity),
        ])
      )
    );
    setPriceInputs(
      Object.fromEntries(
        data.items.map((i) => [i.id, priceInputFromStored(i.price)])
      )
    );
  }, []);

  useEffect(() => {
    if (!open || !referenceNumber) {
      setOrder(null);
      setError(false);
      setNoteDraft("");
      setQtyInputs({});
      setPriceInputs({});
      setPendingDeleteIds(new Set());
      return;
    }
    setLoading(true);
    setError(false);
    loadOrder()
      .then((data) => {
        setOrder(data);
        if (!data) setError(true);
        else syncDraftsFromOrder(data);
      })
      .catch(() => setError(true))
      .finally(() => setLoading(false));
  }, [open, referenceNumber, loadOrder, syncDraftsFromOrder]);

  const refreshAfterMutation = useCallback(async () => {
    const data = await loadOrder();
    setOrder(data);
    if (data) syncDraftsFromOrder(data);
    router.refresh();
  }, [loadOrder, router, syncDraftsFromOrder]);

  const noteDirty = useMemo(() => {
    if (!order) return false;
    return (order.note ?? "").trim() !== noteDraft.trim();
  }, [order, noteDraft]);

  const itemsDirty = useMemo(() => {
    if (!order) return false;
    if (pendingDeleteIds.size > 0) return true;
    return order.items.some((item) => {
      if (pendingDeleteIds.has(item.id)) return false;
      const q = qtyInputs[item.id] ?? "";
      const p = priceInputs[item.id] ?? "";
      return qtyFieldDirty(q, item.quantity) || priceFieldDirty(p, item.price);
    });
  }, [order, qtyInputs, priceInputs, pendingDeleteIds]);

  const hasChanges = noteDirty || itemsDirty;

  const visibleItems = useMemo(() => {
    if (!order) return [];
    return order.items.filter((i) => !pendingDeleteIds.has(i.id));
  }, [order, pendingDeleteIds]);

  const draftSummary = useMemo(() => {
    if (!order) return { lineCount: 0, qty: 0, total: 0 };
    let qty = 0;
    let total = 0;
    for (const item of order.items) {
      if (pendingDeleteIds.has(item.id)) continue;
      const pq = parseQtyLocal(qtyInputs[item.id] ?? "");
      const q =
        pq !== null && pq > 0
          ? Math.floor(pq)
          : Math.floor(Number(item.quantity)) || 0;
      const pp = parsePriceLocal(priceInputs[item.id] ?? "");
      const p = pp !== null ? pp : Number(item.price);
      if (Number.isFinite(q) && Number.isFinite(p)) {
        qty += q;
        total += q * p;
      }
    }
    return { lineCount: visibleItems.length, qty, total };
  }, [order, pendingDeleteIds, qtyInputs, priceInputs, visibleItems]);

  const handleSaveAll = async () => {
    if (!order) return;
    const idsToDelete = [...pendingDeleteIds];

    for (const item of order.items) {
      if (pendingDeleteIds.has(item.id)) continue;
      const qRaw = qtyInputs[item.id] ?? "";
      if (qtyFieldDirty(qRaw, item.quantity)) {
        if (qRaw.trim() === "") {
          toast.error(`“${item.name}”: adet gerekli (veya satırı silin).`);
          return;
        }
        const pq = parseQtyLocal(qRaw);
        if (pq === null) {
          toast.error(`“${item.name}”: geçersiz adet.`);
          return;
        }
      }
      const pRaw = priceInputs[item.id] ?? "";
      if (priceFieldDirty(pRaw, item.price) && parsePriceLocal(pRaw) === null) {
        toast.error(`“${item.name}”: geçersiz birim fiyat.`);
        return;
      }
    }

    setSavingAll(true);
    try {
      for (const itemId of idsToDelete) {
        const r = await deleteOrderItem(order.id, itemId);
        if (!r.success) {
          toast.error(r.error);
          return;
        }
      }

      if (noteDirty) {
        const n = await updateOrderNote(order.id, noteDraft.trim() || null);
        if (!n.success) {
          toast.error(n.error);
          return;
        }
      }

      for (const item of [...order.items]) {
        if (idsToDelete.includes(item.id)) continue;
        const qRaw = qtyInputs[item.id] ?? "";
        const pRaw = priceInputs[item.id] ?? "";
        let removed = false;

        if (qtyFieldDirty(qRaw, item.quantity)) {
          const r = await setOrderItemQuantity(order.id, item.id, qRaw);
          if (!r.success) {
            toast.error(`${item.name}: ${r.error}`);
            return;
          }
          removed = r.removed;
        }

        if (!removed && priceFieldDirty(pRaw, item.price)) {
          const r = await setOrderItemPrice(order.id, item.id, pRaw);
          if (!r.success) {
            toast.error(`${item.name}: ${r.error}`);
            return;
          }
        }
      }

      toast.success("Değişiklikler kaydedildi.");
      await refreshAfterMutation();
    } finally {
      setSavingAll(false);
    }
  };

  const handleAdjustQtyLocal = (item: OrderItemDetail, direction: "up" | "down") => {
    const raw = qtyInputs[item.id] ?? "";
    const parsed = parseQtyLocal(raw);
    const base =
      parsed !== null && Number.isFinite(parsed)
        ? parsed
        : Number(item.quantity);
    const step = item.ioq;
    const next = direction === "up" ? base + step : base - step;
    if (direction === "down" && next <= 0) {
      setPendingDeleteIds((prev) => new Set([...prev, item.id]));
      return;
    }
    setQtyInputs((q) => ({
      ...q,
      [item.id]: String(Math.floor(next)),
    }));
  };

  const closeDeleteItemDialog = () => {
    setItemToDelete(null);
  };

  const confirmMarkItemDeleted = () => {
    if (!itemToDelete) return;
    setPendingDeleteIds((prev) => new Set([...prev, itemToDelete.id]));
    setItemToDelete(null);
  };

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
    <>
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="overflow-hidden flex flex-col p-0 gap-0 h-[100dvh] max-h-[100dvh] w-[calc(100vw-1rem)] max-w-5xl md:h-auto md:max-h-[min(92vh,880px)] md:rounded-lg">
          <DialogHeader className="px-5 pt-5 pb-3 shrink-0 border-b border-border sm:px-6 sm:pt-6">
            <div className="flex flex-col gap-3 pr-8 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
              <DialogTitle className="text-left">Sipariş detayları</DialogTitle>
              {order && !loading && (
                <Button variant="outline" size="sm" className="shrink-0 w-fit" asChild>
                  <a
                    href={`/api/panel/orders/${encodeURIComponent(order.reference_number)}/pdf`}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    <FileDown className="h-4 w-4 mr-2" aria-hidden />
                    PDF aç
                  </a>
                </Button>
              )}
            </div>
          </DialogHeader>

          <div className="overflow-y-auto px-5 py-4 flex-1 min-h-0 sm:px-6 sm:py-5">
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
              <div className="space-y-5">
                <div className="grid gap-4 lg:grid-cols-2 lg:gap-6">
                  <div className="rounded-lg border border-border bg-muted/30 p-4 space-y-2.5 text-sm">
                    <p>
                      <span className="text-muted-foreground font-medium">
                        Referans:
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
                    <p className="text-muted-foreground">
                      <span className="font-medium">Tarih:</span>{" "}
                      {createdAtFormatted}
                    </p>
                  </div>

                  <div className="rounded-lg border border-border bg-muted/30 p-4 flex flex-col min-h-[140px]">
                    <label
                      htmlFor="order-note-edit"
                      className="text-sm font-medium leading-none mb-2"
                    >
                      Sipariş notu
                    </label>
                    <textarea
                      id="order-note-edit"
                      value={noteDraft}
                      onChange={(e) => setNoteDraft(e.target.value)}
                      placeholder="Notunuzu buraya yazın…"
                      rows={5}
                      disabled={savingAll}
                      className="flex w-full flex-1 min-h-[100px] rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 resize-y"
                    />
                  </div>
                </div>

                <div className="flex flex-wrap gap-4 text-sm rounded-lg border border-border bg-muted/20 px-4 py-3">
                  <span>
                    <span className="text-muted-foreground">Kalem (taslak):</span>{" "}
                    <strong>{draftSummary.lineCount}</strong>
                  </span>
                  <span>
                    <span className="text-muted-foreground">Toplam adet (taslak):</span>{" "}
                    <strong>{draftSummary.qty}</strong>
                  </span>
                  <span>
                    <span className="text-muted-foreground">Toplam (taslak):</span>{" "}
                    <strong>{formatPrice(String(draftSummary.total))}</strong>
                  </span>
                </div>

                {order.items.length > 0 && (
                  <>
                    <p className="text-xs text-muted-foreground -mt-1">
                      Tüm değişiklikler yalnızca{" "}
                      <strong>Değişiklikleri kaydet</strong> ile sunucuya yazılır.
                      +/- IOQ adımıdır; adet 0 veya altına inerse satır silinmek üzere
                      listeden çıkar (kayıtla kalıcı olur). Elle 0/negatif yazıp
                      kaydetmek de satırı siler.
                    </p>
                    {visibleItems.length === 0 && (
                      <p className="text-sm text-amber-800 dark:text-amber-200 bg-amber-50 dark:bg-amber-950/40 border border-amber-200/80 dark:border-amber-800 rounded-md px-3 py-2">
                        Tüm satırlar silinmek üzere işaretlendi. Kaydedince siparişte
                        ürün kalmaz.
                      </p>
                    )}

                    {/* Masaüstü: tablo */}
                    <div className="hidden md:block rounded-lg border border-border overflow-x-auto">
                      <table className="w-full text-sm">
                        <thead>
                          <tr className="border-b border-border bg-muted/50 text-left">
                            <th className="px-3 py-2.5 font-medium w-14">
                              {" "}
                            </th>
                            <th className="px-3 py-2.5 font-medium min-w-[140px]">
                              Ürün
                            </th>
                            <th className="px-3 py-2.5 font-medium whitespace-nowrap">
                              Adet
                            </th>
                            <th className="px-3 py-2.5 font-medium whitespace-nowrap w-[120px]">
                              Birim (₺)
                            </th>
                            <th className="px-3 py-2.5 font-medium text-right whitespace-nowrap">
                              Satır
                            </th>
                            <th className="px-2 py-2.5 w-10" />
                          </tr>
                        </thead>
                        <tbody>
                          {visibleItems.map((item) => {
                            const imageSrc = getItemImageSrc(item.image);
                            const linePreview = previewLineTotal(
                              item,
                              qtyInputs[item.id],
                              priceInputs[item.id]
                            );
                            return (
                              <tr
                                key={item.id}
                                className="border-b border-border last:border-0 align-top"
                              >
                                <td className="px-3 py-2.5">
                                  <div className="relative w-11 h-11 rounded-md overflow-hidden bg-muted shrink-0">
                                    <Image
                                      src={imageSrc}
                                      alt=""
                                      fill
                                      className="object-cover"
                                      sizes="44px"
                                      unoptimized={imageSrc.startsWith("http")}
                                    />
                                  </div>
                                </td>
                                <td className="px-3 py-2.5 font-medium">
                                  {item.name}
                                </td>
                                <td className="px-3 py-2.5">
                                  <div className="flex items-center gap-1">
                                    <Button
                                      type="button"
                                      variant="outline"
                                      size="icon"
                                      className="h-8 w-8 shrink-0"
                                      disabled={savingAll}
                                      onClick={() =>
                                        handleAdjustQtyLocal(item, "down")
                                      }
                                      aria-label="Adet azalt"
                                    >
                                      <Minus className="h-3.5 w-3.5" />
                                    </Button>
                                    <Input
                                      inputMode="numeric"
                                      value={qtyInputs[item.id] ?? ""}
                                      onChange={(e) =>
                                        setQtyInputs((q) => ({
                                          ...q,
                                          [item.id]: e.target.value,
                                        }))
                                      }
                                      disabled={savingAll}
                                      className="h-8 w-[4.5rem] text-center tabular-nums px-1"
                                      aria-label="Adet"
                                    />
                                    <Button
                                      type="button"
                                      variant="outline"
                                      size="icon"
                                      className="h-8 w-8 shrink-0"
                                      disabled={savingAll}
                                      onClick={() =>
                                        handleAdjustQtyLocal(item, "up")
                                      }
                                      aria-label="Adet artır"
                                    >
                                      <Plus className="h-3.5 w-3.5" />
                                    </Button>
                                    <span className="text-xs text-muted-foreground ml-1 tabular-nums">
                                      ±{item.ioq}
                                    </span>
                                  </div>
                                </td>
                                <td className="px-3 py-2.5">
                                  <Input
                                    inputMode="decimal"
                                    value={priceInputs[item.id] ?? ""}
                                    onChange={(e) =>
                                      setPriceInputs((p) => ({
                                        ...p,
                                        [item.id]: e.target.value,
                                      }))
                                    }
                                    disabled={savingAll}
                                    className="h-8 tabular-nums"
                                  />
                                </td>
                                <td className="px-3 py-2.5 text-right tabular-nums whitespace-nowrap">
                                  {formatPrice(String(linePreview))}
                                </td>
                                <td className="px-2 py-2.5">
                                  <Button
                                    type="button"
                                    variant="ghost"
                                    size="icon"
                                    className="h-8 w-8 text-destructive hover:text-destructive hover:bg-destructive/10"
                                    disabled={savingAll}
                                    onClick={() =>
                                      setItemToDelete({
                                        id: item.id,
                                        name: item.name,
                                      })
                                    }
                                    title="Satırı sil"
                                  >
                                    <Trash2 className="h-4 w-4" />
                                  </Button>
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>

                    {/* Mobil: kartlar */}
                    <div className="md:hidden space-y-4">
                      {visibleItems.map((item) => {
                        const imageSrc = getItemImageSrc(item.image);
                        return (
                          <div
                            key={item.id}
                            className="rounded-lg border border-border bg-muted/20 p-3 space-y-3"
                          >
                            <div className="flex gap-3">
                              <div className="relative w-14 h-14 shrink-0 rounded-md overflow-hidden bg-muted">
                                <Image
                                  src={imageSrc}
                                  alt=""
                                  fill
                                  className="object-cover"
                                  sizes="56px"
                                  unoptimized={imageSrc.startsWith("http")}
                                />
                              </div>
                              <p className="font-medium text-sm leading-snug pt-0.5">
                                {item.name}
                              </p>
                            </div>
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="text-xs text-muted-foreground">
                                Adet (±{item.ioq})
                              </span>
                              <div className="flex items-center gap-1">
                                <Button
                                  type="button"
                                  variant="outline"
                                  size="icon"
                                  className="h-9 w-9"
                                  disabled={savingAll}
                                  onClick={() =>
                                    handleAdjustQtyLocal(item, "down")
                                  }
                                >
                                  <Minus className="h-4 w-4" />
                                </Button>
                                <Input
                                  inputMode="numeric"
                                  value={qtyInputs[item.id] ?? ""}
                                  onChange={(e) =>
                                    setQtyInputs((q) => ({
                                      ...q,
                                      [item.id]: e.target.value,
                                    }))
                                  }
                                  disabled={savingAll}
                                  className="h-9 w-[5rem] text-center tabular-nums"
                                />
                                <Button
                                  type="button"
                                  variant="outline"
                                  size="icon"
                                  className="h-9 w-9"
                                  disabled={savingAll}
                                  onClick={() =>
                                    handleAdjustQtyLocal(item, "up")
                                  }
                                >
                                  <Plus className="h-4 w-4" />
                                </Button>
                              </div>
                            </div>
                            <div className="space-y-1">
                              <label
                                className="text-xs text-muted-foreground"
                                htmlFor={`m-price-${item.id}`}
                              >
                                Birim fiyat (₺)
                              </label>
                              <Input
                                id={`m-price-${item.id}`}
                                inputMode="decimal"
                                value={priceInputs[item.id] ?? ""}
                                onChange={(e) =>
                                  setPriceInputs((p) => ({
                                    ...p,
                                    [item.id]: e.target.value,
                                  }))
                                }
                                disabled={savingAll}
                                className="h-9"
                              />
                            </div>
                            <div className="flex justify-between items-center pt-1 border-t border-border">
                              <span className="text-xs text-muted-foreground">
                                Satır toplamı
                              </span>
                              <span className="font-medium tabular-nums">
                                {formatPrice(
                                  String(
                                    previewLineTotal(
                                      item,
                                      qtyInputs[item.id],
                                      priceInputs[item.id]
                                    )
                                  )
                                )}
                              </span>
                            </div>
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              className="text-destructive border-destructive/30 hover:bg-destructive/10"
                              disabled={savingAll}
                              onClick={() =>
                                setItemToDelete({
                                  id: item.id,
                                  name: item.name,
                                })
                              }
                            >
                              <Trash2 className="h-4 w-4 mr-1" />
                              Satırı sil
                            </Button>
                          </div>
                        );
                      })}
                    </div>
                  </>
                )}
              </div>
            )}
          </div>

          {order && !loading && !error && (
            <div className="shrink-0 border-t border-border bg-background px-5 py-3 sm:px-6 flex flex-col-reverse gap-2 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-xs text-muted-foreground sm:max-w-[55%]">
                {hasChanges
                  ? "Kaydedilmemiş değişiklik var."
                  : "Not, adet veya fiyatı değiştirdikten sonra kaydedin."}
              </p>
              <Button
                type="button"
                onClick={handleSaveAll}
                disabled={savingAll || !hasChanges}
                className="w-full sm:w-auto shrink-0"
              >
                {savingAll ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin mr-2" />
                    Kaydediliyor…
                  </>
                ) : (
                  "Değişiklikleri kaydet"
                )}
              </Button>
            </div>
          )}
        </DialogContent>
      </Dialog>

      <Dialog
        open={!!itemToDelete}
        onOpenChange={(o) => !o && closeDeleteItemDialog()}
      >
        <DialogContent className="max-w-[90vw] w-md">
          <DialogHeader>
            <DialogTitle>Satırı listeden çıkar?</DialogTitle>
            <DialogDescription>
              {itemToDelete
                ? `“${itemToDelete.name}” listeden kaldırılır; kalıcı olması için alttan Değişiklikleri kaydet gerekir. Kaydetmeden bu detay penceresini kapatırsanız işlem iptal olur.`
                : null}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="gap-2 sm:gap-0">
            <Button
              type="button"
              variant="outline"
              onClick={closeDeleteItemDialog}
            >
              İptal
            </Button>
            <Button
              type="button"
              variant="destructive"
              onClick={confirmMarkItemDeleted}
            >
              Listeden çıkar
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
