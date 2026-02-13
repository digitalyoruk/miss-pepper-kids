import { createClient } from "@/lib/supabase/server";
import { notFound } from "next/navigation";
import Link from "next/link";
import { Button } from "@/components/ui/button";

interface SiparisPageProps {
  searchParams: Promise<{ ref?: string }>;
}

export default async function SiparisPage({ searchParams }: SiparisPageProps) {
  const { ref: refParam } = await searchParams;
  if (!refParam?.trim()) {
    notFound();
  }

  const supabase = await createClient();
  const { data: order, error } = await supabase
    .from("order")
    .select("id, reference_number, name, phone, email, note, created_at")
    .eq("reference_number", refParam.trim())
    .limit(1)
    .maybeSingle();

  if (error || !order) {
    notFound();
  }

  const d = new Date(order.created_at);
  const dateStr = d.toLocaleDateString("tr-TR", { dateStyle: "long" });
  const timeStr = d.toLocaleTimeString("tr-TR", {
    hour: "2-digit",
    minute: "2-digit",
  });
  const createdAtFormatted = `${dateStr}, ${timeStr}`;

  return (
    <div className="container mx-auto px-4 py-12 max-w-2xl">
      <h1 className="text-2xl font-bold mb-6">Sipariş detayları</h1>
      <div className="rounded-lg border border-border bg-card p-6 space-y-4">
        <p>
          <span className="text-muted-foreground font-medium">Referans no:</span>{" "}
          <span className="font-mono font-semibold">{order.reference_number}</span>
        </p>
        <p>
          <span className="text-muted-foreground font-medium">Firma / İsim:</span>{" "}
          {order.name}
        </p>
        <p>
          <span className="text-muted-foreground font-medium">Telefon:</span>{" "}
          {order.phone}
        </p>
        {order.email && (
          <p>
            <span className="text-muted-foreground font-medium">E-posta:</span>{" "}
            {order.email}
          </p>
        )}
        {order.note && (
          <p>
            <span className="text-muted-foreground font-medium">Not:</span>{" "}
            {order.note}
          </p>
        )}
        <p>
          <span className="text-muted-foreground font-medium">Tarih:</span>{" "}
          {createdAtFormatted}
        </p>
      </div>
      <div className="mt-8">
        <Button asChild variant="outline">
          <Link href="/">Ana sayfaya dön</Link>
        </Button>
      </div>
    </div>
  );
}
