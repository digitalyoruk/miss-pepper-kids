import { Fragment } from "react";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getOrdersList } from "@/lib/actions/orders";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Pagination,
  PaginationContent,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from "@/components/ui/pagination";
import { Card, CardContent } from "@/components/ui/card";
import { OrdersTable } from "@/app/(dashboard)/panel/orders-table";
import { Search, Package } from "lucide-react";

const PAGE_SIZE = 10;

interface PanelPageProps {
  searchParams: Promise<{ page?: string; q?: string }>;
}

export default async function DashboardPage({ searchParams }: PanelPageProps) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/panel/login");
  }

  const params = await searchParams;
  const page = Math.max(1, parseInt(params.page ?? "1", 10) || 1);
  const q = (params.q ?? "").trim();

  const { orders, totalCount, page: currentPage, pageSize } = await getOrdersList({
    page,
    pageSize: PAGE_SIZE,
    q: q || undefined,
  });

  const totalPages = Math.max(1, Math.ceil(totalCount / pageSize));
  const from = totalCount === 0 ? 0 : (currentPage - 1) * pageSize + 1;
  const to = Math.min(currentPage * pageSize, totalCount);

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <h1 className="text-2xl font-bold">Siparişler</h1>
        <form
          method="get"
          action="/panel"
          className="flex flex-col gap-2 sm:flex-row sm:items-end"
        >
          <input type="hidden" name="page" value="1" />
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="search" className="sr-only">
              Ara (firma, referans, telefon, e-posta, not)
            </Label>
            <div className="relative">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                id="search"
                name="q"
                type="search"
                placeholder="Firma, referans no, telefon..."
                defaultValue={q}
                className="pl-9 min-w-[320px]"
                autoComplete="off"
              />
            </div>
          </div>
          <Button type="submit" variant="secondary">
            Ara
          </Button>
        </form>
      </div>

      {orders.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-16 text-center">
            <Package className="h-12 w-12 text-muted-foreground mb-4" />
            <p className="text-muted-foreground">
              {q ? "Aramanızla eşleşen sipariş yok." : "Henüz sipariş yok."}
            </p>
          </CardContent>
        </Card>
      ) : (
        <>
          <Card className="border-border">
            <OrdersTable orders={orders} />
          </Card>

          <div className="mt-4 flex flex-row items-center justify-between gap-4">
            <p className="text-sm text-muted-foreground w-full">
              {totalCount === 0
                ? "0 sipariş"
                : `${from}-${to} / ${totalCount} sipariş`}
            </p>
            <Pagination className="w-fit">
              <PaginationContent>
                <PaginationItem>
                  <PaginationPrevious
                    href={currentPage <= 1 ? buildPageUrl(1, q) : buildPageUrl(currentPage - 1, q)}
                    aria-disabled={currentPage <= 1}
                    className={
                      currentPage <= 1
                        ? "pointer-events-none opacity-50"
                        : undefined
                    }
                  />
                </PaginationItem>
                {Array.from({ length: totalPages }, (_, i) => i + 1)
                  .filter((p) => {
                    if (totalPages <= 7) return true;
                    if (p === 1 || p === totalPages) return true;
                    if (Math.abs(p - currentPage) <= 1) return true;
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
                          href={buildPageUrl(p, q)}
                          isActive={p === currentPage}
                        >
                          {p}
                        </PaginationLink>
                      </PaginationItem>
                    </Fragment>
                  ))}
                <PaginationItem>
                  <PaginationNext
                    href={
                      currentPage >= totalPages
                        ? buildPageUrl(totalPages, q)
                        : buildPageUrl(currentPage + 1, q)
                    }
                    aria-disabled={currentPage >= totalPages}
                    className={
                      currentPage >= totalPages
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
    </div>
  );
}

function buildPageUrl(page: number, q: string): string {
  const params = new URLSearchParams();
  if (page > 1) params.set("page", String(page));
  if (q) params.set("q", q);
  const s = params.toString();
  return s ? `/panel?${s}` : "/panel";
}
