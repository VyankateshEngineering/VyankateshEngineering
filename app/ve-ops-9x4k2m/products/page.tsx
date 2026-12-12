import Link from "next/link";
import { Plus } from "lucide-react";
import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/security/adminAuth";
import { getPublicPortalPrefix } from "@/lib/admin-config";
import ProductsTableClient, { type ProductListItem } from "./ProductsTableClient";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Products",
  robots: { index: false, follow: false },
};

type SearchParams = {
  q?: string;
  category?: string;
  published?: string;
  page?: string;
  pageSize?: string;
};

export default async function PortalProductsPage({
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
        { name: { contains: q, mode: "insensitive" } },
        { slug: { contains: q, mode: "insensitive" } },
        { description: { contains: q, mode: "insensitive" } },
      ],
    });
  }
  if (categoryFilter) andConditions.push({ categoryId: categoryFilter });
  if (publishedFilter === "true" || publishedFilter === "false") {
    andConditions.push({ isPublished: publishedFilter === "true" });
  }
  const whereClause = andConditions.length ? { AND: andConditions } : {};

  let categories: { id: string; name: string }[] = [];
  let total = 0;
  let items: ProductListItem[] = [];
  let dbError: string | null = null;

  try {
    const [cats, count, dbProducts] = await Promise.all([
      prisma.category.findMany({ orderBy: { sortOrder: "asc" }, select: { id: true, name: true } }),
      prisma.product.count({ where: whereClause }),
      prisma.product.findMany({
        where: whereClause,
        include: {
          category: true,
          images: { orderBy: [{ isPrimary: "desc" }, { sortOrder: "asc" }] },
        },
        orderBy: [{ sortOrder: "asc" }, { updatedAt: "desc" }],
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
    ]);
    categories = cats;
    total = count;
    items = dbProducts.map((p) => ({
      id: p.id,
      name: p.name,
      slug: p.slug,
      isPublished: p.isPublished,
      isFeatured: p.isFeatured,
      sortOrder: p.sortOrder,
      categoryName: p.category.name,
      thumbUrl: p.images[0]?.blobUrl ?? null,
    }));
  } catch {
    dbError = "Catalog database is currently unreachable or not yet migrated. Public pages remain active with fallback data.";
  }

  const totalPages = Math.max(1, Math.ceil(total / pageSize));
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
          <h1 className="vp-h1">Products Catalog</h1>
          <p className="vp-subtitle">
            Manage product specifications, images, FAQs, publishing state, and display order.
          </p>
        </div>
        <Link href={`${basePath}/products/new`} className="vp-btn vp-btn-primary">
          <Plus size={16} /> Add Product
        </Link>
      </div>

      {dbError && (
        <div className="vp-alert vp-alert-warn">
          <strong>Database Notice:</strong> {dbError}
        </div>
      )}

      {/* Filter Toolbar */}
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
              placeholder="Search name, slug, or description..."
              className="vp-input"
            />
          </div>
          <div className="vp-field">
            <label htmlFor="category" className="vp-label">
              Category
            </label>
            <select
              id="category"
              name="category"
              defaultValue={categoryFilter}
              className="vp-select"
            >
              <option value="">All Categories</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>
          <div className="vp-field">
            <label htmlFor="published" className="vp-label">
              Status
            </label>
            <select
              id="published"
              name="published"
              defaultValue={publishedFilter}
              className="vp-select"
            >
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
            <Link href={`${basePath}/products`} className="vp-btn vp-btn-secondary vp-btn-sm">
              Reset
            </Link>
          </div>
          <span className="vp-help">{total} product(s) total</span>
        </div>
      </form>

      <ProductsTableClient initialProducts={items} basePath={basePath} />

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="vp-table-footer" style={{ borderRadius: 10, border: "1px solid var(--neutral-200)" }}>
          <div>
            Page <strong>{page}</strong> of <strong>{totalPages}</strong>
          </div>
          <div className="vp-flex" style={{ gap: 6 }}>
            <Link
              href={`${basePath}/products${buildQuery({ page: String(Math.max(1, page - 1)) })}`}
              className="vp-btn vp-btn-secondary vp-btn-sm"
              aria-disabled={page <= 1}
            >
              Previous
            </Link>
            <Link
              href={`${basePath}/products${buildQuery({ page: String(Math.min(totalPages, page + 1)) })}`}
              className="vp-btn vp-btn-secondary vp-btn-sm"
              aria-disabled={page >= totalPages}
            >
              Next
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}
