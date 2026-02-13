import { Suspense } from "react";
import Image from "next/image";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { FaWhatsapp } from "react-icons/fa";
import { CartButton, CartDrawer } from "@/components/cart";
import SearchBar from "@/components/search-bar";

export default function Header() {
  return (
    <header className="sticky top-0 z-50 w-full border-b border-gray-200 bg-white">
      <div className="container mx-auto px-4">
        <div className="flex py-3 items-center justify-between gap-4">
          {/* Logo on left */}
          <Link href="/" className="flex items-center shrink-0">
            <Image
              src="/logo.jpg"
              alt="Logo"
              width={100}
              height={100}
              className="h-full"
            />
          </Link>

          {/* Cart and WhatsApp icons on right */}
          <div className="flex items-center gap-2 shrink-0">
            {/* Search bar */}
            <SearchBar />      
            {/* Contact Button*/}
            <a
              href="https://wa.me/905412136063"
              target="_blank"
              rel="noopener noreferrer"
            >
              <Button variant="outline" size="sm">
                <FaWhatsapp className="h-5 w-5" />
                İletişim
              </Button>
            </a>
            <Suspense fallback={null}>
              <CartButton />
            </Suspense>
          </div>
        </div>
      </div>
      <Suspense fallback={null}>
        <CartDrawer />
      </Suspense>
    </header>
  );
}
