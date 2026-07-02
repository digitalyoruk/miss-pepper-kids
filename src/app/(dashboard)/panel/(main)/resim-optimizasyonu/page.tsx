import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { ImageOptimizerContent } from "./image-optimizer-content";

export const dynamic = "force-dynamic";

export default async function ResimOptimizasyonuPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/panel/giris");
  }

  return (
    <div className="container mx-auto px-4 py-8">
      <ImageOptimizerContent />
    </div>
  );
}
