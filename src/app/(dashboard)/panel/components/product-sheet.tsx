"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetFooter,
} from "@/components/ui/sheet";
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
import { ImageDropzone } from "@/components/image-dropzone";
import { createProduct, updateProduct } from "@/lib/actions/products";
import type { ProductListItem } from "@/lib/actions/products";
import type { CategoryListItem } from "@/lib/actions/categories";

type ProductSheetProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  editing: ProductListItem | null;
  categories: CategoryListItem[];
};

export function ProductSheet({
  open,
  onOpenChange,
  editing,
  categories,
}: ProductSheetProps) {
  const router = useRouter();
  const [name, setName] = useState("");
  const [price, setPrice] = useState("");
  const [ioq, setIoq] = useState("1");
  const [categoryId, setCategoryId] = useState<string>("");
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const isEdit = !!editing;

  /** Keep only digits and at most one decimal separator (comma or period). */
  function sanitizePriceInput(value: string): string {
    let out = value.replace(/[^\d,.]/g, "");
    const firstSep = out.search(/[,.]/);
    if (firstSep !== -1) {
      const sep = out[firstSep];
      out = out.slice(0, firstSep + 1) + out.slice(firstSep + 1).replace(/[,.]/g, "");
    }
    return out;
  }

  function parsePriceSafe(value: string): number | null {
    const trimmed = value.trim().replace(",", ".");
    if (trimmed === "") return null;
    const n = parseFloat(trimmed);
    return Number.isFinite(n) && n >= 0 ? n : null;
  }

  function sanitizeIoqInput(value: string): string {
    const digits = value.replace(/\D/g, "");
    return digits.replace(/^0+(\d)/, "$1");
  }

  useEffect(() => {
    if (open) {
      setName(editing?.name ?? "");
      setPrice(editing?.price ?? "");
      setIoq(String(editing?.ioq ?? 1));
      setCategoryId(editing?.categoryId ?? "");
      setImageFile(null);
      setError(null);
    }
  }, [
    open,
    editing?.id,
    editing?.name,
    editing?.price,
    editing?.ioq,
    editing?.categoryId,
  ]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    const selectedCategoryId = categoryId && categoryId !== "__none__" ? categoryId : "";
    if (!selectedCategoryId) {
      setError("Kategori seçiniz.");
      return;
    }

    const priceNum = parsePriceSafe(price);
    if (priceNum === null && price.trim() !== "") {
      setError("Fiyat geçerli bir sayı olmalı (0 veya daha büyük).");
      return;
    }
    const priceStr = price.trim() === "" ? "0" : String(priceNum);

    const ioqTrim = ioq.trim();
    const ioqNum = ioqTrim === "" ? 1 : parseInt(ioqTrim, 10);
    if (!Number.isFinite(ioqNum) || ioqNum < 1) {
      setError("Birim adeti en az 1 olmalı (tam sayı).");
      return;
    }

    setLoading(true);
    const formData = new FormData();
    formData.set("name", name);
    formData.set("price", priceStr);
    formData.set("ioq", String(ioqNum));
    formData.set("categoryId", selectedCategoryId);
    if (imageFile) formData.set("image", imageFile);

    const result = isEdit
      ? await updateProduct(editing.id, formData)
      : await createProduct(formData);

    setLoading(false);
    if (result.success) {
      onOpenChange(false);
      router.refresh();
    } else {
      setError(result.error);
    }
  }

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="right" className="flex flex-col overflow-y-auto w-full">
        <SheetHeader className="border-b border-border pb-4">
          <SheetTitle>{isEdit ? "Ürün düzenle" : "Yeni ürün"}</SheetTitle>
        </SheetHeader>
        <form
          id="product-form"
          onSubmit={handleSubmit}
          className="flex flex-1 flex-col gap-4 py-4"
        >
          <div className="space-y-2">
            <Label htmlFor="prod-category">Kategori</Label>
            <Select
              value={categoryId || ""}
              onValueChange={setCategoryId}
              required
            >
              <SelectTrigger id="prod-category" aria-required>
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
          <div className="space-y-2">
            <Label htmlFor="prod-name">İsim</Label>
            <Input
              id="prod-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="prod-price">Fiyat</Label>
            <Input
              id="prod-price"
              type="text"
              inputMode="decimal"
              value={price}
              onChange={(e) => setPrice(sanitizePriceInput(e.target.value))}
              placeholder="0"
              required
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="prod-ioq">Birim adeti</Label>
            <Input
              id="prod-ioq"
              type="text"
              inputMode="numeric"
              value={ioq}
              onChange={(e) => setIoq(sanitizeIoqInput(e.target.value))}
              placeholder="1"
              aria-describedby="prod-ioq-hint"
            />
            <p id="prod-ioq-hint" className="text-xs text-muted-foreground">
              Sepete ilk ekleme ve +/- bu adede göre; elle girilen adet bu katlara yuvarlanır.
            </p>
          </div>
          <div className="space-y-2">
            <Label>Görsel</Label>
            <ImageDropzone value={imageFile} onChange={setImageFile} />
            {isEdit && editing?.image && !imageFile && (
              <p className="text-xs text-muted-foreground">
                Mevcut görsel korunacak. Değiştirmek için yeni görsel yükleyin.
              </p>
            )}
          </div>
          {error && (
            <p className="text-sm text-destructive" role="alert">
              {error}
            </p>
          )}
        </form>
        <SheetFooter className="gap-2">
          <Button
            type="button"
            variant="outline"
            onClick={() => onOpenChange(false)}
            className="w-full"
          >
            İptal
          </Button>
          <Button form="product-form" type="submit" disabled={loading} className="w-full">
            {loading
              ? isEdit
                ? "Kaydediliyor…"
                : "Oluşturuluyor…"
              : isEdit
                ? "Güncelle"
                : "Oluştur"}
          </Button>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
}
