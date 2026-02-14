import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getProductsForPanel } from "@/lib/actions/products";
import { getCategoriesForSelect } from "@/lib/actions/categories";
import { UrunlerContent } from "../../components/urunler-content";

const PAGE_SIZE = 10;

export const dynamic = "force-dynamic";

interface UrunlerPageProps {
  searchParams: Promise<{
    page?: string;
    q?: string;
    kategori?: string;
    sort?: string;
  }>;
}

export default async function UrunlerPage({ searchParams }: UrunlerPageProps) {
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
  const categoryId = (params.kategori ?? "").trim() || undefined;
  const sort = (params.sort ?? "").trim() || undefined;

  const [{ products, totalCount, page: currentPage }, categories] =
    await Promise.all([
      getProductsForPanel({
        page,
        pageSize: PAGE_SIZE,
        q: q || undefined,
        categoryId,
        sort,
      }),
      getCategoriesForSelect(),
    ]);

  return (
    <div className="container mx-auto px-4 py-8">
      <UrunlerContent
        products={products}
        totalCount={totalCount}
        page={currentPage}
        categories={categories}
        currentSort={params.sort ?? "newest"}
      />
    </div>
  );
}
