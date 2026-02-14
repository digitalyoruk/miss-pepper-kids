"use client";

import { Fragment, useState } from "react";
import Image from "next/image";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  Pagination,
  PaginationContent,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from "@/components/ui/pagination";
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
            <Pagination className="w-fit">
              <PaginationContent>
                <PaginationItem>
                  <PaginationPrevious
                    href={page <= 1 ? buildPageUrl(1) : buildPageUrl(page - 1)}
                    aria-disabled={page <= 1}
                    className={
                      page <= 1 ? "pointer-events-none opacity-50" : undefined
                    }
                  />
                </PaginationItem>
                {Array.from({ length: totalPages }, (_, i) => i + 1)
                  .filter((p) => {
                    if (totalPages <= 7) return true;
                    if (p === 1 || p === totalPages) return true;
                    if (Math.abs(p - page) <= 1) return true;
                    return false;
                  })
                  .map((p, idx, arr) => (
                    <Fragment key={p}>
                      {idx > 0 && arr[idx - 1] !== p - 1 ? (
                        <PaginationItem>
                          <span className="flex h-9 w-9 items-center justify-center px-1 text-muted-foreground">
                            …
                          </span>
                        </PaginationItem>
                      ) : null}
                      <PaginationItem>
                        <PaginationLink
                          href={buildPageUrl(p)}
                          isActive={p === page}
                        >
                          {p}
                        </PaginationLink>
                      </PaginationItem>
                    </Fragment>
                  ))}
                <PaginationItem>
                  <PaginationNext
                    href={
                      page >= totalPages
                        ? buildPageUrl(totalPages)
                        : buildPageUrl(page + 1)
                    }
                    aria-disabled={page >= totalPages}
                    className={
                      page >= totalPages
                        ? "pointer-events-none opacity-50"
                        : undefined
                    }
                  />
                </PaginationItem>
              </PaginationContent>
            </Pagination>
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
