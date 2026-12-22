import type { Metadata, Viewport } from 'next';
import { Inter, Outfit } from 'next/font/google';

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 5,
  themeColor: '#1a365d',
};
import './globals.css';
import Header from '@/components/layout/Header';
import Footer from '@/components/layout/Footer';
import CookieConsent from '@/components/common/CookieConsent';
import AutoInquiryPopup from '@/components/common/AutoInquiryPopup';
import ConsentAwareAnalytics from '@/components/common/ConsentAwareAnalytics';
import ImageProtection from '@/components/common/ImageProtection';
import { settings } from '@/data/settings';
import { escapeJsonLd } from '@/lib/security/sanitize';

const inter = Inter({
  subsets: ['latin'],
  variable: '--font-inter',
  display: 'swap',
});

const outfit = Outfit({
  subsets: ['latin'],
  variable: '--font-outfit',
  display: 'swap',
});

const rawUrl = process.env.NEXT_PUBLIC_SITE_URL || 'https://www.vyankateshengg.com';
const siteUrl = rawUrl.includes('vyankateshengg.com') ? 'https://www.vyankateshengg.com' : (rawUrl.startsWith('http') ? rawUrl : `https://${rawUrl}`);

export const metadata: Metadata = {
  title: {
    default: 'Vyankatesh Engineering | Core Pins, Jet Cool Pins, Dies & Shot Sleeves Manufacturer India',
    template: '%s | Vyankatesh Engineering',
  },
  description: settings.globalSeoDesc,
  applicationName: settings.companyName,
  referrer: 'origin-when-cross-origin',
  category: 'manufacturing',
  classification: 'Precision Die Casting Tooling Manufacturer',
  keywords: [
    'Core Pin Manufacturer India',
    'Jet Cool Core Pin Manufacturer',
    'Die Casting Tooling Manufacturer India',
    'HPDC Dies Manufacturer',
    'GDC Dies Manufacturer India',
    'LPDC Dies Manufacturer India',
    'Shot Sleeve Manufacturer India',
    'Sprue Bush Manufacturer',
    'Profile Inserts Manufacturer',
    'Industrial Inserts Manufacturer',
    'Deep Hole Drilling Services',
    'Gun Drilling Core Pins',
    'Copper Chills Manufacturer',
    'Jet Cooler Die Casting',
    'PVD Coated Core Pins India',
    'DIN 1.2344 H-13 Core Pins',
    'Vyankatesh Engineering',
    'Waluj MIDC Tool Room',
    'Chhatrapati Sambhajinagar Tooling',
    'Aurangabad Die Casting Tooling',
    'Pune Maharashtra Die Casting Dies',
  ],
  authors: [{ name: settings.companyName, url: siteUrl }],
  creator: settings.companyName,
  publisher: settings.companyName,
  formatDetection: { email: false, address: false, telephone: false },
  metadataBase: new URL(siteUrl),
  manifest: `${siteUrl}/manifest.webmanifest`,
  openGraph: {
    type: 'website',
    locale: 'en_IN',
    url: siteUrl,
    title: 'Vyankatesh Engineering | Precision Die Casting Tooling Manufacturer',
    description: settings.globalSeoDesc,
    siteName: settings.companyName,
    images: [
      {
        url: `${siteUrl}/og-image.jpg`,
        width: 1200,
        height: 630,
        alt: `${settings.companyName} — Precision Industrial Manufacturing`,
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Vyankatesh Engineering | Precision Die Casting Tooling Manufacturer',
    description: settings.globalSeoDesc,
    images: [`${siteUrl}/og-image.jpg`],
    creator: '@VyankateshEngg',
  },
  robots: {
    index: true,
    follow: true,
    googleBot: { index: true, follow: true, 'max-video-preview': -1, 'max-image-preview': 'large', 'max-snippet': -1 },
  },
  verification: {
    google: process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION,
    other: {
      'msvalidate.01': process.env.NEXT_PUBLIC_BING_SITE_VERIFICATION ? [process.env.NEXT_PUBLIC_BING_SITE_VERIFICATION] : [],
    },
  },
  appleWebApp: { capable: true, title: settings.companyName, statusBarStyle: 'default' },
};

const jsonLd = [
  {
    '@context': 'https://schema.org',
    '@type': ['LocalBusiness', 'Organization'],
    name: settings.companyName,
    image: `${siteUrl}/logo.png`,
    '@id': `${siteUrl}/#organization`,
    url: siteUrl,
    email: settings.contactEmail,
    description: settings.globalSeoDesc,
    foundingDate: '2004',
    logo: {
      '@type': 'ImageObject',
      url: `${siteUrl}/logo.png`,
      width: 210,
      height: 210,
    },
    address: {
      '@type': 'PostalAddress',
      streetAddress: 'C-Sector, Near More Chowk, Waluj MIDC',
      addressLocality: 'Chhatrapati Sambhajinagar',
      addressRegion: 'Maharashtra',
      postalCode: '431136',
      addressCountry: 'IN',
    },
    geo: {
      '@type': 'GeoCoordinates',
      latitude: 19.837878,
      longitude: 75.246699,
    },
    openingHoursSpecification: {
      '@type': 'OpeningHoursSpecification',
      dayOfWeek: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'],
      opens: '09:00',
      closes: '18:00',
    },
    areaServed: [
      { '@type': 'Country', name: 'India' },
      { '@type': 'State', name: 'Maharashtra' },
      { '@type': 'City', name: 'Chhatrapati Sambhajinagar' },
      { '@type': 'City', name: 'Aurangabad' },
      { '@type': 'City', name: 'Pune' },
      { '@type': 'City', name: 'Nashik' },
      { '@type': 'City', name: 'Mumbai' },
      { '@type': 'City', name: 'Chennai' },
      { '@type': 'City', name: 'Bengaluru' },
      { '@type': 'City', name: 'Ahmedabad' },
      { '@type': 'City', name: 'Rajkot' },
      { '@type': 'City', name: 'Coimbatore' },
    ],
    knowsAbout: [
      'Die Casting Tooling',
      'Core Pins',
      'Jet Cool Core Pins',
      'Deep Hole Drilling',
      'Gun Drilling',
      'Profile Inserts',
      'HPDC Dies & Inserts',
      'GDC Dies',
      'LPDC Dies',
      'Shot Sleeves',
      'Sprue Bush & Diffusers',
      'Copper Chills',
      'Vacuum Heat Treatment',
      'Precision Cylindrical Grinding',
      'ZNC EDM Machining',
    ],
    hasOfferCatalog: {
      '@type': 'OfferCatalog',
      name: 'Precision Die Casting Tooling Range',
      itemListElement: [
        { '@type': 'OfferCatalog', name: 'Core Pins & Jet Cool Core Pins', url: `${siteUrl}/categories/pins` },
        { '@type': 'OfferCatalog', name: 'Profile & HPDC Die Inserts', url: `${siteUrl}/categories/inserts` },
        { '@type': 'OfferCatalog', name: 'HPDC, GDC & LPDC Dies', url: `${siteUrl}/categories/dies` },
        { '@type': 'OfferCatalog', name: 'Jet Coolers & Copper Chills', url: `${siteUrl}/categories/cooling` },
        { '@type': 'OfferCatalog', name: 'Shot Sleeves, Sprue Bushes & Casting Accessories', url: `${siteUrl}/categories/accessories` },
      ],
    },
    brand: {
      '@type': 'Brand',
      name: 'Vyankatesh Engineering',
    },
    sameAs: [
      settings.socialLinks.linkedin,
      `https://www.google.com/search?kgmid=/g/11z7q83hcg`,
    ].filter(Boolean),
  },
  {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    '@id': `${siteUrl}/#website`,
    url: siteUrl,
    name: settings.companyName,
    description: settings.globalSeoDesc,
    inLanguage: 'en-IN',
    publisher: {
      '@id': `${siteUrl}/#organization`
    },
  },
  {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    '@id': `${siteUrl}/#product-categories`,
    name: 'Vyankatesh Engineering Product Categories',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Pins', url: `${siteUrl}/categories/pins` },
      { '@type': 'ListItem', position: 2, name: 'Inserts', url: `${siteUrl}/categories/inserts` },
      { '@type': 'ListItem', position: 3, name: 'Dies', url: `${siteUrl}/categories/dies` },
      { '@type': 'ListItem', position: 4, name: 'Cooling Systems', url: `${siteUrl}/categories/cooling` },
      { '@type': 'ListItem', position: 5, name: 'Casting Accessories', url: `${siteUrl}/categories/accessories` },
    ],
  }
];

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  // Hide public Header/Footer on disguised portal (portal has its own shell) — uses server-set x-portal-request from middleware
  let isAdmin = false;
  try {
    const { headers } = await import('next/headers');
    const h = await headers();
    isAdmin = h.get('x-portal-request') === '1';
  } catch {}
  // Fallback: also check if children contains admin (for static generation where headers not available, admin layout will still render inside but we hide outer chrome via CSS)
  return (
    <html lang="en" className={`${inter.variable} ${outfit.variable}`}>
      <body>
        {isAdmin ? (
          <>{children}</>
        ) : (
          <div className="ve-public-shell">
            <a href="#main-content" className="skip-to-content">
              Skip to main content
            </a>
            <Header />
            <main id="main-content">{children}</main>
            <Footer />
            <CookieConsent />
            <AutoInquiryPopup />
            <ImageProtection />
            <ConsentAwareAnalytics
              gaId={process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID}
              clarityId={process.env.NEXT_PUBLIC_CLARITY_PROJECT_ID || 'yh8165u5ic'}
            />
          </div>
        )}
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: escapeJsonLd(jsonLd) }}
        />
      </body>
    </html>
  );
}
