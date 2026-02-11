import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export default async function DashboardPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/panel/login");
  }

  const handleSignOut = async () => {
    "use server";
    const supabase = await createClient();
    await supabase.auth.signOut();
    redirect("/panel/login");
  };

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="flex justify-between items-center mb-8">
        <h1 className="text-4xl font-bold">Yönetim Paneli</h1>
        <form action={handleSignOut}>
          <Button type="submit" variant="outline">
            Çıkış Yap
          </Button>
        </form>
      </div>
      <Card>
        <CardHeader>
          <CardTitle>Yönetim Paneline Hoş Geldiniz</CardTitle>
          <CardDescription>
            {user.email} olarak giriş yaptınız
          </CardDescription>
        </CardHeader>
        <CardContent>
          <p className="text-muted-foreground">
            Bu korumalı bir yönetim paneli alanıdır. Sadece yetkili kullanıcılar bu sayfaya erişebilir.
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
