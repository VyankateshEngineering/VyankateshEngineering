import Link from "next/link";
import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/security/adminAuth";
import { getPublicPortalPrefix } from "@/lib/admin-config";
import ProductForm from "../_components/ProductForm";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "New Product",
  robots: { index: false, follow: false },
};

export default async function NewProductPage() {
  await requireAdmin();
  const basePath = getPublicPortalPrefix();

  let categories: { id: string; name: string; slug: string }[] = [];
  let dbError: string | null = null;
  try {
    categories = await prisma.category.findMany({
      orderBy: { sortOrder: "asc" },
      select: { id: true, name: true, slug: true },
    });
  } catch {
    dbError = "Database is currently unreachable.";
  }

  if (dbError) {
    return (
      <div className="vp-stack">
        <h1 className="vp-h1">New Product</h1>
        <div className="vp-alert vp-alert-warn">{dbError}</div>
      </div>
    );
  }

  if (categories.length === 0) {
    return (
      <div className="vp-stack">
        <h1 className="vp-h1">New Product</h1>
        <div className="vp-alert vp-alert-warn">
          No product categories exist yet. Create at least one category before adding products.
        </div>
        <div>
          <Link href={`${basePath}/categories`} className="vp-btn vp-btn-primary">
            Manage Categories
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="vp-stack">
      <div className="vp-page-header">
        <div>
          <h1 className="vp-h1">New Product</h1>
          <p className="vp-subtitle">
            Add a new product to the catalog with technical specifications, FAQs, and SEO metadata.
          </p>
        </div>
      </div>

      <ProductForm categories={categories} mode="create" basePath={basePath} />
    </div>
  );
}
