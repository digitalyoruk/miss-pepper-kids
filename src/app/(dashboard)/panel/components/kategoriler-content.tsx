"use client";

import { useState } from "react";
import Image from "next/image";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import Pagination from "@/components/pagination";
import { CategorySheet } from "./category-sheet";
import type { CategoryListItem } from "@/lib/actions/categories";
import { TbPlus } from "react-icons/tb";

const PAGE_SIZE = 10;

type KategorilerContentProps = {
  categories: CategoryListItem[];
  totalCount: number;
  page: number;
};

function buildPageUrl(page: number): string {
  if (page <= 1) return "/panel/kategoriler";
  return `/panel/kategoriler?page=${page}`;
}

export function KategorilerContent({
  categories,
  totalCount,
  page,
}: KategorilerContentProps) {
  const [sheetOpen, setSheetOpen] = useState(false);
  const [editing, setEditing] = useState<CategoryListItem | null>(null);

  const totalPages = Math.max(1, Math.ceil(totalCount / PAGE_SIZE));
  const from = totalCount === 0 ? 0 : (page - 1) * PAGE_SIZE + 1;
  const to = Math.min(page * PAGE_SIZE, totalCount);

  return (
    <>
      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <h1 className="text-2xl font-bold">Kategoriler</h1>
        <Button
          onClick={() => {
            setEditing(null);
            setSheetOpen(true);
          }}
        >
          <TbPlus />
          Yeni kategori
        </Button>
      </div>

      {categories.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-16 text-center">
            <p className="text-muted-foreground">Henüz kategori yok.</p>
            <Button
              className="mt-4"
              onClick={() => {
                setEditing(null);
                setSheetOpen(true);
              }}
            >
              Yeni kategori
            </Button>
          </CardContent>
        </Card>
      ) : (
        <>
          <Card className="border-border">
            <CardContent className="p-0">
              <div className="overflow-x-auto">
                <table className="w-full text-left">
                  <thead>
                    <tr className="border-b border-border bg-muted/50">
                      <th className="p-3 font-medium">İsim</th>
                      <th className="p-3 font-medium w-[100px]">İşlem</th>
                    </tr>
                  </thead>
                  <tbody>
                    {categories.map((cat) => (
                      <tr key={cat.id} className="border-b border-border last:border-0">
                        <td className="p-3 font-medium text-sm">{cat.name}</td>
                        <td className="p-3">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => {
                              setEditing(cat);
                              setSheetOpen(true);
                            }}
                          >
                            Düzenle
                          </Button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>

          <div className="mt-4 flex flex-col items-center gap-4 md:flex-row md:items-center md:justify-between">
            <p className="text-sm text-muted-foreground text-center md:w-full md:text-left">
              {totalCount === 0
                ? "0 kategori"
                : `${from}-${to} / ${totalCount} kategori`}
            </p>
            <Pagination
              className="w-fit"
              currentPage={page}
              totalPages={totalPages}
              getPageUrl={buildPageUrl}
            />
          </div>
        </>
      )}

      <CategorySheet
        open={sheetOpen}
        onOpenChange={setSheetOpen}
        editing={editing}
      />
    </>
  );
}
