import { MetadataRoute } from 'next';
import { prisma } from '@/lib/db';
import { products as fallbackProducts } from '@/data/products';
import { getKnowledgeArticles } from '@/lib/knowledge';

export const revalidate = 3600;

const SITE_LASTMOD = '2026-12-21T00:00:00.000Z';

function resolveSitemapImage(rawUrl: string | undefined, baseUrl: string): string | null {
  if (!rawUrl) return null;
  if (/^https?:\/\//i.test(rawUrl)) return rawUrl;
  return `${baseUrl}${rawUrl.startsWith('/') ? rawUrl : `/${rawUrl}`}`;
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const rawUrl = process.env.NEXT_PUBLIC_SITE_URL || 'https://www.vyankateshengg.com';
  const baseUrl = rawUrl.includes('vyankateshengg.com') ? 'https://www.vyankateshengg.com' : (rawUrl.startsWith('http') ? rawUrl : `https://${rawUrl}`);

  let publishedProducts: { slug: string; images: string[]; lastmod?: string }[] = [];
  let categories: { slug: string }[] = [];

  try {
    const dbProducts = await prisma.product.findMany({
      where: { isPublished: true },
      select: {
        slug: true,
        updatedAt: true,
        category: { select: { slug: true } },
        images: { select: { blobUrl: true }, orderBy: { sortOrder: 'asc' } },
      },
    });
    if (dbProducts && dbProducts.length > 0) {
      publishedProducts = dbProducts.map((p: any) => ({
        slug: p.slug,
        images: Array.isArray(p.images)
          ? p.images
              .map((img: any) => resolveSitemapImage(img.blobUrl || img.url, baseUrl))
              .filter((u: string | null): u is string => Boolean(u))
          : [],
        lastmod: p.updatedAt ? new Date(p.updatedAt).toISOString() : SITE_LASTMOD,
      }));
      const catMap = new Map<string, { slug: string }>();
      for (const p of dbProducts) {
        if (p.category?.slug) catMap.set(p.category.slug, { slug: p.category.slug });
      }
      categories = Array.from(catMap.values());
    } else {
      throw new Error('Empty DB, fallback');
    }
  } catch (e) {
    console.error('[sitemap] DB fallback', e);
    publishedProducts = fallbackProducts
      .filter((product) => product.isPublished)
      .map((p) => ({
        slug: p.slug,
        images: (p.images || [])
          .map((img) => resolveSitemapImage(img.url, baseUrl))
          .filter((u): u is string => Boolean(u)),
      }));
    const categoryMap = new Map<string, { slug: string }>();
    fallbackProducts
      .filter((p) => p.isPublished)
      .forEach((product) => {
        if (product.category) {
          categoryMap.set(product.category.slug, { slug: product.category.slug });
        }
      });
    categories = Array.from(categoryMap.values());
  }

  // Static authority pages
  const staticPages: MetadataRoute.Sitemap = [
    {
      url: baseUrl,
      lastModified: SITE_LASTMOD,
      changeFrequency: 'daily',
      priority: 1.0,
      images: [
        `${baseUrl}/og-image.jpg`,
        `${baseUrl}/facilities/vmc-machining-new.jpg`,
        `${baseUrl}/facilities/deep-hole-drilling.jpg`,
        `${baseUrl}/facilities/edm-machining.jpg`,
        `${baseUrl}/facilities/cylindrical-grinding.jpg`,
      ],
    },
    {
      url: `${baseUrl}/about`,
      lastModified: SITE_LASTMOD,
      changeFrequency: 'monthly',
      priority: 0.9,
    },
    {
      url: `${baseUrl}/quality`,
      lastModified: SITE_LASTMOD,
      changeFrequency: 'monthly',
      priority: 0.9,
    },
    {
      url: `${baseUrl}/manufacturing-process`,
      lastModified: SITE_LASTMOD,
      changeFrequency: 'monthly',
      priority: 0.85,
    },
    {
      url: `${baseUrl}/industries`,
      lastModified: SITE_LASTMOD,
      changeFrequency: 'monthly',
      priority: 0.85,
    },
    {
      url: `${baseUrl}/why-choose-us`,
      lastModified: SITE_LASTMOD,
      changeFrequency: 'monthly',
      priority: 0.85,
    },
    {
      url: `${baseUrl}/gallery`,
      lastModified: SITE_LASTMOD,
      changeFrequency: 'weekly',
      priority: 0.8,
    },
    {
      url: `${baseUrl}/catalogue`,
      lastModified: SITE_LASTMOD,
      changeFrequency: 'monthly',
      priority: 0.8,
    },
    {
      url: `${baseUrl}/knowledge`,
      lastModified: SITE_LASTMOD,
      changeFrequency: 'weekly',
      priority: 0.9,
    },
    {
      url: `${baseUrl}/privacy-policy`,
      lastModified: SITE_LASTMOD,
      changeFrequency: 'yearly',
      priority: 0.4,
    },
    {
      url: `${baseUrl}/terms-of-service`,
      lastModified: SITE_LASTMOD,
      changeFrequency: 'yearly',
      priority: 0.4,
    },
    {
      url: `${baseUrl}/cookie-policy`,
      lastModified: SITE_LASTMOD,
      changeFrequency: 'yearly',
      priority: 0.4,
    },
  ];

  const productUrls: MetadataRoute.Sitemap = publishedProducts.map((product) => ({
    url: `${baseUrl}/products/${product.slug}`,
    lastModified: product.lastmod || SITE_LASTMOD,
    changeFrequency: 'weekly' as const,
    priority: 0.85,
    ...(product.images.length > 0 && { images: product.images }),
  }));

  const categoryUrls: MetadataRoute.Sitemap = categories.map((category) => ({
    url: `${baseUrl}/categories/${category.slug}`,
    lastModified: SITE_LASTMOD,
    changeFrequency: 'monthly' as const,
    priority: 0.8,
  }));

  const articles = await getKnowledgeArticles();
  const knowledgeUrls: MetadataRoute.Sitemap = articles.map((article) => ({
    url: `${baseUrl}/knowledge/${article.slug}`,
    lastModified: article.updatedAt ? new Date(article.updatedAt).toISOString() : SITE_LASTMOD,
    changeFrequency: 'monthly' as const,
    priority: 0.8,
  }));

  return [...staticPages, ...categoryUrls, ...productUrls, ...knowledgeUrls];
}
