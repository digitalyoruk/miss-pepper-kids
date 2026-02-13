"use client";

import { useRouter } from "next/navigation";
import type { SortValue } from "@/lib/sort";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { cn } from "@/lib/utils";

const SORT_OPTIONS: { value: SortValue; label: string }[] = [
  { value: "newest", label: "Varsayılan sıralama" },
  { value: "oldest", label: "Önce eski ürünler" },
  { value: "updated", label: "Önce yeni güncellenenler" },
  { value: "a-z", label: "A'dan Z'ye" },
  { value: "z-a", label: "Z'den A'ya" },
];

interface ProductSortSelectProps {
  currentSort: SortValue;
  /** Base URL with existing query params except page (e.g. /arama?q=foo or /elektronik) */
  basePath: string;
  className?: string;
}

export function ProductSortSelect({
  currentSort,
  basePath,
  className,
}: ProductSortSelectProps) {
  const router = useRouter();

  function handleChange(value: SortValue) {
    const sep = basePath.includes("?") ? "&" : "?";
    const url = `${basePath}${sep}sort=${value}`;
    router.push(url);
  }

  return (
    <Select value={currentSort} onValueChange={handleChange}>
      <SelectTrigger
        className={cn("min-w-[180px]", className)}
        aria-label="Sıralama"
      >
        <SelectValue placeholder="Sıralama" />
      </SelectTrigger>
      <SelectContent>
        {SORT_OPTIONS.map((opt) => (
          <SelectItem key={opt.value} value={opt.value}>
            {opt.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
