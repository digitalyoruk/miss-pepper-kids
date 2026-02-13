import Image from "next/image";
import Link from "next/link";
import { Mail, Phone, Globe, LayoutGrid } from "lucide-react";
import { FaWhatsapp } from "react-icons/fa";

const contactItems = [
  {
    icon: Mail,
    href: "mailto:elifisegitimi@gmail.com",
    text: "elifisegitimi@gmail.com",
  },
  {
    icon: Phone,
    href: "tel:+905412136063",
    text: "+90 541 213 60 63",
  },
  {
    icon: FaWhatsapp,
    href: "https://wa.me/905412136063",
    text: "WhatsApp",
  },
  {
    icon: Globe,
    href: "https://elifistoc.com.tr/",
    text: "https://elifistoc.com.tr/",
  },
];

export default function Footer() {
  const currentYear = new Date().getFullYear();

  return (
    <footer className="mt-auto w-full border-t border-gray-200 bg-gray-50/80">
      <div className="container mx-auto px-5 py-10 sm:px-4 sm:py-8">
        {/* Top section: logo + contact */}
        <div className="flex flex-col items-center gap-8 sm:flex-row sm:items-center sm:justify-between">
          <Link href="/" className="shrink-0">
            <Image
              src="/logo.jpg"
              alt="Elif İş Eğitimi"
              width={120}
              height={120}
              className="h-12 w-auto sm:h-16 object-contain"
            />
          </Link>
          <div className="text-center sm:text-right min-w-0 w-full sm:w-auto">
            <h3 className="mb-2 sm:mb-3 text-sm sm:text-base font-semibold text-gray-800">İletişim</h3>
            <ul className="flex flex-col items-center sm:items-end gap-2 sm:gap-2 text-gray-600 text-sm sm:text-base">
              {contactItems.map(({ icon: Icon, href, text }) => (
                <li key={href} className="min-w-0">
                  <a
                    href={href}
                    target={href.startsWith("http") ? "_blank" : undefined}
                    rel={href.startsWith("http") ? "noopener noreferrer" : undefined}
                    className="inline-flex items-center gap-2 hover:text-gray-900 break-all sm:break-normal"
                  >
                    <Icon className="h-4 w-4 shrink-0 flex-shrink-0" />
                    <span className="truncate">{text}</span>
                  </a>
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* Divider */}
        <div className="my-6 sm:my-6 border-t border-gray-200" />

        {/* Bottom section: copyright + attribution */}
        <div className="flex flex-col items-center gap-4 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-xs sm:text-sm text-gray-600 text-center sm:text-left">
            © {currentYear} ELİF İŞ EĞİTİMİ - Tüm hakları saklıdır.
          </p>
          <a
            href="https://ecatalog.com.tr"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center justify-center gap-2 rounded-md border border-gray-200 bg-white/80 px-3 py-2 text-xs sm:text-sm text-gray-700 transition-colors hover:bg-gray-100 font-bold tracking-tight flex-wrap shadow-sm"
          >
            <Image src="/ecatalog-icon.svg" alt="eCatalog" width={16} height={16} className="shrink-0" />
            <span>eCatalog tarafından geliştirildi</span>
          </a>
        </div>
      </div>
    </footer>
  );
}
