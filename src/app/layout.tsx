import type { Metadata } from "next";
import { DM_Sans, Geist_Mono } from "next/font/google";
import { NuqsAdapter } from "nuqs/adapters/next/app";
import { Toaster } from "sonner";
import "./globals.css";

const dmSans = DM_Sans({
  variable: "--font-dm-sans",
  subsets: ["latin", "latin-ext"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Miss Pepper Kids",
  description: "Kids Fashion — B2B katalog ve sipariş",
  icons: {
    icon: [{ url: "/favicon.png", type: "image/png" }, { url: "/icon.png" }],
    apple: [{ url: "/apple-icon.png" }],
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="tr" className="light" suppressHydrationWarning>
      <body
        className={`${dmSans.variable} ${geistMono.variable} antialiased bg-background text-foreground`}
      >
        <NuqsAdapter>
          {children}
          <Toaster
            position="bottom-center"
            richColors
            closeButton
            mobileOffset={{ left: 10, right: 10, bottom: 80 }}
          />
        </NuqsAdapter>
      </body>
    </html>
  );
}
