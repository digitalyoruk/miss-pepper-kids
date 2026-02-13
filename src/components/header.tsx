import React, { Suspense } from "react";
import Image from "next/image";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { FaWhatsapp } from "react-icons/fa";
import { CartButton, CartDrawer } from "@/components/cart";
import SearchBar from "@/components/search-bar";

type HeaderProps = {
  showPanelBanner?: boolean;
};

function Header({ showPanelBanner = false }: HeaderProps) {
  return (
    <header className="sticky top-0 z-50 w-full border-b border-gray-200 bg-white">
      {showPanelBanner && (
        <div className="bg-primary/10 text-primary border-b border-gray-200 px-4 py-1.5 text-center text-sm">
          <Link
            href="/panel"
            className="font-medium hover:underline"
          >
            Panele git →
          </Link>
        </div>
      )}
      {/* ——— MOBILE (below md) ——— */}
      <div className="md:hidden">
        <div className="container mx-auto px-3 py-3">
          <div className="flex items-center justify-between gap-2">
            <Link href="/" className="shrink-0">
              <Image
                src="/logo.jpg"
                alt="Logo"
                width={100}
                height={100}
                className="h-10 w-auto object-contain"
              />
            </Link>
            <div className="flex items-center gap-2 shrink-0">
              <a
                href="https://wa.me/905412136063"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="WhatsApp ile iletişim"
              >
                <Button variant="outline" size="icon" className="h-9 w-9">
                  <FaWhatsapp className="h-5 w-5" />
                </Button>
              </a>
              <Suspense fallback={null}>
                <CartButton />
              </Suspense>
            </div>
          </div>
          <div className="pt-2 pb-1">
            <SearchBar />
          </div>
        </div>
      </div>

      {/* ——— DESKTOP (md and up) ——— */}
      <div className="hidden md:block">
        <div className="container mx-auto px-4 py-3">
          <div className="flex items-center justify-between gap-4">
            <Link href="/" className="shrink-0">
              <Image
                src="/logo.jpg"
                alt="Logo"
                width={100}
                height={100}
                className="h-12 w-auto object-contain"
              />
            </Link>
            <div className="flex items-center gap-2 shrink-0">
              <SearchBar />
              <a
                href="https://wa.me/905412136063"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="WhatsApp ile iletişim"
              >
                <Button variant="outline" size="sm">
                  <FaWhatsapp className="h-5 w-5" />
                  <span className="ml-1.5">İletişim</span>
                </Button>
              </a>
              <Suspense fallback={null}>
                <CartButton />
              </Suspense>
            </div>
          </div>
        </div>
      </div>

      <Suspense fallback={null}>
        <CartDrawer />
      </Suspense>
    </header>
  );
}

export default Header;
