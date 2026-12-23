import { prisma } from '@/lib/db';
import { isSafeHttpUrl } from '@/lib/security/sanitize';
import {
  FALLBACK_KNOWLEDGE_ARTICLES,
  type KnowledgeArticlePublic,
  type KnowledgeFaqItem,
  type KnowledgePostType,
} from '@/data/knowledge';

function normalizeContent(raw: unknown): string {
  if (!raw) return '';
  if (typeof raw === 'string') return raw;
  if (typeof raw === 'object' && raw !== null) {
    const obj = raw as Record<string, unknown>;
    if (typeof obj.mdx === 'string') return obj.mdx;
    if (typeof obj.body === 'string') return obj.body;
    if (typeof obj.value === 'string') return obj.value;
    try {
      return JSON.stringify(raw, null, 2);
    } catch {
      return '';
    }
  }
  return String(raw);
}

function estimateReadTime(content: string): string {
  const words = content.trim().split(/\s+/).filter(Boolean).length;
  const mins = Math.max(3, Math.ceil(words / 180));
  return `${mins} min read`;
}

function inferPostType(category: string, explicit?: KnowledgePostType): KnowledgePostType {
  if (explicit) return explicit;
  if (/\b(blog|insight|case\s*study|news|operations|sourcing)\b/i.test(category)) {
    return 'blog';
  }
  return 'guide';
}

export async function getKnowledgeArticles(): Promise<KnowledgeArticlePublic[]> {
  let dbArticles: KnowledgeArticlePublic[] = [];

  try {
    const rows = await prisma.knowledgeArticle.findMany({
      where: { isPublished: true },
      include: {
        faqs: { orderBy: { sortOrder: 'asc' } },
      },
      orderBy: [{ updatedAt: 'desc' }],
    });

    if (Array.isArray(rows) && rows.length > 0) {
      dbArticles = rows.map((row) => {
        const textContent = normalizeContent(row.content);
        const faqs: KnowledgeFaqItem[] = (row.faqs || [])
          .filter((f) => f.question?.trim() && f.answer?.trim())
          .map((f) => ({ question: f.question.trim(), answer: f.answer.trim() }));
        const category = row.category?.trim() || 'Tooling Engineering';

        return {
          slug: row.slug,
          title: row.title,
          excerpt:
            row.excerpt?.trim() ||
            textContent.replace(/[#*\-`>]+/g, ' ').trim().slice(0, 180) ||
            row.title,
          postType: inferPostType(category),
          category,
          author: 'Vyankatesh Engineering Desk',
          tags: [category, 'Die Casting Tooling', 'DIN 1.2344 H-13'],
          coverImage:
            row.coverBlobUrl?.trim() && isSafeHttpUrl(row.coverBlobUrl.trim())
              ? row.coverBlobUrl.trim()
              : '/products/jet-cool-core-pins.png',
          coverAlt: row.title,
          readTime: estimateReadTime(textContent || row.excerpt || ''),
          updatedAt: row.updatedAt ? new Date(row.updatedAt).toISOString().slice(0, 10) : '2026-12-20',
          seoTitle: row.seoTitle?.trim() || undefined,
          seoDescription: row.seoDescription?.trim() || undefined,
          content: textContent || row.excerpt || '',
          faqs,
          relatedProductSlugs: ['core-pin', 'jet-cool-core-pin', 'hpdc-insert'],
        };
      });
    }
  } catch {
    // Database unreachable or unmigrated -> fall back safely to curated articles
  }

  const seen = new Set(dbArticles.map((a) => a.slug));
  const merged = [...dbArticles];
  for (const fallback of FALLBACK_KNOWLEDGE_ARTICLES) {
    if (!seen.has(fallback.slug)) {
      const category = fallback.category;
      merged.push({
        ...fallback,
        postType: inferPostType(category, fallback.postType),
        author: fallback.author || 'Vyankatesh Engineering Desk',
        tags: fallback.tags || [category],
      });
    }
  }
  return merged;
}

export async function getKnowledgeArticleBySlug(slug: string): Promise<KnowledgeArticlePublic | null> {
  const articles = await getKnowledgeArticles();
  return articles.find((a) => a.slug === slug) ?? null;
}
