"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import { useQueryState, parseAsString, parseAsInteger, parseAsBoolean } from "nuqs";
import { FileText, ImageDown, Loader2, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { getCategoriesForSelect } from "@/lib/actions/categories";
import { getProductsForPdfCatalog } from "@/lib/actions/products";
import type { CategoryListItem } from "@/lib/actions/categories";
import type { ProductListItem } from "@/lib/actions/products";
import { parseSort, type SortValue } from "@/lib/sort";
import { cn } from "@/lib/utils";
import { getMediaImageUrl } from "@/lib/media-image";

const LOGO_URL = "/logo.jpg";
const ALL_CATEGORIES_VALUE = "__all__";
const SEARCH_DEBOUNCE_MS = 300;

const PDF_SORT_OPTIONS: { value: SortValue; label: string }[] = [
  { value: "newest", label: "Varsayılan sıralama" },
  { value: "oldest", label: "Önce eski ürünler" },
  { value: "updated", label: "Önce yeni güncellenenler" },
  { value: "updated-asc", label: "Önce eski güncellenenler" },
  { value: "price-asc", label: "Fiyat: düşükten yükseğe" },
  { value: "price-desc", label: "Fiyat: yüksekten düşüğe" },
  { value: "a-z", label: "A'dan Z'ye" },
  { value: "z-a", label: "Z'den A'ya" },
];

export function PdfCatalogContent() {
  const [categories, setCategories] = useState<CategoryListItem[]>([]);
  const [categoryId, setCategoryId] = useQueryState(
    "kategori",
    parseAsString.withDefault(ALL_CATEGORIES_VALUE)
  );
  const [searchTerm, setSearchTerm] = useQueryState(
    "q",
    parseAsString.withDefault("")
  );
  const [sort, setSort] = useQueryState(
    "sort",
    parseAsString.withDefault("newest")
  );
  const [searchInput, setSearchInput] = useState("");
  const [products, setProducts] = useState<ProductListItem[]>([]);
  const [fromIndex, setFromIndex] = useQueryState(
    "from",
    parseAsInteger.withDefault(0)
  );
  const [toIndex, setToIndex] = useQueryState(
    "to",
    parseAsInteger.withDefault(0)
  );
  const [showPrices, setShowPrices] = useQueryState(
    "fiyat",
    parseAsBoolean.withDefault(true)
  );
  const [pageBackgroundColor, setPageBackgroundColor] = useQueryState(
    "renk",
    parseAsString.withDefault("#ffffff")
  );
  const [loadingProducts, setLoadingProducts] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const loadCategories = useCallback(async () => {
    const list = await getCategoriesForSelect();
    setCategories(list);
  }, []);

  useEffect(() => {
    loadCategories();
  }, [loadCategories]);

  useEffect(() => {
    setSearchInput(searchTerm);
  }, [searchTerm]);

  useEffect(() => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => {
      const trimmed = searchInput.trim();
      setSearchTerm(trimmed || null);
    }, SEARCH_DEBOUNCE_MS);
    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
    };
  }, [searchInput, setSearchTerm]);

  const loadProducts = useCallback(async () => {
    setLoadingProducts(true);
    setError(null);
    try {
      const list = await getProductsForPdfCatalog({
        categoryId: categoryId && categoryId !== ALL_CATEGORIES_VALUE ? categoryId : undefined,
        q: searchTerm.trim() || undefined,
        sort: sort && sort !== "newest" ? sort : undefined,
      });
      setProducts(list);
      const to = Math.max(0, list.length - 1);
      setFromIndex(0);
      setToIndex(to);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Ürünler yüklenemedi.");
      setProducts([]);
    } finally {
      setLoadingProducts(false);
    }
  }, [categoryId, searchTerm, sort, setFromIndex, setToIndex]);

  const hasFilters = categoryId !== ALL_CATEGORIES_VALUE || searchTerm.trim() !== "";
  const initialLoadDone = useRef(false);
  useEffect(() => {
    if (!initialLoadDone.current && hasFilters && categories.length >= 0) {
      initialLoadDone.current = true;
      loadProducts();
    }
  }, [hasFilters, categories.length, loadProducts]);

  const productCount = products.length;
  const clampedFrom = productCount > 0 ? Math.min(fromIndex, productCount - 1) : 0;
  const clampedTo = productCount > 0 ? Math.min(Math.max(toIndex, clampedFrom), productCount - 1) : 0;
  const selectedProducts = products.slice(clampedFrom, clampedTo + 1);

  useEffect(() => {
    if (productCount === 0) return;
    if (fromIndex !== clampedFrom) setFromIndex(clampedFrom);
    else if (toIndex !== clampedTo) setToIndex(clampedTo);
  }, [productCount, fromIndex, toIndex, clampedFrom, clampedTo, setFromIndex, setToIndex]);

  const categoryName =
    categoryId && categoryId !== ALL_CATEGORIES_VALUE && categories.find((c) => c.id === categoryId)
      ? categories.find((c) => c.id === categoryId)!.name
      : "Tüm Ürünler";

  async function runPdfGeneration(onDone: (blob: Blob) => void) {
    if (selectedProducts.length === 0) {
      setError("En az bir ürün seçin.");
      return;
    }
    setError(null);
    setIsGenerating(true);
    setProgress(0);

    const origin = typeof window !== "undefined" ? window.location.origin : "";
    const logoUrl = origin ? `${origin}${LOGO_URL}` : LOGO_URL;

    let fontBase64 = "";
    let fontBase64Bold = "";
    try {
      const [regularRes, boldRes] = await Promise.all([
        fetch("/fonts/DMSans-Regular.ttf"),
        fetch("/fonts/DMSans-Bold.ttf"),
      ]);
      const toBase64 = (blob: Blob) =>
        new Promise<string>((resolve, reject) => {
          const r = new FileReader();
          r.onload = () => {
            const result = r.result;
            resolve(
              typeof result === "string" ? result.replace(/^data:[^;]+;base64,/, "") : ""
            );
          };
          r.onerror = () => reject(r.error);
          r.readAsDataURL(blob);
        });
      const [regularBlob, boldBlob] = await Promise.all([regularRes.blob(), boldRes.blob()]);
      fontBase64 = await toBase64(regularBlob);
      fontBase64Bold = await toBase64(boldBlob);
    } catch {
      // PDF will fall back to helvetica
    }

    let logoAspect: number | null = null;
    try {
      logoAspect = await new Promise<number | null>((resolve) => {
        const img = new Image();
        img.crossOrigin = "anonymous";
        img.onload = () =>
          resolve(img.naturalHeight > 0 ? img.naturalWidth / img.naturalHeight : null);
        img.onerror = () => resolve(null);
        img.src = logoUrl;
      });
    } catch {
      // use default logo size
    }

    const worker = new Worker("/pdf-catalog-worker.js");
    worker.onmessage = (e: MessageEvent) => {
      const data = e.data;
      if (data.type === "progress") {
        setProgress(data.value ?? 0);
      } else if (data.type === "done" && data.blob) {
        onDone(data.blob as Blob);
        setIsGenerating(false);
        setProgress(100);
      } else if (data.type === "error") {
        setError(data.error || "PDF oluşturulamadı.");
        setIsGenerating(false);
      }
    };

    worker.onerror = () => {
      setError("PDF worker hatası.");
      setIsGenerating(false);
    };

    worker.postMessage({
      products: selectedProducts.map((p) => ({
        ...p,
        image: p.image ? getMediaImageUrl(p.image, "pdf") : p.image,
      })),
      categoryName,
      logoUrl,
      logoAspect,
      fontBase64,
      fontBase64Bold,
      showPrices,
      pageBackgroundColor,
    });
  }

  const handleGenerate = () => {
    runPdfGeneration((blob) => {
      const url = URL.createObjectURL(blob);
      window.open(url, "_blank", "noopener,noreferrer");
      URL.revokeObjectURL(url);
    });
  };

  async function convertPdfToImagesAndDownload(blob: Blob) {
    try {
      const pdfjsLib = await import("pdfjs-dist");
      if (!pdfjsLib.GlobalWorkerOptions.workerSrc) {
        pdfjsLib.GlobalWorkerOptions.workerSrc = `https://unpkg.com/pdfjs-dist@${pdfjsLib.version}/build/pdf.worker.mjs`;
      }
      const data = await blob.arrayBuffer();
      const pdf = await pdfjsLib.getDocument({ data }).promise;
      const numPages = pdf.numPages;
      const scale = 2;

      for (let i = 1; i <= numPages; i++) {
        setProgress(85 + Math.round((15 * i) / numPages));
        const page = await pdf.getPage(i);
        const viewport = page.getViewport({ scale });
        const canvas = document.createElement("canvas");
        canvas.width = viewport.width;
        canvas.height = viewport.height;
        const ctx = canvas.getContext("2d");
        if (!ctx) continue;
        const renderTask = page.render({
          canvasContext: ctx,
          canvas,
          viewport,
          intent: "display",
        });
        await renderTask.promise;
        const link = document.createElement("a");
        link.download = `katalog-sayfa-${i}.png`;
        link.href = canvas.toDataURL("image/png");
        link.click();
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : "Resimlere dönüştürülemedi.");
    } finally {
      setIsGenerating(false);
      setProgress(100);
    }
  }

  const handleDownloadAsImages = () => {
    runPdfGeneration((blob) => {
      convertPdfToImagesAndDownload(blob);
    });
  };

  const fromOptions = products.map((p, i) => ({ value: String(i), label: `${i + 1}. ${p.name}` }));
  const toOptions = products.map((p, i) => ({ value: String(i), label: `${i + 1}. ${p.name}` }));

  const safeFrom = productCount > 0 ? clampedFrom : 0;
  const safeTo = productCount > 0 ? clampedTo : 0;

  return (
    <div className="container mx-auto max-w-2xl px-3 py-8 sm:px-4">
      <div className="rounded-2xl border border-border bg-card p-6 shadow-sm">
        <div className="mb-6 flex items-center gap-3">
          <div>
            <h1 className="text-xl font-semibold text-foreground">PDF Katalog</h1>
            <p className="text-sm text-muted-foreground">
              Kataloğunuz yeni sekmede açılmazsa tarayıcınızda popup engelleyiciyi kapatın.
            </p>
          </div>
        </div>

        <div className="space-y-5">
          <div className="space-y-2">
            <Label htmlFor="category">Kategori</Label>
            <Select
              value={categoryId}
              onValueChange={(v) => {
                setCategoryId(v === ALL_CATEGORIES_VALUE ? null : v);
                setProducts([]);
              }}
            >
              <SelectTrigger id="category" className="w-full">
                <SelectValue placeholder="Tüm kategoriler" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={ALL_CATEGORIES_VALUE}>Tüm kategoriler</SelectItem>
                {categories.map((c) => (
                  <SelectItem key={c.id} value={c.id}>
                    {c.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label htmlFor="search">Arama</Label>
            <div className="relative">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                id="search"
                type="search"
                placeholder="Ürün adıyla filtrele..."
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                className="pl-9"
              />
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="sort">Sıralama</Label>
            <Select
              value={parseSort(sort)}
              onValueChange={(v) => {
                setSort(v === "newest" ? null : v);
                setProducts([]);
              }}
            >
              <SelectTrigger id="sort" className="w-full">
                <SelectValue placeholder="Varsayılan sıralama" />
              </SelectTrigger>
              <SelectContent>
                {PDF_SORT_OPTIONS.map((opt) => (
                  <SelectItem key={opt.value} value={opt.value}>
                    {opt.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="flex flex-wrap items-center gap-6">
            <div className="flex items-center gap-2">
              <input
                id="show-prices"
                type="checkbox"
                checked={showPrices}
                onChange={(e) => setShowPrices(e.target.checked)}
                className="h-4 w-4 rounded border-input accent-primary"
              />
              <Label htmlFor="show-prices" className="cursor-pointer font-normal">
                Fiyatları göster
              </Label>
            </div>
            <div className="flex items-center gap-2">
              <Label htmlFor="page-bg" className="font-normal">
                Sayfa arka plan rengi
              </Label>
              <input
                id="page-bg"
                type="color"
                value={pageBackgroundColor}
                onChange={(e) => setPageBackgroundColor(e.target.value)}
                className="h-9 w-14 cursor-pointer rounded border border-input bg-transparent p-0"
              />
              <span className="text-muted-foreground text-xs tabular-nums">
                {pageBackgroundColor}
              </span>
            </div>
          </div>

          <Button
            type="button"
            variant="outline"
            className="w-full"
            onClick={loadProducts}
            disabled={loadingProducts}
          >
            {loadingProducts ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Ürünler getiriliyor...
              </>
            ) : (
              "Ürünleri getir"
            )}
          </Button>

          {products.length > 0 && (
            <>
              <div className="border-t border-border pt-5">
                <p className="mb-3 text-sm font-medium text-foreground">
                  PDF&apos;e dahil edilecek ürün aralığı ({products.length} ürün)
                </p>
                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="space-y-2">
                    <Label>Başlangıç ürünü</Label>
                    <Select
                      value={String(safeFrom)}
                      onValueChange={(v) => {
                        const i = parseInt(v, 10);
                        setFromIndex(i);
                        if (safeTo < i) setToIndex(i);
                      }}
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {fromOptions.map((opt) => (
                          <SelectItem key={opt.value} value={opt.value}>
                            {opt.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label>Bitiş ürünü</Label>
                    <Select
                      value={String(safeTo)}
                      onValueChange={(v) => {
                        const i = parseInt(v, 10);
                        setToIndex(i);
                        if (safeFrom > i) setFromIndex(i);
                      }}
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {toOptions.map((opt) => (
                          <SelectItem key={opt.value} value={opt.value}>
                            {opt.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>
                <p className="mt-2 text-xs text-muted-foreground">
                  {selectedProducts.length} ürün kataloğa eklenecek
                </p>
              </div>

              <div className="flex flex-col gap-2 sm:flex-row">
                <Button
                  type="button"
                  className="flex-1"
                  onClick={handleGenerate}
                  disabled={isGenerating || selectedProducts.length === 0}
                >
                  {isGenerating ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      PDF oluşturuluyor...
                    </>
                  ) : (
                    "PDF Katalog Oluştur"
                  )}
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  className="flex-1"
                  onClick={handleDownloadAsImages}
                  disabled={isGenerating || selectedProducts.length === 0}
                >
                  <ImageDown className="h-4 w-4" />
                  Resim olarak indir
                </Button>
              </div>
            </>
          )}

          {error && (
            <p className="rounded-lg bg-destructive/10 px-3 py-2 text-sm text-destructive">
              {error}
            </p>
          )}
        </div>
      </div>

      {/* Uncloseable progress modal */}
      <Dialog
        open={isGenerating}
        onOpenChange={(open) => {
          if (isGenerating && !open) return;
        }}
      >
        <DialogContent
          showClose={false}
          onPointerDownOutside={(e) => isGenerating && e.preventDefault()}
          onEscapeKeyDown={(e) => isGenerating && e.preventDefault()}
          onInteractOutside={(e) => isGenerating && e.preventDefault()}
          className="max-w-sm"
        >
          <DialogHeader>
            <DialogTitle>PDF oluşturuluyor</DialogTitle>
            <DialogDescription>
              Katalog hazırlanıyor, lütfen bekleyin. İşlem bitince PDF yeni sekmede açılacak.
            </DialogDescription>
          </DialogHeader>
          <div className="py-4">
            <div className="flex items-center justify-center gap-3">
              <Loader2 className="h-8 w-8 shrink-0 animate-spin text-primary" />
              <div className="flex-1 space-y-2">
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">İlerleme</span>
                  <span className="font-medium tabular-nums">{progress}%</span>
                </div>
                <div className="h-2 overflow-hidden rounded-full bg-muted">
                  <div
                    className={cn(
                      "h-full rounded-full bg-primary transition-[width] duration-300"
                    )}
                    style={{ width: `${progress}%` }}
                  />
                </div>
              </div>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
