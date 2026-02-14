import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { FileText } from "lucide-react";

export default async function PdfKatalogPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/panel/giris");
  }

  return (
    <div className="container mx-auto px-3 py-8 sm:px-4">
      <div className="flex min-h-[50vh] flex-col items-center justify-center rounded-lg border border-dashed border-gray-300 bg-gray-50/50 p-12 text-center">
        <FileText className="mb-4 h-16 w-16 text-gray-400" />
        <h1 className="text-xl font-semibold text-foreground sm:text-2xl">
          PDF Katalog
        </h1>
        <p className="mt-2 text-muted-foreground">Yakında burada olacak.</p>
      </div>
    </div>
  );
}
