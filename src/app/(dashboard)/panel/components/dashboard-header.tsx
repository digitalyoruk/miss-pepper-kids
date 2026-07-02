"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { Menu } from "lucide-react";

type DashboardHeaderProps = {
  signOut: () => Promise<void>;
};

export function DashboardHeader({ signOut }: DashboardHeaderProps) {
  const [open, setOpen] = useState(false);

  const navLinks = [
    { href: "/panel", label: "Siparişler" },
    { href: "/panel/kategoriler", label: "Kategoriler" },
    { href: "/panel/urunler", label: "Ürünler" },
    { href: "/panel/pdf", label: "PDF Katalog" },
    { href: "/panel/resim-optimizasyonu", label: "Resim Optimizasyonu" },
  ];

  return (
    <header className="sticky top-0 z-50 w-full border-b border-gray-200 bg-white">
      <div className="container mx-auto px-3 py-3 sm:px-4">
        <div className="flex items-center justify-between gap-2">
          <Link href="/panel" className="shrink-0">
            <Image
              src="/logo.jpg"
              alt="Logo"
              width={100}
              height={100}
              className="h-10 w-auto object-contain md:h-12"
            />
          </Link>

          {/* Desktop nav */}
          <div className="hidden md:flex md:items-center md:gap-2">
            <Link
              href="/panel"
              className="mr-2 text-sm text-foreground hover:underline"
            >
              Siparişler
            </Link>
            <Link
              href="/panel/kategoriler"
              className="mr-2 text-sm text-foreground hover:underline"
            >
              Kategoriler
            </Link>
            <Link
              href="/panel/urunler"
              className="mr-2 text-sm text-foreground hover:underline"
            >
              Ürünler
            </Link>
            <Link
              href="/panel/pdf"
              className="mr-2 text-sm text-foreground hover:underline"
            >
              PDF Katalog
            </Link>
            <Link
              href="/panel/resim-optimizasyonu"
              className="mr-2 text-sm text-foreground hover:underline"
            >
              Resim Optimizasyonu
            </Link>
            <Button variant="outline" size="sm" asChild>
              <Link href="/">Mağazaya git</Link>
            </Button>
            <form action={signOut}>
              <Button type="submit" variant="default" size="sm">
                Çıkış yap
              </Button>
            </form>
          </div>

          {/* Mobile menu */}
          <div className="flex items-center gap-2 md:hidden">
            <Sheet open={open} onOpenChange={setOpen}>
              <SheetTrigger asChild>
                <Button variant="ghost" size="icon" aria-label="Menüyü aç">
                  <Menu className="h-6 w-6" />
                </Button>
              </SheetTrigger>
              <SheetContent>
                <SheetHeader>
                  <SheetTitle>Menü</SheetTitle>
                </SheetHeader>
                <nav className="mt-6 flex flex-col gap-1">
                  {navLinks.map(({ href, label }) => (
                    <Link
                      key={href}
                      href={href}
                      className="rounded-lg px-3 py-2.5 text-base font-medium text-foreground hover:bg-muted"
                      onClick={() => setOpen(false)}
                    >
                      {label}
                    </Link>
                  ))}
                  <Button variant="outline" size="sm" asChild className="mt-2">
                    <Link href="/">Mağazaya git</Link>
                  </Button>
                  <form action={signOut}>
                    <Button
                      type="submit"
                      variant="default"
                      className="w-full justify-center mt-2"
                    >
                      Çıkış yap
                    </Button>
                  </form>
                </nav>
              </SheetContent>
            </Sheet>
          </div>
        </div>
      </div>
    </header>
  );
}
