import Link from "next/link";
import { Button } from "@/components/ui/button";
import { CheckCircle2 } from "lucide-react";

export default function SiparisBasariliPage() {
  return (
    <div className="container mx-auto px-4 py-16 flex flex-col items-center justify-center min-h-[60vh] text-center">
      <CheckCircle2 className="h-16 w-16 text-green-600 mb-6" aria-hidden />
      <h1 className="text-2xl font-bold mb-2">Siparişiniz alındı</h1>
      <p className="text-muted-foreground mb-8 max-w-md">
        Siparişiniz başarıyla oluşturuldu. En kısa sürede sizinle iletişime geçeceğiz.
      </p>
      <Button asChild>
        <Link href="/">Ana sayfaya dön</Link>
      </Button>
    </div>
  );
}
