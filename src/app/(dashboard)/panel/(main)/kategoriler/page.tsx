import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getCategoriesForPanel } from "@/lib/actions/categories";
import { KategorilerContent } from "../../components/kategoriler-content";

const PAGE_SIZE = 10;

interface KategorilerPageProps {
  searchParams: Promise<{ page?: string }>;
}

export default async function KategorilerPage({
  searchParams,
}: KategorilerPageProps) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/panel/giris");
  }

  const params = await searchParams;
  const page = Math.max(1, parseInt(params.page ?? "1", 10) || 1);

  const { categories, totalCount, page: currentPage } =
    await getCategoriesForPanel({ page, pageSize: PAGE_SIZE });

  return (
    <div className="container mx-auto px-4 py-8">
      <KategorilerContent
        categories={categories}
        totalCount={totalCount}
        page={currentPage}
      />
    </div>
  );
}
