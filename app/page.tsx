import type { Metadata } from 'next';
import Hero from '@/components/home/Hero';
import CompanySection from '@/components/home/CompanySection';
import FacilitiesSection from '@/components/home/FacilitiesSection';
import CapabilitiesSection from '@/components/home/CapabilitiesSection';
import ProductsSection from '@/components/home/ProductsSection';
import GallerySection from '@/components/home/GallerySection';
import CustomersSection from '@/components/home/CustomersSection';
import ContactSection from '@/components/home/ContactSection';
import { getProducts, getGalleryImages } from '@/lib/data';
import { getFolderImages } from '@/lib/images';
import { customers as staticCustomers } from '@/data/customers';
import { heroSlides } from '@/data/hero';
import path from 'path';

export const revalidate = 3600;

const rawUrl = process.env.NEXT_PUBLIC_SITE_URL || 'https://www.vyankateshengg.com';
const baseUrl = rawUrl.includes('vyankateshengg.com') ? 'https://www.vyankateshengg.com' : (rawUrl.startsWith('http') ? rawUrl : `https://${rawUrl}`);

export const metadata: Metadata = {
  title: 'Vyankatesh Engineering | Precision Die Casting Tooling | Waluj MIDC',
  description:
    'Precision die casting tooling manufacturer in Waluj MIDC — core pins, jet cool pins, profile inserts, HPDC/LPDC/GDC dies, shot sleeves. 20+ years, 100% inspected, custom to drawing.',
  alternates: { canonical: baseUrl },
  openGraph: {
    title: 'Vyankatesh Engineering | Precision Die Casting Tooling Manufacturer',
    description:
      '20+ years in Waluj MIDC — precision core pins, jet cool pins, inserts, dies & shot sleeves. Vacuum hardened, nitrided, PVD coated, 100% inspected. Custom to drawing.',
    url: baseUrl,
    type: 'website',
    locale: 'en_IN',
    siteName: 'Vyankatesh Engineering',
    images: [{ url: `${baseUrl}/og-image.jpg`, width: 1200, height: 630, alt: 'Vyankatesh Engineering — Precision Die Casting Tooling, Waluj MIDC' }],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Vyankatesh Engineering | Precision Die Casting Tooling',
    description: 'Core pins, jet cool pins, profile inserts, HPDC/LPDC/GDC dies, shot sleeves — 100% inspected, custom to drawing. Waluj MIDC, 20+ years.',
    images: [`${baseUrl}/og-image.jpg`],
  },
  robots: {
    index: true,
    follow: true,
    googleBot: { index: true, follow: true, 'max-video-preview': -1, 'max-image-preview': 'large', 'max-snippet': -1 },
  },
};

export default async function Home() {
  // Fetch via Prisma with unstable_cache (tags: products, gallery) — fallback to hardcoded if DB empty for build without DB
  let products: Awaited<ReturnType<typeof getProducts>> = [];
  let galleryImages: Awaited<ReturnType<typeof getGalleryImages>> = [];
  try {
    products = await getProducts();
  } catch (e) {
    console.error('[Home] getProducts fallback', e);
    products = [];
  }
  try {
    galleryImages = await getGalleryImages();
  } catch (e) {
    console.error('[Home] getGalleryImages fallback', e);
    galleryImages = [];
  }
  const galleryCategories = Array.from(
    new Set(galleryImages.map((g: any) => g.category).filter(Boolean) as string[]),
  ).sort();

  const customerFiles = getFolderImages('customers');
  const customerLogos =
    customerFiles.length > 0
      ? customerFiles.map((img) => {
          const filename = path.basename(img);
          let name = filename.substring(0, filename.lastIndexOf('.'));
          name = name
            .replace(/[-_]logo/gi, '')
            .replace(/[-_]squarelogo.*/gi, '')
            .replace(/[-_]\d+$/g, '')
            .replace(/[-_]+/g, ' ')
            .trim();
          const formatted = name
            ? name
                .split(' ')
                .map((w) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase())
                .join(' ')
            : 'Customer';
          return { name: formatted, url: img };
        })
      : staticCustomers
          .filter((c) => c.isVisible)
          .map((c) => ({ name: c.name, url: c.logoUrl }));

  return (
    <>
      {/* Server-rendered H1 for SEO / Bingbot — Hero H1 is SSR-ready as well */}
      <h1 className="sr-only">
        Vyankatesh Engineering — Precision Die Casting Tooling Manufacturer, Waluj MIDC — Core Pins, Jet Cool Pins, Inserts, Dies &amp; Shot Sleeves | 20+ Years, 100% Inspected
      </h1>
      <Hero initialSlides={heroSlides} />
      <CompanySection />
      <FacilitiesSection />
      <CapabilitiesSection />
      <ProductsSection products={products as any} />
      <GallerySection images={galleryImages as any} categories={galleryCategories} />
      <CustomersSection initialLogos={customerLogos} />
      <ContactSection />
    </>
  );
}
