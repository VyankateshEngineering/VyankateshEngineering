import type { Metadata } from 'next';
import Link from 'next/link';
import { BookOpen, ChevronRight, Cpu, FileCheck2, Newspaper, ShieldCheck } from 'lucide-react';
import StructuredData from '@/components/common/StructuredData';
import CatalogueDownloadButton from '@/components/common/CatalogueDownloadButton';
import { LinkButton } from '@/components/ui/Button';
import { getKnowledgeArticles } from '@/lib/knowledge';
import KnowledgeHubClient from './KnowledgeHubClient';
import styles from '../(authority)/authority.module.css';

export const revalidate = 3600;

const rawUrl = process.env.NEXT_PUBLIC_SITE_URL || 'https://www.vyankateshengg.com';
const baseUrl = rawUrl.includes('vyankateshengg.com')
  ? 'https://www.vyankateshengg.com'
  : rawUrl.startsWith('http')
  ? rawUrl
  : `https://${rawUrl}`;
const pageUrl = `${baseUrl}/knowledge`;

export const metadata: Metadata = {
  title: 'Knowledge Hub & Engineering Blog | Die Casting Tooling Guides — Vyankatesh Engineering',
  description:
    'Die casting tooling blog & engineering guides: Jet Cool Core Pins (deep hole drilling), DIN 1.2344 H-13 heat treatment & PVD coatings, EV tooling trends, HPDC soldering prevention & 100% QC metrology.',
  alternates: { canonical: pageUrl },
  openGraph: {
    title: 'Knowledge Hub & Blog | Vyankatesh Engineering',
    description:
      'Editorial articles and technical reference guides on HPDC, GDC, LPDC dies, core pins, metallurgy, and precision machining.',
    url: pageUrl,
    type: 'website',
    images: [
      {
        url: '/og-image.jpg',
        width: 1200,
        height: 630,
        alt: 'Vyankatesh Engineering Technical Knowledge Hub & Blog',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Knowledge Hub & Blog | Vyankatesh Engineering',
    description:
      'Editorial blog & technical guides on DIN 1.2344 H-13 core pins, deep hole gun drilling, heat treatment & HPDC/GDC die life.',
  },
};

export default async function KnowledgeHubPage() {
  const articles = await getKnowledgeArticles();
  const blogCount = articles.filter((a) => a.postType === 'blog').length;
  const guideCount = articles.filter((a) => a.postType !== 'blog').length;

  const breadcrumbSchema = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Home', item: baseUrl },
      { '@type': 'ListItem', position: 2, name: 'Knowledge Hub', item: pageUrl },
    ],
  };

  const collectionSchema = {
    '@context': 'https://schema.org',
    '@type': 'CollectionPage',
    name: 'Vyankatesh Engineering Technical Knowledge Hub',
    description: metadata.description,
    url: pageUrl,
    mainEntity: {
      '@type': 'ItemList',
      itemListElement: articles.map((a, idx) => ({
        '@type': 'ListItem',
        position: idx + 1,
        url: `${pageUrl}/${a.slug}`,
        name: a.title,
      })),
    },
  };

  return (
    <>
      <StructuredData data={[breadcrumbSchema, collectionSchema]} />

      <div className={styles.breadcrumb}>
        <div className="container">
          <nav aria-label="Breadcrumb">
            <ol className={styles.breadcrumbList}>
              <li><Link href="/">Home</Link></li>
              <li><ChevronRight size={14} aria-hidden="true" /></li>
              <li aria-current="page" style={{ color: 'var(--neutral-900)', fontWeight: 500 }}>
                Knowledge Hub
              </li>
            </ol>
          </nav>
        </div>
      </div>

      <header className={styles.hero}>
        <div className="container">
          <span className={styles.heroLabel}>Blog &amp; Engineering Resources</span>
          <h1 className={styles.heroTitle}>
            Die Casting Tooling <span>Knowledge Hub</span>
          </h1>
          <p className={styles.heroSubtitle}>
            Explore our Engineering Blog and deep technical reference guides for OEM toolrooms and die casting foundries—covering twin-spindle deep hole drilling, DIN 1.2344 H-13 metallurgy, thermal fatigue control, and ISO tolerance standards.
          </p>
          <div className={styles.heroBadges}>
            <span className={styles.heroBadge}>
              <Newspaper size={15} /> {blogCount} Blog Articles
            </span>
            <span className={styles.heroBadge}>
              <BookOpen size={15} /> {guideCount} Technical Guides
            </span>
            <span className={styles.heroBadge}>
              <Cpu size={15} /> DIN 1.2344 / H-13 &amp; CuCrZr
            </span>
            <span className={styles.heroBadge}>
              <ShieldCheck size={15} /> 44–48 HRC + 900–1200 HV
            </span>
            <span className={styles.heroBadge}>
              <FileCheck2 size={15} /> h6–h8 &amp; ≤ 0.015 mm TIR
            </span>
          </div>
        </div>
      </header>

      <section className={styles.section} aria-labelledby="guides-heading">
        <div className="container">
          <KnowledgeHubClient articles={articles} />
        </div>
      </section>

      <section className={styles.ctaBanner} aria-labelledby="knowledge-cta-heading">
        <div className="container">
          <h2 className={styles.ctaBannerTitle} id="knowledge-cta-heading">
            Need Tooling Design Review or Quotation?
          </h2>
          <p className={styles.ctaBannerDesc}>
            Send your component drawing or 3D CAD to our engineering team for material, cooling bore, and coating recommendations—or download the complete technical catalogue.
          </p>
          <div className={styles.ctaBannerActions}>
            <LinkButton href="/#contact" size="lg" variant="white">
              Request Technical Quote
            </LinkButton>
            <CatalogueDownloadButton
              variant="outlineWhite"
              size="lg"
              label="Download Catalogue"
            />
          </div>
        </div>
      </section>
    </>
  );
}
