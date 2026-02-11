import Image from "next/image";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { ShoppingCart } from "lucide-react";
import { FaWhatsapp } from "react-icons/fa";

export default function Header() {
  return (
    <header className="sticky top-0 z-50 w-full border-b border-gray-200 bg-white">
      <div className="container mx-auto px-4">
        <div className="flex py-3 items-center justify-between">
          {/* Logo on left */}
          <Link href="/" className="flex items-center">
            <Image
              src="/logo.jpg"
              alt="Logo"
              width={100}
              height={100}
              className="h-full"
            />
          </Link>

          {/* Cart and WhatsApp icons on right */}
          <div className="flex items-center gap-2">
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
            <Link href="/sepet">
              <Button size="sm">
                <ShoppingCart className="h-5 w-5" />
                Sepet
              </Button>
            </Link>
          </div>
        </div>
      </div>
    </header>
  );
}
