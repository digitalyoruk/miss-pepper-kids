import { redirect } from "next/navigation";

interface StoreSlugPageProps {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}

export default async function StoreSlugRedirect({
  params,
  searchParams,
}: StoreSlugPageProps) {
  const { slug } = await params;
  const resolved = await searchParams;
  const query = new URLSearchParams();

  for (const [key, value] of Object.entries(resolved)) {
    if (value === undefined) continue;
    if (Array.isArray(value)) {
      value.forEach((v) => query.append(key, v));
    } else {
      query.append(key, value);
    }
  }

  const queryString = query.toString();
  const target = queryString ? `/${slug}?${queryString}` : `/${slug}`;
  redirect(target);
}
