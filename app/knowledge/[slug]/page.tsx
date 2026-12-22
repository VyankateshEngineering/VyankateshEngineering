import type { Metadata } from 'next';
import Link from 'next/link';
import Image from 'next/image';
import { notFound } from 'next/navigation';
import { ArrowLeft, ArrowRight, Calendar, ChevronRight, Clock, User } from 'lucide-react';
import StructuredData from '@/components/common/StructuredData';
import ImageWatermark from '@/components/common/ImageWatermark';
import CatalogueDownloadButton from '@/components/common/CatalogueDownloadButton';
import { LinkButton } from '@/components/ui/Button';
import { getKnowledgeArticleBySlug, getKnowledgeArticles } from '@/lib/knowledge';
import { buildBoundedDescription, buildBoundedTitle } from '@/lib/seo';
import { products as fallbackProducts } from '@/data/products';
import styles from '../../(authority)/authority.module.css';
import kStyles from '../knowledge.module.css';

export const revalidate = 3600;

const rawUrl = process.env.NEXT_PUBLIC_SITE_URL || 'https://www.vyankateshengg.com';
const baseUrl = rawUrl.includes('vyankateshengg.com')
  ? 'https://www.vyankateshengg.com'
  : rawUrl.startsWith('http')
  ? rawUrl
  : `https://${rawUrl}`;

export async function generateStaticParams() {
  const articles = await getKnowledgeArticles();
  return articles.map((a) => ({ slug: a.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const article = await getKnowledgeArticleBySlug(slug);
  if (!article) {
    return { title: 'Guide Not Found | Vyankatesh Engineering' };
  }

  const pageUrl = `${baseUrl}/knowledge/${article.slug}`;
  const finalTitle = buildBoundedTitle(article.seoTitle, article.title);
  const description = buildBoundedDescription(
    article.seoDescription || article.excerpt,
    'Engineering guidance on DIN 1.2344 H-13 die casting tooling from Vyankatesh Engineering, India.'
  );

  return {
    title: { absolute: finalTitle },
    description,
    alternates: { canonical: pageUrl },
    openGraph: {
      title: finalTitle,
      description,
      url: pageUrl,
      type: 'article',
      images: [
        {
          url: article.coverImage,
          width: 1200,
          height: 630,
          alt: article.coverAlt,
        },
      ],
    },
    twitter: {
      card: 'summary_large_image',
      title: finalTitle,
      description,
    },
  };
}

function renderInlineBold(text: string): React.ReactNode {
  const parts = text.split(/(\*\*[^*]+\*\*)/g);
  return parts.map((part, i) => {
    if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
      return <strong key={i}>{part.slice(2, -2)}</strong>;
    }
    return part;
  });
}

function ArticleContentBlocks({ markdown }: { markdown: string }) {
  const lines = markdown.split(/\r?\n/);
  const blocks: React.ReactNode[] = [];
  let listItems: string[] = [];

  const flushList = (keyPrefix: number) => {
    if (listItems.length === 0) return;
    blocks.push(
      <ul key={`ul-${keyPrefix}`} className={kStyles.proseList}>
        {listItems.map((item, idx) => (
          <li key={idx}>{renderInlineBold(item)}</li>
        ))}
      </ul>
    );
    listItems = [];
  };

  lines.forEach((rawLine, idx) => {
    const line = rawLine.trim();
    if (!line) {
      flushList(idx);
      return;
    }
    if (line.startsWith('## ')) {
      flushList(idx);
      blocks.push(
        <h2 key={`h2-${idx}`} className={kStyles.proseH2}>
          {line.slice(3)}
        </h2>
      );
      return;
    }
    if (line.startsWith('### ')) {
      flushList(idx);
      blocks.push(
        <h3 key={`h3-${idx}`} className={kStyles.proseH3}>
          {line.slice(4)}
        </h3>
      );
      return;
    }
    if (line.startsWith('- ') || line.startsWith('* ')) {
      listItems.push(line.slice(2));
      return;
    }
    flushList(idx);
    blocks.push(
      <p key={`p-${idx}`} className={kStyles.proseP}>
        {renderInlineBold(line)}
      </p>
    );
  });

  flushList(lines.length + 1);
  return <>{blocks}</>;
}

export default async function KnowledgeArticlePage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const allArticles = await getKnowledgeArticles();
  const article = allArticles.find((a) => a.slug === slug);

  if (!article) {
    notFound();
  }

  const pageUrl = `${baseUrl}/knowledge/${article.slug}`;
  const relatedProducts = article.relatedProductSlugs
    .map((ps) => fallbackProducts.find((p) => p.slug === ps))
    .filter((p): p is NonNullable<typeof p> => Boolean(p));

  const otherGuides = allArticles.filter((a) => a.slug !== article.slug).slice(0, 4);
  const currentIdx = allArticles.findIndex((a) => a.slug === article.slug);
  const prevPost = currentIdx > 0 ? allArticles[currentIdx - 1] : null;
  const nextPost = currentIdx >= 0 && currentIdx < allArticles.length - 1 ? allArticles[currentIdx + 1] : null;
  const isBlogPost = article.postType === 'blog';

  const breadcrumbSchema = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Home', item: baseUrl },
      { '@type': 'ListItem', position: 2, name: 'Knowledge Hub', item: `${baseUrl}/knowledge` },
      { '@type': 'ListItem', position: 3, name: article.title, item: pageUrl },
    ],
  };

  const articleSchema = {
    '@context': 'https://schema.org',
    '@type': isBlogPost ? 'BlogPosting' : 'TechArticle',
    headline: article.title,
    description: article.seoDescription || article.excerpt,
    image: article.coverImage.startsWith('http') ? article.coverImage : `${baseUrl}${article.coverImage}`,
    datePublished: article.updatedAt,
    dateModified: article.updatedAt,
    mainEntityOfPage: { '@type': 'WebPage', '@id': pageUrl },
    author: { '@type': 'Organization', name: article.author || 'Vyankatesh Engineering' },
    publisher: { '@id': `${baseUrl}/#organization` },
  };

  const faqSchema =
    article.faqs.length > 0
      ? {
          '@context': 'https://schema.org',
          '@type': 'FAQPage',
          mainEntity: article.faqs.map((f) => ({
            '@type': 'Question',
            name: f.question,
            acceptedAnswer: { '@type': 'Answer', text: f.answer },
          })),
        }
      : null;

  const schemas = [breadcrumbSchema, articleSchema, ...(faqSchema ? [faqSchema] : [])];

  return (
    <>
      <StructuredData data={schemas} />

      <div className={styles.breadcrumb}>
        <div className="container">
          <nav aria-label="Breadcrumb">
            <ol className={styles.breadcrumbList}>
              <li><Link href="/">Home</Link></li>
              <li><ChevronRight size={14} aria-hidden="true" /></li>
              <li><Link href="/knowledge">Knowledge Hub</Link></li>
              <li><ChevronRight size={14} aria-hidden="true" /></li>
              <li aria-current="page" style={{ color: 'var(--neutral-900)', fontWeight: 500 }}>
                {article.category}
              </li>
            </ol>
          </nav>
        </div>
      </div>

      <header className={styles.hero}>
        <div className="container">
          <div style={{ marginBottom: 'var(--space-4)' }}>
            <Link
              href="/knowledge"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                color: 'var(--primary-300)',
                fontSize: 'var(--text-sm)',
                fontWeight: 600,
                textDecoration: 'none',
              }}
            >
              <ArrowLeft size={15} aria-hidden="true" /> Back to Knowledge Hub
            </Link>
          </div>
          <span className={styles.heroLabel}>
            {isBlogPost ? `Engineering Blog • ${article.category}` : article.category}
          </span>
          <h1 className={styles.heroTitle} style={{ fontSize: 'clamp(1.85rem, 3.8vw, 3rem)' }}>
            {article.title}
          </h1>
          <p className={styles.heroSubtitle}>{article.excerpt}</p>
          <div className={styles.heroBadges}>
            <span className={styles.heroBadge}>
              <User size={14} /> {article.author || 'Vyankatesh Engineering Desk'}
            </span>
            <span className={styles.heroBadge}>
              <Clock size={14} /> {article.readTime}
            </span>
            <span className={styles.heroBadge}>
              <Calendar size={14} /> Updated {article.updatedAt}
            </span>
          </div>
        </div>
      </header>

      <section className={styles.section}>
        <div className="container">
          <div className={kStyles.detailWrap}>
            <article className={kStyles.proseCard}>
              <div className={kStyles.coverFrame} data-protected-image="true">
                <Image
                  src={article.coverImage}
                  alt={article.coverAlt}
                  fill
                  priority
                  style={{ objectFit: 'cover' }}
                  sizes="(max-width: 960px) 100vw, 65vw"
                />
                <ImageWatermark variant="card" />
              </div>

              <ArticleContentBlocks markdown={article.content} />

              {article.faqs.length > 0 && (
                <div style={{ marginTop: 'var(--space-10)', paddingTop: 'var(--space-8)', borderTop: '1px solid var(--neutral-200)' }}>
                  <p className={styles.sectionLabel}>Engineering FAQ</p>
                  <h2 className={styles.sectionHeading} style={{ fontSize: '1.5rem' }}>
                    Frequently Asked Questions
                  </h2>
                  <div className={kStyles.faqList}>
                    {article.faqs.map((faq, idx) => (
                      <div key={idx} className={kStyles.faqItem}>
                        <h3 className={kStyles.faqQ}>{faq.question}</h3>
                        <p className={kStyles.faqA}>{faq.answer}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {(prevPost || nextPost) && (
                <nav className={kStyles.prevNextGrid} aria-label="Adjacent articles">
                  {prevPost ? (
                    <Link href={`/knowledge/${prevPost.slug}`} className={kStyles.prevNextCard}>
                      <span className={kStyles.prevNextLabel}>← Previous Article</span>
                      <span className={kStyles.prevNextTitle}>{prevPost.title}</span>
                    </Link>
                  ) : (
                    <div />
                  )}
                  {nextPost && (
                    <Link
                      href={`/knowledge/${nextPost.slug}`}
                      className={kStyles.prevNextCard}
                      style={{ textAlign: 'right' }}
                    >
                      <span className={kStyles.prevNextLabel}>Next Article →</span>
                      <span className={kStyles.prevNextTitle}>{nextPost.title}</span>
                    </Link>
                  )}
                </nav>
              )}
            </article>

            <aside className={kStyles.sidebarStack} aria-label="Related tooling and actions">
              {relatedProducts.length > 0 && (
                <div className={kStyles.sidebarBox}>
                  <h2 className={kStyles.sidebarTitle}>Related Tooling Products</h2>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-3)' }}>
                    {relatedProducts.map((prod) => {
                      const img = prod.images?.[0]?.url || '/products/core-pin-set.png';
                      return (
                        <Link
                          key={prod.slug}
                          href={`/products/${prod.slug}`}
                          className={kStyles.relatedProductLink}
                        >
                          <div className={kStyles.relatedProductThumb} data-protected-image="true">
                            <Image src={img} alt={prod.name} fill style={{ objectFit: 'cover' }} sizes="56px" />
                            <ImageWatermark variant="card" />
                          </div>
                          <div style={{ minWidth: 0 }}>
                            <div style={{ fontWeight: 700, fontSize: '0.92rem', color: 'var(--neutral-900)' }}>
                              {prod.name}
                            </div>
                            <div style={{ fontSize: '0.78rem', color: 'var(--primary-600)', fontWeight: 600 }}>
                              View Specifications →
                            </div>
                          </div>
                        </Link>
                      );
                    })}
                  </div>
                </div>
              )}

              <div className={kStyles.sidebarBox}>
                <h2 className={kStyles.sidebarTitle}>Engineering Support &amp; Catalogue</h2>
                <p style={{ fontSize: '0.88rem', color: 'var(--neutral-600)', lineHeight: 1.6, marginBottom: 'var(--space-4)' }}>
                  Need custom tolerances, deep hole drilling specs, or a batch quotation? Talk directly to our engineering team in India.
                </p>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-3)' }}>
                  <LinkButton href="/#contact" variant="primary" size="md" className="w-full justify-center">
                    Get a Technical Quote
                  </LinkButton>
                  <CatalogueDownloadButton
                    variant="outline"
                    size="md"
                    label="Download Catalogue PDF"
                    style={{ width: '100%', justifyContent: 'center' }}
                  />
                </div>
              </div>

              {otherGuides.length > 0 && (
                <div className={kStyles.sidebarBox}>
                  <h2 className={kStyles.sidebarTitle}>More Technical Guides</h2>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-3)' }}>
                    {otherGuides.map((g) => (
                      <Link
                        key={g.slug}
                        href={`/knowledge/${g.slug}`}
                        style={{
                          textDecoration: 'none',
                          color: 'var(--neutral-800)',
                          fontSize: '0.88rem',
                          fontWeight: 600,
                          display: 'flex',
                          alignItems: 'flex-start',
                          gap: '6px',
                          lineHeight: 1.45,
                        }}
                      >
                        <ArrowRight size={14} style={{ flexShrink: 0, marginTop: '3px', color: 'var(--primary-600)' }} />
                        <span>{g.title}</span>
                      </Link>
                    ))}
                  </div>
                </div>
              )}
            </aside>
          </div>
        </div>
      </section>
    </>
  );
}
