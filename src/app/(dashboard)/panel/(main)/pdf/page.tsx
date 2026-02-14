import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { PdfCatalogContent } from "./pdf-catalog-content";

export default async function PdfKatalogPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/panel/giris");
  }

  return <PdfCatalogContent />;
}
