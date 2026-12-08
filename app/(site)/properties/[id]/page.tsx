import type { Metadata } from 'next';
import { Suspense } from 'react';
import { notFound } from 'next/navigation';
import { getPropertyById, getSimilarProperties } from '@/app/back/properties';
import ChiTietSection from '@/app/front/chitiet';

function resolveMetaText(val: unknown): string {
  if (!val) return '';
  if (typeof val === 'string') {
    const trimmed = val.trim();
    if (trimmed.startsWith('{') && trimmed.endsWith('}')) {
      try {
        const parsed = JSON.parse(trimmed) as Record<string, unknown>;
        return String(parsed.en || parsed.ja || parsed.vi || '');
      } catch {
        return trimmed;
      }
    }
    return trimmed;
  }
  if (typeof val === 'object') {
    const rec = val as Record<string, unknown>;
    return String(rec.en || rec.ja || rec.vi || '');
  }
  return String(val);
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  if (!id || id === 'undefined') {
    return {
      title: 'Property Not Found',
      robots: { index: false, follow: false },
    };
  }

  const property = await getPropertyById(id);
  if (!property) {
    return {
      title: 'Property Not Found',
      robots: { index: false, follow: false },
    };
  }

  const title = resolveMetaText(property.title) || 'Japan Real Estate';
  const location = resolveMetaText(property.location) || 'Japan';
  const rawDesc = resolveMetaText(property.description);

  const priceText = property.price_yen
    ? `¥${Number(property.price_yen).toLocaleString('en-US')}`
    : property.price
      ? `$${Number(property.price).toLocaleString('en-US')}`
      : '';

  const highlights = [property.layout, property.building_size, priceText, location]
    .filter(Boolean)
    .join(' • ');

  const description = (
    [highlights, rawDesc].filter(Boolean).join(' — ') ||
    `${title} — ${location} | MII SHINTANI Real Estate Advisory`
  ).slice(0, 160);

  const coverImage =
    Array.isArray(property.images) && property.images.length > 0
      ? property.images[0]
      : undefined;

  const pageUrl = `https://myrealestate.estate/properties/${id}`;

  return {
    title, // Tự động ghép thành "<title> | MII SHINTANI" theo template ở app/layout.tsx
    description,
    alternates: {
      canonical: `/properties/${id}`,
    },
    openGraph: {
      type: 'article',
      siteName: 'MII SHINTANI',
      title: `${title} — ${location}`,
      description,
      url: pageUrl,
      images: coverImage ? [{ url: coverImage, alt: title }] : undefined,
    },
    twitter: {
      card: 'summary_large_image',
      title: `${title} — ${location}`,
      description,
      images: coverImage ? [coverImage] : undefined,
    },
  };
}

async function PropertyDetailContent({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  if (!id || id === 'undefined') {
    notFound();
  }

  const [property, similarProperties] = await Promise.all([
    getPropertyById(id),
    getSimilarProperties(id, 3),
  ]);

  if (!property) {
    notFound();
  }

  return (
    <ChiTietSection
      property={property}
      similarProperties={similarProperties}
    />
  );
}

export default function PropertyDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <main className="mx-auto w-full max-w-7xl px-4 py-8 text-[#26221F] sm:px-6 sm:py-12 lg:px-10">
      <Suspense
        fallback={
          <div className="flex flex-col items-center justify-center gap-3 rounded-2xl border border-[#E5DFD6] bg-white p-16 text-center shadow-[0_4px_12px_rgba(38,34,31,0.05)]">
            <span
              aria-hidden="true"
              className="h-7 w-7 animate-spin rounded-full border-2 border-[#A64237]/25 border-t-[#A64237]"
            />
            <span className="text-sm font-medium text-[#66605A]">
              Loading property details...
            </span>
          </div>
        }
      >
        <PropertyDetailContent params={params} />
      </Suspense>
    </main>
  );
}