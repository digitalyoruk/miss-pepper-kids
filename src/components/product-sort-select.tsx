"use client";

import { useRouter } from "next/navigation";
import type { SortValue } from "@/lib/sort";

const SORT_OPTIONS: { value: SortValue; label: string }[] = [
  { value: "newest", label: "Varsayılan" },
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
    <select
      value={currentSort}
      onChange={(e) => handleChange(e.target.value as SortValue)}
      className={className}
      aria-label="Sıralama"
    >
      {SORT_OPTIONS.map((opt) => (
        <option key={opt.value} value={opt.value}>
          {opt.label}
        </option>
      ))}
    </select>
  );
}
