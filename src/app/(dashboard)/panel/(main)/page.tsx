import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getOrdersList } from "@/lib/actions/orders";
import Pagination from "@/components/pagination";
import { Card, CardContent } from "@/components/ui/card";
import { OrdersTable } from "@/app/(dashboard)/panel/components/orders-table";
import { PanelOrdersSearch } from "@/app/(dashboard)/panel/components/panel-orders-search";
import { Package } from "lucide-react";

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
    redirect("/panel/giris");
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
        <PanelOrdersSearch initialQ={q} />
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
          <OrdersTable orders={orders} />

          <div className="mt-4 flex flex-col items-center gap-4 md:flex-row md:items-center md:justify-between">
            <p className="text-sm text-muted-foreground text-center md:w-full md:text-left">
              {totalCount === 0
                ? "0 sipariş"
                : `${from}-${to} / ${totalCount} sipariş`}
            </p>
            <Pagination
              className="w-fit"
              currentPage={currentPage}
              totalPages={totalPages}
              getPageUrl={(p) => buildPageUrl(p, q)}
            />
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
