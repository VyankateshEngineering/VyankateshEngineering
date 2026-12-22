import { Metadata } from 'next';
import Link from 'next/link';
import Image from 'next/image';
import {
  ChevronRight,
  FileText,
  ArrowRight,
  MessageSquare,
  ShieldCheck,
  Flame,
  Gauge,
  Layers,
  Lock,
} from 'lucide-react';
import { prisma } from '@/lib/db';
import { products as fallbackProducts } from '@/data/products';
import StructuredData from '@/components/common/StructuredData';
import ImageWatermark from '@/components/common/ImageWatermark';
import CatalogueDownloadButton from '@/components/common/CatalogueDownloadButton';
import { LinkButton } from '@/components/ui/Button';
import styles from '../(authority)/authority.module.css';
import catStyles from './catalogue.module.css';

export const revalidate = 3600;

let rawUrl = process.env.NEXT_PUBLIC_SITE_URL || 'https://www.vyankateshengg.com';
const baseUrl = rawUrl.includes('vyankateshengg.com')
  ? 'https://www.vyankateshengg.com'
  : rawUrl.startsWith('http')
  ? rawUrl
  : `https://${rawUrl}`;

export const metadata: Metadata = {
  title: 'Product Catalogue & Engineering Spec Sheet | Die Casting Tooling — India',
  description:
    'Browse complete DIN 1.2344 H-13 technical specifications, in-house Haas/STM VMC, Electronica ZNC EDM, twin-spindle deep hole drilling & Fortuna grinding capabilities, and unlock our full PDF tooling catalogue.',
  alternates: { canonical: `${baseUrl}/catalogue` },
  openGraph: {
    title: 'Product Catalogue & Technical Standards | Vyankatesh Engineering',
    description:
      'Complete engineering specifications for core pins, deep hole drilled jet cool pins, HPDC/GDC/LPDC dies, profile inserts & shot sleeves.',
    url: `${baseUrl}/catalogue`,
    type: 'website',
    images: [{ url: '/og-image.jpg', width: 1200, height: 630, alt: 'Vyankatesh Engineering Product Catalogue' }],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Product Catalogue & Technical Standards | Vyankatesh Engineering',
    description:
      'Technical specifications, tolerances, metallurgy standards & gated PDF catalogue from Vyankatesh Engineering.',
    images: ['/og-image.jpg'],
  },
};

const breadcrumbSchema = {
  '@context': 'https://schema.org',
  '@type': 'BreadcrumbList',
  itemListElement: [
    { '@type': 'ListItem', position: 1, name: 'Home', item: baseUrl },
    { '@type': 'ListItem', position: 2, name: 'Product Catalogue', item: `${baseUrl}/catalogue` },
  ],
};

const catalogueSchema = {
  '@context': 'https://schema.org',
  '@type': 'DigitalDocument',
  name: 'Vyankatesh Engineering Technical Tooling Catalogue',
  description:
    'Engineering product catalogue covering DIN 1.2344 H-13 core pins, jet cool core pins, deep hole drilled bores, profile inserts, HPDC/GDC/LPDC dies, shot sleeves & cooling assemblies.',
  encodingFormat: 'application/pdf',
  url: `${baseUrl}/catalogue`,
  author: { '@type': 'Organization', name: 'Vyankatesh Engineering' },
};

const CATEGORY_ORDER = [
  {
    slug: 'pins',
    name: 'Core Pins & Jet Cool Pins',
    summary:
      'Hot-work DIN 1.2344 / AISI H-13 precision-ground pins and twin-spindle deep-hole drilled jet cool pins up to 600mm+ length at ≤ 0.015mm TIR concentricity.',
  },
  {
    slug: 'inserts',
    name: 'Cavity, Loose-Piece & Profile Inserts',
    summary:
      'CNC, VMC, Wire EDM, and ZNC Sink EDM manufactured fixed, loose-piece, HPDC, sub, and prototype cavity inserts with vacuum hardening & nitriding.',
  },
  {
    slug: 'dies',
    name: 'HPDC, GDC & LPDC Permanent Dies',
    summary:
      'Complete custom aluminum die casting tooling engineered with blue-matched parting faces, directional solidification cooling circuits & full assembly checks.',
  },
  {
    slug: 'cooling',
    name: 'Die Thermal Management & Cooling Systems',
    summary:
      '4-variant Jet Coolers (high-pressure water/air delivery) and high-conductivity C110 / BeCu Copper Chills eliminating shrinkage porosity in critical hot zones.',
  },
  {
    slug: 'accessories',
    name: 'Shot Sleeves, Sprue Bushes & Die Accessories',
    summary:
      'Bore-honed DIN 1.2344 H-13 shot sleeves (Ra ≤ 0.4 μm), sprue bushes & diffusers, and CNC-ground P20 / H-13 side core slide holder assemblies.',
  },
];

const ENGINEERING_STANDARDS = [
  {
    icon: <Layers size={16} aria-hidden="true" />,
    label: 'Certified Metallurgy',
    title: 'Raw Material Grades',
    metric: 'DIN 1.2344 / H-13',
    desc: 'Mill-certified AISI H-13 / DIN 1.2344 hot-work tool steel for core pins, inserts, dies & sleeves; P20 for holders; C110 / BeCu copper for thermal chills.',
  },
  {
    icon: <Flame size={16} aria-hidden="true" />,
    label: 'Thermal Processing',
    title: 'Vacuum Hardening',
    metric: '44–48 HRC',
    desc: 'Inert nitrogen/argon vacuum hardening with double & triple tempering cycles by certified partners, verified by Rockwell hardness testing on every batch.',
  },
  {
    icon: <ShieldCheck size={16} aria-hidden="true" />,
    label: 'Surface Engineering',
    title: 'Nitriding & PVD Coating',
    metric: '900–1200 HV',
    desc: 'Post-grind gas nitriding (0.10–0.15 mm case depth, < 0.01 mm growth) plus trusted TiN / TiAlN PVD coating options against soldering and erosion.',
  },
  {
    icon: <Gauge size={16} aria-hidden="true" />,
    label: '100% Inspection',
    title: 'Precision Tolerances',
    metric: '≤ 0.015 mm TIR',
    desc: 'h6–h8 OD fits, ≤ 0.015 mm TIR deep-hole bore concentricity, Ra ≤ 0.4 μm honed finishes, CMM inspection, VMC blue matching & permanent laser ID marking.',
  },
];

const MACHINERY_LIST = [
  {
    name: 'Haas VF-4 & STM VL850 VMC',
    spec: 'High-speed multi-axis Vertical Machining Centers for cavity blocks, HPDC/GDC/LPDC dies & side core holders.',
    image: '/facilities/vmc-machining-new.jpg',
    contain: true,
  },
  {
    name: 'Electronica ELTECH-D 400 ZNC & Wire EDM',
    spec: 'High-precision Spark Erosion & Wire EDM for sharp internal corners, thin ribs, and intricate insert profiles.',
    image: '/facilities/edm-machining.jpg',
    contain: true,
  },
  {
    name: 'Twin-Spindle Deep Hole Drilling',
    spec: 'Dedicated gun-drilling setup for concentric Jet Cool Core Pin internal bores (3mm min bore up to 600mm+ length).',
    image: '/facilities/deep-hole-drilling.jpg',
    contain: false,
  },
  {
    name: 'Twin Fortuna Cylindrical Grinding',
    spec: 'Precision OD & concentric grinding delivering h6–h8 tolerances, ≤ 0.01mm/100mm straightness & mirror finishes.',
    image: '/facilities/cylindrical-grinding.jpg',
    contain: true,
  },
  {
    name: 'Multi-Axis CNC Turning Centers',
    spec: 'Automated high-repeatability turning for standard core pins, sprue bushes, stepped pins, and jet cooler bodies.',
    image: '/facilities/cnc-machining.png',
    contain: true,
  },
  {
    name: 'Center Lathes & BMT Surface Grinding',
    spec: 'Dedicated conventional roughing, milling & surface grinding for parting line flatness and custom die fixtures.',
    image: '/facilities/conventional-machining.jpg',
    contain: true,
  },
  {
    name: 'Laser Engraving & Traceability',
    spec: 'Permanent non-functional surface laser marking for drawing codes, material grades, and heat-treatment batches.',
    image: '/facilities/laser-engraving-new.jpg',
    contain: false,
  },
  {
    name: 'Dedicated Tool Room & CMM Metrology',
    spec: '100% pre-dispatch inspection — CMM profiling, bore concentricity gauges, Rockwell testers & VMC blue matching.',
    image: '/facilities/quality-control.png',
    contain: false,
  },
];

async function getCatalogueProducts() {
  try {
    const dbProducts = await prisma.product.findMany({
      where: { isPublished: true },
      include: {
        category: true,
        images: { orderBy: { sortOrder: 'asc' } },
      },
      orderBy: [{ sortOrder: 'asc' }],
    });
    if (dbProducts && dbProducts.length > 0) {
      return dbProducts.map((p: any) => ({
        id: p.id as string,
        slug: p.slug as string,
        name: p.name as string,
        categorySlug: (p.category?.slug as string) || 'uncategorized',
        categoryName: (p.category?.name as string) || 'Products',
        description: String(p.description || ''),
        specs: (p.specs as Record<string, string>) || {},
        material: (p.material as string | null) || 'DIN 1.2344 / AISI H-13',
        tolerance: (p.tolerance as string | null) || 'Per drawing',
        imageUrl: p.images?.[0]?.blobUrl || '/og-image.jpg',
        imageAlt: p.images?.[0]?.alt || p.name,
      }));
    }
  } catch {
    // Fallback below keeps catalogue complete if DB is unreachable during build
  }

  return fallbackProducts
    .filter((p) => p.isPublished)
    .sort((a, b) => a.sortOrder - b.sortOrder)
    .map((p) => ({
      id: p.id,
      slug: p.slug,
      name: p.name,
      categorySlug: p.category.slug,
      categoryName: p.category.name,
      description: p.description,
      specs: (p.specs as Record<string, string>) || {},
      material: p.material || 'DIN 1.2344 / AISI H-13',
      tolerance: p.tolerance || 'Per drawing',
      imageUrl: p.images?.[0]?.url || '/og-image.jpg',
      imageAlt: p.images?.[0]?.alt || p.name,
    }));
}

export default async function CataloguePage() {
  const products = await getCatalogueProducts();

  return (
    <>
      <StructuredData data={[breadcrumbSchema, catalogueSchema]} />

      {/* ── Breadcrumb ── */}
      <div className={styles.breadcrumb}>
        <div className="container">
          <nav aria-label="Breadcrumb">
            <ol className={styles.breadcrumbList}>
              <li><Link href="/">Home</Link></li>
              <li><ChevronRight size={14} aria-hidden="true" /></li>
              <li aria-current="page" style={{ color: 'var(--neutral-900)', fontWeight: 500 }}>
                Product Catalogue
              </li>
            </ol>
          </nav>
        </div>
      </div>

      {/* ── Hero ── */}
      <header className={styles.hero}>
        <div className="container">
          <div className={styles.splitGridWide}>
            <div>
              <p className={styles.heroLabel}>2026 Engineering Reference Catalogue</p>
              <h1 className={styles.heroTitle}>
                Vyankatesh Engineering<br />
                <span>Product Catalogue</span>
              </h1>
              <p className={styles.heroSubtitle}>
                Complete technical guide to our custom-to-drawing DIN 1.2344 / AISI H-13 core pins, twin-spindle deep hole drilled jet cool pins, HPDC/GDC/LPDC dies, cavity inserts, and shot sleeves — manufactured in-house in India.
              </p>
              <div style={{ display: 'flex', gap: 'var(--space-4)', flexWrap: 'wrap', marginTop: 'var(--space-6)' }}>
                <CatalogueDownloadButton
                  variant="primary"
                  size="lg"
                  label="Unlock & Download PDF"
                />
                <LinkButton
                  href="#products-catalogue"
                  variant="outline"
                  size="lg"
                  className="border-white text-white hover:bg-white/10"
                >
                  Browse Spec Matrix <ArrowRight size={18} />
                </LinkButton>
              </div>
            </div>

            <div className={catStyles.heroSummaryCard}>
              <div className={catStyles.heroSummaryTitle}>Standard Tooling Snapshot</div>
              <div className={catStyles.heroSummaryList}>
                <div className={catStyles.heroStatBox}>
                  <div className={catStyles.heroStatValue}>{products.length} Product Lines</div>
                  <div className={catStyles.heroStatLabel}>Across 5 Die Casting Categories</div>
                </div>
                <div className={catStyles.heroStatBox}>
                  <div className={catStyles.heroStatValue}>3 mm → 600+ mm</div>
                  <div className={catStyles.heroStatLabel}>Deep Hole Drilled JC Core Bores</div>
                </div>
                <div className={catStyles.heroStatBox}>
                  <div className={catStyles.heroStatValue}>≤ 0.015 mm TIR</div>
                  <div className={catStyles.heroStatLabel}>Bore Concentricity &amp; h6–h8 Fit</div>
                </div>
                <div className={catStyles.heroStatBox}>
                  <div className={catStyles.heroStatValue}>44–48 HRC</div>
                  <div className={catStyles.heroStatLabel}>Vacuum Hardened + 900–1200 HV Nitrided</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* ── Sticky Quick Section Jump Bar ── */}
      <nav className={catStyles.jumpBar} aria-label="Catalogue Sections">
        <div className="container">
          <div className={catStyles.jumpInner}>
            <div className={catStyles.jumpLinks}>
              <a href="#standards" className={catStyles.jumpLink}>Engineering Standards</a>
              <a href="#machinery" className={catStyles.jumpLink}>Machinery &amp; Equipment</a>
              <a href="#products-catalogue" className={catStyles.jumpLink}>Product Spec Matrix</a>
              <a href="#unlock-catalogue" className={catStyles.jumpLink}>PDF Download</a>
            </div>
            <CatalogueDownloadButton
              variant="outline"
              size="sm"
              label="Download PDF"
              iconSize={15}
            />
          </div>
        </div>
      </nav>

      {/* ── Engineering Standards ── */}
      <section id="standards" className={styles.section} aria-labelledby="standards-heading">
        <div className="container">
          <p className={styles.sectionLabel}>Technical Benchmark</p>
          <h2 className={styles.sectionHeading} id="standards-heading">
            Metallurgy, Thermal &amp; Metrology Standards
          </h2>
          <p className={styles.sectionBody}>
            Every tool steel and copper-alloy component listed in this catalogue follows controlled raw material sourcing, certified external vacuum heat treatment, post-grind gas nitriding / PVD coating, and 100% pre-dispatch inspection.
          </p>

          <div className={catStyles.standardsGrid}>
            {ENGINEERING_STANDARDS.map((item) => (
              <div key={item.title} className={catStyles.standardCard}>
                <div className={catStyles.standardBadge}>
                  {item.icon}
                  <span>{item.label}</span>
                </div>
                <h3 className={catStyles.standardTitle}>{item.title}</h3>
                <div className={catStyles.standardMetric}>{item.metric}</div>
                <p className={catStyles.standardDesc}>{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── In-House Machinery Schedule ── */}
      <section id="machinery" className={styles.sectionAlt} aria-labelledby="machinery-heading">
        <div className="container">
          <p className={styles.sectionLabel}>Shop Floor Infrastructure</p>
          <h2 className={styles.sectionHeading} id="machinery-heading">
            In-House Manufacturing &amp; Inspection Equipment
          </h2>
          <p className={styles.sectionBody}>
            All precision cutting, deep-hole gun drilling, spark erosion, cylindrical grinding, blue matching, laser marking, and final CMM verification take place in-house at our manufacturing facility in India.
          </p>

          <div className={catStyles.machineryGrid}>
            {MACHINERY_LIST.map((m) => (
              <div key={m.name} className={catStyles.machineCard}>
                <div className={catStyles.machineImg}>
                  <Image
                    src={m.image}
                    alt={m.name}
                    fill
                    style={{ objectFit: m.contain ? 'contain' : 'cover', padding: m.contain ? '8px' : '0' }}
                    sizes="(max-width: 600px) 100vw, (max-width: 1080px) 50vw, 25vw"
                  />
                </div>
                <div className={catStyles.machineBody}>
                  <h3 className={catStyles.machineName}>{m.name}</h3>
                  <p className={catStyles.machineSpec}>{m.spec}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── Complete Categorized Product Specification Matrix ── */}
      <section id="products-catalogue" className={styles.section} aria-labelledby="matrix-heading">
        <div className="container">
          <p className={styles.sectionLabel}>Complete Range</p>
          <h2 className={styles.sectionHeading} id="matrix-heading">
            Tooling Products &amp; Technical Specifications
          </h2>
          <p className={styles.sectionBody}>
            All products are custom manufactured to your 2D drawing, CAD file, or sample part — no restricted standard catalogue sizes. Select any item to inspect full tolerances, FAQs, and applications.
          </p>

          {CATEGORY_ORDER.map((cat) => {
            const catProducts = products.filter((p) => p.categorySlug === cat.slug);
            if (catProducts.length === 0) return null;

            return (
              <div key={cat.slug} id={`cat-${cat.slug}`} className={catStyles.categoryBlock}>
                <div className={catStyles.categoryHeader}>
                  <div>
                    <h3 className={catStyles.categoryTitle}>{cat.name}</h3>
                    <p className={catStyles.categorySub}>{cat.summary}</p>
                  </div>
                  <Link href={`/categories/${cat.slug}`} className={catStyles.categoryAction}>
                    Explore {catProducts[0]?.categoryName || cat.name} Hub <ArrowRight size={15} />
                  </Link>
                </div>

                {/* Product Cards */}
                <div className={catStyles.catProductsGrid}>
                  {catProducts.map((p) => {
                    const topSpecs = Object.entries(p.specs).slice(0, 3);
                    return (
                      <article key={p.id} className={catStyles.catProductCard}>
                        <Link
                          href={`/products/${p.slug}`}
                          className={catStyles.catProductImgWrap}
                          data-protected-image="true"
                          aria-label={`View ${p.name} specifications`}
                        >
                          <Image
                            src={p.imageUrl}
                            alt={p.imageAlt}
                            fill
                            style={{ objectFit: 'contain', padding: '12px' }}
                            sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                          />
                          <ImageWatermark variant="card" />
                        </Link>
                        <div className={catStyles.catProductBody}>
                          <h4 className={catStyles.catProductTitle}>
                            <Link href={`/products/${p.slug}`}>{p.name}</Link>
                          </h4>
                          <p className={catStyles.catProductDesc}>
                            {p.description.replace(/<[^>]*>?/gm, '')}
                          </p>
                          {topSpecs.length > 0 && (
                            <ul className={catStyles.specMiniList}>
                              {topSpecs.map(([k, v]) => (
                                <li key={k} className={catStyles.specMiniRow}>
                                  <span className={catStyles.specMiniKey}>{k}</span>
                                  <span className={catStyles.specMiniVal}>{String(v)}</span>
                                </li>
                              ))}
                            </ul>
                          )}
                          <Link href={`/products/${p.slug}`} className={catStyles.catProductLink}>
                            {p.name} Specifications <ArrowRight size={14} />
                          </Link>
                        </div>
                      </article>
                    );
                  })}
                </div>

                {/* Aligned Quick Engineering Reference Table */}
                <div className={catStyles.tableWrap}>
                  <table className={catStyles.specTable}>
                    <thead>
                      <tr>
                        <th>Component</th>
                        <th>Material Standard</th>
                        <th>Tolerance / Key Range</th>
                        <th>Primary Manufacturing</th>
                        <th>Datasheet</th>
                      </tr>
                    </thead>
                    <tbody>
                      {catProducts.map((p) => {
                        const mfgVal =
                          p.specs['Manufacturing'] ||
                          p.specs['Process Capability'] ||
                          'CNC / VMC / Precision Grinding';
                        return (
                          <tr key={`${p.id}-row`}>
                            <td style={{ fontWeight: 700, color: 'var(--neutral-900)' }}>{p.name}</td>
                            <td>{p.material}</td>
                            <td>{p.tolerance}</td>
                            <td>{String(mfgVal)}</td>
                            <td>
                              <Link
                                href={`/products/${p.slug}`}
                                style={{ color: 'var(--primary-600)', fontWeight: 700, textDecoration: 'none', whiteSpace: 'nowrap' }}
                              >
                                View Specs →
                              </Link>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* ── Gated PDF Download Section ── */}
      <section id="unlock-catalogue" className={styles.sectionAlt} aria-labelledby="download-gate-heading">
        <div className="container">
          <div className={styles.splitGrid}>
            <div>
              <p className={styles.sectionLabel}>Printable PDF Edition</p>
              <h2 className={styles.sectionHeading} id="download-gate-heading">
                Download Complete Product Catalogue (PDF)
              </h2>
              <p className={styles.sectionBody}>
                Share your company and tooling requirement via our quick inquiry form to unlock the complete offline PDF catalogue covering all 18 die casting tooling lines, material data, and factory contact schedules.
              </p>
              <ul className={styles.checklist} style={{ marginTop: 'var(--space-6)' }}>
                {[
                  'All 5 categories: Pins, Inserts, Dies, Cooling Systems & Accessories',
                  'Haas/STM VMC, Electronica EDM, Deep Hole Drilling & Fortuna Grinding specs',
                  'DIN 1.2344 H-13 hardness, nitriding & PVD treatment guidelines',
                  'Instant unlock across the entire website for 24 hours upon inquiry submission',
                ].map((item, i) => (
                  <li key={i} className={styles.checkItem}>
                    <span className={styles.checkIcon} aria-hidden="true">✓</span>
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div>
              <div
                style={{
                  background: 'linear-gradient(135deg, var(--neutral-900), var(--neutral-800))',
                  borderRadius: 'var(--radius-xl)',
                  padding: 'var(--space-10)',
                  textAlign: 'center',
                  border: '1px solid rgba(245,138,0,0.28)',
                  boxShadow: '0 16px 40px rgba(0,0,0,0.14)',
                }}
              >
                <div
                  style={{
                    width: 72,
                    height: 72,
                    background: 'rgba(245,138,0,0.16)',
                    borderRadius: 'var(--radius-xl)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    margin: '0 auto var(--space-5)',
                    color: 'var(--primary-400)',
                  }}
                >
                  <FileText size={36} />
                </div>
                <h3 style={{ color: 'white', fontSize: 'var(--text-xl)', fontWeight: 700, marginBottom: 'var(--space-3)' }}>
                  Vyankatesh Catalogue PDF (v1.0)
                </h3>
                <p style={{ color: 'var(--neutral-300)', fontSize: 'var(--text-sm)', marginBottom: 'var(--space-7)', lineHeight: 1.7 }}>
                  Protected engineering document. Complete a 30-second inquiry below (or on our Contact page) to unlock immediate download.
                </p>
                <CatalogueDownloadButton
                  variant="primary"
                  size="lg"
                  label="Fill Inquiry to Download PDF"
                  style={{ width: '100%', justifyContent: 'center' }}
                />
                <p
                  style={{
                    color: 'var(--neutral-400)',
                    fontSize: 'var(--text-xs)',
                    marginTop: 'var(--space-4)',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '6px',
                  }}
                >
                  <Lock size={12} aria-hidden="true" /> Unlocks immediately after inquiry submission.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── CTA Banner ── */}
      <div className={styles.ctaBanner}>
        <div className="container">
          <h2 className={styles.ctaBannerTitle}>Need Custom Tooling Manufactured to Drawing?</h2>
          <p className={styles.ctaBannerDesc}>
            Send your 2D drawing, 3D CAD file, or worn sample. Our engineering team provides technical feasibility review and a competitive quote.
          </p>
          <div className={styles.ctaBannerActions}>
            <LinkButton href="/#contact" variant="white" size="lg" icon={<MessageSquare size={18} />} iconPosition="left">
              Request a Quote
            </LinkButton>
            <CatalogueDownloadButton
              variant="outlineWhite"
              size="lg"
              label="Download Catalogue"
            />
          </div>
        </div>
      </div>
    </>
  );
}
