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
import { ImageDropzone } from "@/components/image-dropzone";
import { createCategory, updateCategory } from "@/lib/actions/categories";
import type { CategoryListItem } from "@/lib/actions/categories";

type CategorySheetProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  editing: CategoryListItem | null;
};

export function CategorySheet({
  open,
  onOpenChange,
  editing,
}: CategorySheetProps) {
  const router = useRouter();
  const [name, setName] = useState(editing?.name ?? "");
  const [slug, setSlug] = useState(editing?.slug ?? "");
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const isEdit = !!editing;

  useEffect(() => {
    if (open) {
      setName(editing?.name ?? "");
      setSlug(editing?.slug ?? "");
      setImageFile(null);
      setError(null);
    }
  }, [open, editing?.id, editing?.name, editing?.slug]);

  function resetForm() {
    setName(editing?.name ?? "");
    setSlug(editing?.slug ?? "");
    setImageFile(null);
    setError(null);
  }

  function handleOpenChange(next: boolean) {
    if (!next) resetForm();
    onOpenChange(next);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    const formData = new FormData();
    formData.set("name", name);
    formData.set("slug", slug);
    if (imageFile) formData.set("image", imageFile);

    const result = isEdit
      ? await updateCategory(editing.id, formData)
      : await createCategory(formData);

    setLoading(false);
    if (result.success) {
      handleOpenChange(false);
      router.refresh();
    } else {
      setError(result.error);
    }
  }

  return (
    <Sheet open={open} onOpenChange={handleOpenChange}>
      <SheetContent side="right" className="flex flex-col overflow-y-auto w-full">
        <SheetHeader className="border-b border-border pb-4">
          <SheetTitle>
            {isEdit ? "Kategori düzenle" : "Yeni kategori"}
          </SheetTitle>
        </SheetHeader>
        <form
          id="category-form"
          onSubmit={handleSubmit}
          className="flex flex-1 flex-col gap-4 py-4"
        >
          <div className="space-y-2">
            <Label htmlFor="cat-name">İsim</Label>
            <Input
              id="cat-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="cat-slug">Uzantı</Label>
            <Input
              id="cat-slug"
              value={slug}
              onChange={(e) => setSlug(e.target.value)}
              required
            />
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
            onClick={() => handleOpenChange(false)}
            className="w-full"
          >
            İptal
          </Button>
          <Button form="category-form" type="submit" disabled={loading} className="w-full">
            {loading ? "Kaydediliyor…" : isEdit ? "Güncelle" : "Oluştur"}
          </Button>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
}
