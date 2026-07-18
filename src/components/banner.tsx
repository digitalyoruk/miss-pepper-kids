import Link from "next/link";

const WHATSAPP_NUMBER = "905441054777"; // +90 544 105 47 77

export default function Banner() {
  return (
    <section
      className="relative w-full overflow-hidden rounded-2xl bg-[#0f172a] text-white shadow-xl"
      aria-label="Mağaza bilgileri"
    >
      {/* Subtle grid / noise for depth */}
      <div
        className="absolute inset-0 opacity-[0.03]"
        style={{
          backgroundImage: `url("data:image/svg+xml,%3Csvg width='60' height='60' viewBox='0 0 60 60' xmlns='http://www.w3.org/2000/svg'%3E%3Cg fill='none' fill-rule='evenodd'%3E%3Cg fill='%23ffffff' fill-opacity='1'%3E%3Cpath d='M36 34v-4h-2v4h-4v2h4v4h2v-4h4v-2h-4zm0-30V0h-2v4h-4v2h4v4h2V6h4V4h-4zM6 34v-4H4v4H0v2h4v4h2v-4h4v-2H6zM6 4V0H4v4H0v2h4v4h2V6h4V4H6z'/%3E%3C/g%3E%3C/g%3E%3C/svg%3E")`,
        }}
      />
      {/* Gradient glow behind CTA */}
      <div className="absolute -right-20 -top-20 h-48 w-48 rounded-full bg-[#25D366]/20 blur-3xl" />
      <div className="absolute -bottom-12 -left-12 h-32 w-32 rounded-full bg-sky-500/10 blur-2xl" />

      <div className="relative mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-10 lg:px-8 lg:py-12">
        <div className="flex flex-col items-center gap-8 lg:flex-row lg:items-center lg:justify-between lg:gap-12">
          {/* Left: Copy */}
          <div className="space-y-5 text-center lg:text-left">
            <div className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/5 px-3 py-1 text-xs font-medium uppercase tracking-wider text-sky-200/90">
              MISS PEPPER KIDS
            </div>
            <div className="space-y-3">
              <p className="text-lg font-medium text-slate-300 sm:text-xl">
                Kids Fashion —{" "}
                <span className="inline-flex items-baseline gap-1 rounded-md bg-amber-400/20 px-2 py-0.5 font-bold text-amber-300">
                  B2B Demo
                </span>
              </p>
              <p className="max-w-md text-base leading-relaxed text-slate-400 sm:text-lg">
                İstanbul merkezli çocuk giyim koleksiyonu. Wholesale prices in USD.
              </p>
            </div>
          </div>

          {/* Right: WhatsApp CTA */}
          <div className="flex shrink-0 flex-col items-center gap-3 lg:items-end">
            <p className="text-xs font-medium uppercase text-white tracking-wider text-slate-500">
              DETAYLI BİLGİ İÇİN ULAŞIN
            </p>
            <Link
              href={`https://wa.me/${WHATSAPP_NUMBER}`}
              target="_blank"
              rel="noopener noreferrer"
              className="group relative inline-flex items-center gap-3 rounded-2xl bg-[#25D366] px-6 py-4 text-base font-semibold text-white shadow-lg shadow-[#25D366]/25 transition-all duration-200 hover:scale-[1.02] hover:shadow-[#25D366]/40 focus:outline-none focus:ring-2 focus:ring-[#25D366] focus:ring-offset-2 focus:ring-offset-[#0f172a]"
            >
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/20 transition group-hover:bg-white/30">
                <svg
                  className="h-5 w-5"
                  fill="currentColor"
                  viewBox="0 0 24 24"
                  aria-hidden
                >
                  <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z" />
                </svg>
              </span>
              <span className="text-left">
                <span className="block text-sm font-medium text-white/90">
                  Miss Pepper Kids
                </span>
                <span className="font-bold">0544 105 47 77</span>
              </span>
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
