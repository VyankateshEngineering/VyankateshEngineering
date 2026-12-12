import Link from "next/link";
import { Plus } from "lucide-react";
import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/security/adminAuth";
import { getPublicPortalPrefix } from "@/lib/admin-config";
import KnowledgeTableClient, { type KnowledgeArticleItem } from "./KnowledgeTableClient";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Knowledge Base",
  robots: { index: false, follow: false },
};

type SearchParams = {
  q?: string;
  category?: string;
  published?: string;
  page?: string;
  pageSize?: string;
};

export default async function PortalKnowledgePage({
  searchParams,
}: {
  searchParams: SearchParams | Promise<SearchParams>;
}) {
  await requireAdmin();
  const basePath = getPublicPortalPrefix();
  const sp = searchParams instanceof Promise ? await searchParams : searchParams;
  const q = (sp?.q ?? "").trim();
  const categoryFilter = (sp?.category ?? "").trim();
  const publishedFilter = (sp?.published ?? "").trim();
  const page = Math.max(1, parseInt(String(sp?.page ?? "1"), 10) || 1);
  const pageSize = Math.min(50, Math.max(5, parseInt(String(sp?.pageSize ?? "15"), 10) || 15));

  const andConditions: Record<string, unknown>[] = [];
  if (q) {
    andConditions.push({
      OR: [
        { title: { contains: q, mode: "insensitive" } },
        { slug: { contains: q, mode: "insensitive" } },
        { excerpt: { contains: q, mode: "insensitive" } },
      ],
    });
  }
  if (categoryFilter) andConditions.push({ category: categoryFilter });
  if (publishedFilter === "true" || publishedFilter === "false") {
    andConditions.push({ isPublished: publishedFilter === "true" });
  }
  const whereClause = andConditions.length ? { AND: andConditions } : {};

  let total = 0;
  let items: KnowledgeArticleItem[] = [];
  let categoriesRaw: { category: string | null }[] = [];
  let dbError: string | null = null;

  try {
    const [count, articles, cats] = await Promise.all([
      prisma.knowledgeArticle.count({ where: whereClause }),
      prisma.knowledgeArticle.findMany({
        where: whereClause,
        include: { faqs: { select: { id: true } } },
        orderBy: [{ updatedAt: "desc" }],
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
      prisma.knowledgeArticle.findMany({ select: { category: true } }),
    ]);
    total = count;
    categoriesRaw = cats;
    items = articles.map((a) => ({
      id: a.id,
      title: a.title,
      slug: a.slug,
      category: a.category,
      isPublished: a.isPublished,
      excerpt: a.excerpt,
      coverBlobUrl: a.coverBlobUrl,
      faqCount: a.faqs.length,
    }));
  } catch {
    dbError = "Knowledge database is currently unreachable or not yet migrated.";
  }

  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const uniqueCategories = Array.from(
    new Set(categoriesRaw.map((c) => c.category).filter(Boolean) as string[])
  ).sort();

  const buildQuery = (overrides: Partial<SearchParams>) => {
    const params = new URLSearchParams();
    const merged = {
      q,
      category: categoryFilter,
      published: publishedFilter,
      page: String(page),
      pageSize: String(pageSize),
      ...overrides,
    };
    if (merged.q) params.set("q", merged.q);
    if (merged.category) params.set("category", merged.category);
    if (merged.published) params.set("published", merged.published);
    if (merged.page) params.set("page", merged.page);
    if (merged.pageSize) params.set("pageSize", merged.pageSize);
    const qs = params.toString();
    return qs ? `?${qs}` : "";
  };

  return (
    <div className="vp-stack">
      <div className="vp-page-header">
        <div>
          <h1 className="vp-h1">Knowledge Base</h1>
          <p className="vp-subtitle">
            Manage technical guides, AEO articles, FAQs, and related product links.
          </p>
        </div>
        <Link href={`${basePath}/knowledge/new`} className="vp-btn vp-btn-primary">
          <Plus size={16} /> New Article
        </Link>
      </div>

      {dbError && (
        <div className="vp-alert vp-alert-warn">
          <strong>Database Notice:</strong> {dbError}
        </div>
      )}

      <form method="GET" className="vp-card vp-stack" style={{ gap: 14 }}>
        <div className="vp-grid-3">
          <div className="vp-field">
            <label htmlFor="q" className="vp-label">
              Search
            </label>
            <input
              id="q"
              name="q"
              defaultValue={q}
              placeholder="Search title, slug, or excerpt..."
              className="vp-input"
            />
          </div>
          <div className="vp-field">
            <label htmlFor="category" className="vp-label">
              Category
            </label>
            <select id="category" name="category" defaultValue={categoryFilter} className="vp-select">
              <option value="">All Categories</option>
              {uniqueCategories.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>
          <div className="vp-field">
            <label htmlFor="published" className="vp-label">
              Status
            </label>
            <select id="published" name="published" defaultValue={publishedFilter} className="vp-select">
              <option value="">All</option>
              <option value="true">Published</option>
              <option value="false">Draft</option>
            </select>
          </div>
        </div>
        <div className="vp-flex-between">
          <div className="vp-flex" style={{ gap: 8 }}>
            <button type="submit" className="vp-btn vp-btn-primary vp-btn-sm">
              Apply Filters
            </button>
            <Link href={`${basePath}/knowledge`} className="vp-btn vp-btn-secondary vp-btn-sm">
              Reset
            </Link>
          </div>
          <span className="vp-help">{total} article(s) total</span>
        </div>
      </form>

      <KnowledgeTableClient initialArticles={items} basePath={basePath} />

      {totalPages > 1 && (
        <div className="vp-table-footer" style={{ borderRadius: 10, border: "1px solid var(--neutral-200)" }}>
          <div>
            Page <strong>{page}</strong> of <strong>{totalPages}</strong>
          </div>
          <div className="vp-flex" style={{ gap: 6 }}>
            <Link
              href={`${basePath}/knowledge${buildQuery({ page: String(Math.max(1, page - 1)) })}`}
              className="vp-btn vp-btn-secondary vp-btn-sm"
            >
              Previous
            </Link>
            <Link
              href={`${basePath}/knowledge${buildQuery({ page: String(Math.min(totalPages, page + 1)) })}`}
              className="vp-btn vp-btn-secondary vp-btn-sm"
            >
              Next
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}
