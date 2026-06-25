"use client";

import { Fragment, useState, useEffect, useRef } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { useQueryState, parseAsString } from "nuqs";
import { Search, Pencil, Trash2, Copy, Percent } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import Pagination from "@/components/pagination";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { ProductSheet } from "./product-sheet";
import { deleteProduct, cloneProduct, bulkUpdatePricesByPercent, type ProductListItem } from "@/lib/actions/products";
import type { CategoryListItem } from "@/lib/actions/categories";
import {
  SORT_VALUES,
  parseSort,
  type SortValue,
} from "@/lib/sort";
import { TbPlus } from "react-icons/tb";
import { PLACEHOLDER_IMAGE, resolveImageUrl } from "@/lib/media-image";

const PAGE_SIZE = 10;
const SEARCH_DEBOUNCE_MS = 300;

const PANEL_SORT_OPTIONS: { value: SortValue; label: string }[] = [
  { value: "newest", label: "Varsayılan sıralama" },
  { value: "oldest", label: "Önce eski ürünler" },
  { value: "updated", label: "Önce yeni güncellenenler" },
  { value: "updated-asc", label: "Önce eski güncellenenler" },
  { value: "price-asc", label: "Fiyat: düşükten yükseğe" },
  { value: "price-desc", label: "Fiyat: yüksekten düşüğe" },
  { value: "a-z", label: "A'dan Z'ye" },
  { value: "z-a", label: "Z'den A'ya" },
];

type UrunlerContentProps = {
  products: ProductListItem[];
  totalCount: number;
  page: number;
  categories: CategoryListItem[];
  currentSort: string;
};

function buildPageUrl(
  page: number,
  q: string,
  kategori: string,
  sort: string
): string {
  const params = new URLSearchParams();
  if (page > 1) params.set("page", String(page));
  if (q) params.set("q", q);
  if (kategori) params.set("kategori", kategori);
  if (sort && sort !== "newest") params.set("sort", sort);
  const s = params.toString();
  return s ? `/panel/urunler?${s}` : "/panel/urunler";
}

function formatPrice(price: string): string {
  const n = parseFloat(price);
  if (Number.isNaN(n)) return price;
  return new Intl.NumberFormat("tr-TR", {
    style: "currency",
    currency: "TRY",
    minimumFractionDigits: 2,
  }).format(n);
}

export function UrunlerContent({
  products,
  totalCount,
  page,
  categories,
  currentSort,
}: UrunlerContentProps) {
  const router = useRouter();
  const [sheetOpen, setSheetOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<ProductListItem | null>(null);
  const [failedImageIds, setFailedImageIds] = useState<Set<string>>(new Set());
  const [deleteConfirmProduct, setDeleteConfirmProduct] =
    useState<ProductListItem | null>(null);
  const [deleteLoading, setDeleteLoading] = useState(false);
  const [cloneProductItem, setCloneProductItem] = useState<ProductListItem | null>(null);
  const [cloneTargetCategoryId, setCloneTargetCategoryId] = useState("");
  const [cloneLoading, setCloneLoading] = useState(false);
  const [bulkPriceOpen, setBulkPriceOpen] = useState(false);
  const [bulkPercent, setBulkPercent] = useState("");
  const [bulkDirection, setBulkDirection] = useState<"increase" | "decrease">("increase");
  const [bulkPriceLoading, setBulkPriceLoading] = useState(false);
  const [bulkPriceError, setBulkPriceError] = useState<string | null>(null);
  const [q, setQ] = useQueryState("q", parseAsString.withDefault(""));
  const [kategori, setKategori] = useQueryState(
    "kategori",
    parseAsString.withDefault("")
  );
  const [searchInput, setSearchInput] = useState(q);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const isFirstRender = useRef(true);
  const sort = parseSort(currentSort);

  useEffect(() => {
    setSearchInput(q);
  }, [q]);

  useEffect(() => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => {
      setQ(searchInput.trim() || null);
    }, SEARCH_DEBOUNCE_MS);
    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
    };
  }, [searchInput, setQ]);

  // When search (q) changes, refetch server data and go to page 1
  useEffect(() => {
    if (isFirstRender.current) {
      isFirstRender.current = false;
      return;
    }
    router.push(buildPageUrl(1, q, kategori, sort));
  }, [q, router]);

  function handleKategoriChange(value: string) {
    const newKategori = value === "__all__" ? "" : value;
    setKategori(newKategori || null);
    window.location.href = buildPageUrl(1, q, newKategori, sort);
  }

  function handleSortChange(value: string) {
    const newSort = value as SortValue;
    if (!SORT_VALUES.includes(newSort)) return;
    window.location.href = buildPageUrl(1, q, kategori, newSort);
  }

  async function handleConfirmDelete() {
    if (!deleteConfirmProduct) return;
    setDeleteLoading(true);
    const result = await deleteProduct(deleteConfirmProduct.id);
    setDeleteLoading(false);
    if (result.success) {
      setDeleteConfirmProduct(null);
      router.refresh();
    }
  }

  async function handleConfirmClone() {
    if (!cloneProductItem || !cloneTargetCategoryId) return;
    setCloneLoading(true);
    const result = await cloneProduct(cloneProductItem.id, cloneTargetCategoryId);
    setCloneLoading(false);
    if (result.success) {
      setCloneProductItem(null);
      setCloneTargetCategoryId("");
      router.refresh();
    }
  }

  async function handleBulkPriceSubmit(e: React.FormEvent) {
    e.preventDefault();
    setBulkPriceError(null);
    const num = parseFloat(bulkPercent.replace(",", "."));
    if (Number.isNaN(num) || num <= 0 || num > 100) {
      setBulkPriceError("Yüzde 0–100 arasında bir sayı olmalı.");
      return;
    }
    setBulkPriceLoading(true);
    const result = await bulkUpdatePricesByPercent(num, bulkDirection);
    setBulkPriceLoading(false);
    if (result.success) {
      setBulkPriceOpen(false);
      setBulkPercent("");
      setBulkDirection("increase");
      router.refresh();
    } else {
      setBulkPriceError(result.error);
    }
  }

  const totalPages = Math.max(1, Math.ceil(totalCount / PAGE_SIZE));
  const from = totalCount === 0 ? 0 : (page - 1) * PAGE_SIZE + 1;
  const to = Math.min(page * PAGE_SIZE, totalCount);

  return (
    <>
      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-1 flex-col gap-2 sm:flex-row sm:items-center sm:gap-3">
          <div className="relative min-w-0 flex-1 sm:max-w-sm">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              type="search"
              placeholder="Ürün ara..."
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              className="pl-9"
              autoComplete="off"
            />
          </div>
          <Select
            value={kategori || "__all__"}
            onValueChange={handleKategoriChange}
          >
            <SelectTrigger className="w-full sm:w-[200px]">
              <SelectValue placeholder="Tüm kategoriler" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="__all__">Tüm kategoriler</SelectItem>
              {categories.map((cat) => (
                <SelectItem key={cat.id} value={cat.id}>
                  {cat.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Select value={sort} onValueChange={handleSortChange}>
            <SelectTrigger className="w-full sm:w-[220px]" aria-label="Sıralama">
              <SelectValue placeholder="Sıralama" />
            </SelectTrigger>
            <SelectContent>
              {PANEL_SORT_OPTIONS.map((opt) => (
                <SelectItem key={opt.value} value={opt.value}>
                  {opt.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <Button
            variant="outline"
            onClick={() => setBulkPriceOpen(true)}
            className="shrink-0"
          >
            <Percent className="h-4 w-4" />
            Toplu fiyat değiştir
          </Button>
          <Button
            onClick={() => {
              setEditingProduct(null);
              setSheetOpen(true);
            }}
            className="shrink-0"
          >
            <TbPlus />
            Yeni ürün
          </Button>
        </div>
      </div>

      {products.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-16 text-center">
            <p className="text-muted-foreground">Henüz ürün yok.</p>
            <Button
              className="mt-4"
              onClick={() => {
                setEditingProduct(null);
                setSheetOpen(true);
              }}
            >
              Yeni ürün
            </Button>
          </CardContent>
        </Card>
      ) : (
        <>
          {/* Mobile: cards */}
          <div className="md:hidden space-y-3">
            {products.map((prod) => (
              <article
                key={prod.id}
                className="rounded-lg border border-border bg-card p-4 hover:bg-muted/20 active:bg-muted/30 transition-colors text-left"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="relative h-14 w-14 shrink-0 rounded overflow-hidden bg-muted">
                    <Image
                      src={
                        failedImageIds.has(prod.id)
                          ? PLACEHOLDER_IMAGE
                          : resolveImageUrl(prod.image, "thumb")
                      }
                      alt=""
                      fill
                      className="object-cover"
                      unoptimized
                      onError={() =>
                        setFailedImageIds((prev) => new Set(prev).add(prod.id))
                      }
                    />
                  </div>
                  <div className="flex shrink-0 items-center gap-1">
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-9 w-9"
                      onClick={() => setEditingProduct(prod)}
                      aria-label={`${prod.name} düzenle`}
                    >
                      <Pencil className="h-4 w-4" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-9 w-9"
                      onClick={() => {
                        setCloneProductItem(prod);
                        setCloneTargetCategoryId("");
                      }}
                      aria-label={`${prod.name} kopyala`}
                    >
                      <Copy className="h-4 w-4" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-9 w-9 text-destructive hover:text-destructive hover:bg-destructive/10"
                      onClick={() => setDeleteConfirmProduct(prod)}
                      aria-label={`${prod.name} sil`}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
                <div className="mt-3 space-y-1">
                  <p className="font-medium truncate">{prod.name}</p>
                  <p className="text-sm text-muted-foreground">
                    {prod.categoryName ?? "—"}
                  </p>
                  <p className="text-sm font-medium">{formatPrice(prod.price)}</p>
                  <p className="text-xs text-muted-foreground">
                    Birim adeti: {prod.ioq}
                  </p>
                </div>
              </article>
            ))}
          </div>

          {/* Desktop: table */}
          <div className="hidden md:block overflow-x-auto border border-border rounded-lg">
            <table className="w-full text-left">
              <thead>
                <tr className="border-b border-border bg-muted/50">
                  <th className="p-3 font-medium">Görsel</th>
                  <th className="p-3 font-medium">İsim</th>
                  <th className="p-3 font-medium">Kategori</th>
                  <th className="p-3 font-medium">Fiyat</th>
                  <th className="p-3 font-medium w-28">Birim adeti</th>
                  <th className="p-3 font-medium w-[130px]">İşlemler</th>
                </tr>
              </thead>
              <tbody>
                {products.map((prod) => (
                  <tr key={prod.id} className="border-b border-border last:border-0">
                    <td className="p-3">
                      <div className="relative h-12 w-12 rounded overflow-hidden bg-muted">
                        <Image
                          src={
                            failedImageIds.has(prod.id)
                              ? PLACEHOLDER_IMAGE
                              : resolveImageUrl(prod.image, "thumb")
                          }
                          alt=""
                          fill
                          className="object-cover"
                          unoptimized
                          onError={() =>
                            setFailedImageIds((prev) => new Set(prev).add(prod.id))
                          }
                        />
                      </div>
                    </td>
                    <td className="p-3 font-medium">{prod.name}</td>
                    <td className="p-3 text-muted-foreground">
                      {prod.categoryName ?? "—"}
                    </td>
                    <td className="p-3">{formatPrice(prod.price)}</td>
                    <td className="p-3 tabular-nums">{prod.ioq}</td>
                    <td className="p-3">
                      <div className="flex items-center gap-1">
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8"
                          onClick={() => setEditingProduct(prod)}
                          aria-label={`${prod.name} düzenle`}
                        >
                          <Pencil className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8"
                          onClick={() => {
                            setCloneProductItem(prod);
                            setCloneTargetCategoryId("");
                          }}
                          aria-label={`${prod.name} kopyala`}
                        >
                          <Copy className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8 text-destructive hover:text-destructive hover:bg-destructive/10"
                          onClick={() => setDeleteConfirmProduct(prod)}
                          aria-label={`${prod.name} sil`}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="mt-4 flex flex-col items-center gap-4 md:flex-row md:items-center md:justify-between">
            <p className="text-sm text-muted-foreground text-center md:w-full md:text-left">
              {totalCount === 0
                ? "0 ürün"
                : `${from}-${to} / ${totalCount} ürün`}
            </p>
            <Pagination
              className="w-fit"
              currentPage={page}
              totalPages={totalPages}
              getPageUrl={(p) => buildPageUrl(p, q, kategori, sort)}
            />
          </div>
        </>
      )}

      <ProductSheet
        open={sheetOpen || !!editingProduct}
        onOpenChange={(open) => {
          if (!open) {
            setSheetOpen(false);
            setEditingProduct(null);
          }
        }}
        editing={editingProduct}
        categories={categories}
      />

      <Dialog
        open={!!deleteConfirmProduct}
        onOpenChange={(open) => !open && setDeleteConfirmProduct(null)}
      >
        <DialogContent showClose={false} className="max-w-[90vw] w-md">
          <DialogHeader>
            <DialogTitle>Ürünü sil</DialogTitle>
            <DialogDescription>
              Bu işlem geri alınamaz.{" "}
              {deleteConfirmProduct && (
                <strong>"{deleteConfirmProduct.name}"</strong>
              )}{" "}
              ürününü silmek istediğinize emin misiniz?
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="gap-2 sm:gap-0">
            <Button
              type="button"
              variant="outline"
              onClick={() => setDeleteConfirmProduct(null)}
              disabled={deleteLoading}
            >
              İptal
            </Button>
            <Button
              type="button"
              variant="destructive"
              onClick={handleConfirmDelete}
              disabled={deleteLoading}
            >
              {deleteLoading ? "Siliniyor…" : "Sil"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog
        open={!!cloneProductItem}
        onOpenChange={(open) => {
          if (!open) {
            setCloneProductItem(null);
            setCloneTargetCategoryId("");
          }
        }}
      >
        <DialogContent showClose={false} className="max-w-[90vw] w-md">
          <DialogHeader>
            <DialogTitle>Ürünü kopyala</DialogTitle>
            <DialogDescription>
              {cloneProductItem && (
                <>
                  <strong>"{cloneProductItem.name}"</strong> ürününü aşağıdaki
                  kategoriye kopyalayacaksınız. Kopya aynı isim, fiyat ve görsele
                  sahip olacak.
                </>
              )}
            </DialogDescription>
          </DialogHeader>
          <div className="py-2">
            <label className="text-sm font-medium mb-2 block">
              Hedef kategori
            </label>
            <Select
              value={cloneTargetCategoryId}
              onValueChange={setCloneTargetCategoryId}
            >
              <SelectTrigger>
                <SelectValue placeholder="Kategori seçin" />
              </SelectTrigger>
              <SelectContent>
                {categories.map((cat) => (
                  <SelectItem key={cat.id} value={cat.id}>
                    {cat.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <DialogFooter className="gap-2 sm:gap-0">
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                setCloneProductItem(null);
                setCloneTargetCategoryId("");
              }}
              disabled={cloneLoading}
            >
              İptal
            </Button>
            <Button
              type="button"
              onClick={handleConfirmClone}
              disabled={!cloneTargetCategoryId || cloneLoading}
            >
              {cloneLoading ? "Kopyalanıyor…" : "Kopyala"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={bulkPriceOpen} onOpenChange={setBulkPriceOpen}>
        <DialogContent showClose={false} className="max-w-[90vw] w-md">
          <DialogHeader>
            <DialogTitle>Toplu fiyat değiştir</DialogTitle>
            <DialogDescription>
              Tüm ürünlerin fiyatını yüzde olarak toplu artırabilir veya
              azaltabilirsiniz. İşlem mevcut filtreye göre değil, tüm ürünlere
              uygulanır.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleBulkPriceSubmit} className="space-y-4 py-2">
            <div className="space-y-2">
              <Label htmlFor="bulk-direction">İşlem</Label>
              <Select
                value={bulkDirection}
                onValueChange={(v) => setBulkDirection(v as "increase" | "decrease")}
              >
                <SelectTrigger id="bulk-direction">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="increase">Fiyatları artır (%)</SelectItem>
                  <SelectItem value="decrease">Fiyatları azalt (%)</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="bulk-percent">Yüzde</Label>
              <Input
                id="bulk-percent"
                type="text"
                inputMode="decimal"
                placeholder="Örn: 10"
                value={bulkPercent}
                onChange={(e) => setBulkPercent(e.target.value)}
                disabled={bulkPriceLoading}
              />
            </div>
            {bulkPriceError && (
              <p className="text-sm text-destructive">{bulkPriceError}</p>
            )}
            <DialogFooter className="gap-2 sm:gap-0">
              <Button
                type="button"
                variant="outline"
                onClick={() => setBulkPriceOpen(false)}
                disabled={bulkPriceLoading}
              >
                İptal
              </Button>
              <Button type="submit" disabled={bulkPriceLoading}>
                {bulkPriceLoading ? "Uygulanıyor…" : "Tümünü uygula"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}
