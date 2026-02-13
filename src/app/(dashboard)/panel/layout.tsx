import { redirect } from "next/navigation";
import Image from "next/image";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { Button } from "@/components/ui/button";

async function signOut() {
  "use server";
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/panel/login");
}

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-screen">
      <header className="sticky top-0 z-50 w-full border-b border-gray-200 bg-white">
        <div className="container mx-auto px-4 py-3">
          <div className="flex items-center justify-between">
            <Link href="/panel" className="shrink-0">
              <Image
                src="/logo.jpg"
                alt="Logo"
                width={100}
                height={100}
                className="h-10 w-auto object-contain md:h-12"
              />
            </Link>
            <div className="flex items-center gap-2">
              <Button variant="outline" asChild>
                <Link href="/">Mağazaya git</Link>
              </Button>
              <form action={signOut}>
                <Button type="submit" variant="default">
                  Çıkış yap
                </Button>
              </form>
            </div>
          </div>
        </div>
      </header>
      {children}
    </div>
  );
}
