import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/security/adminAuth";
import CategoriesClient, { type CategoryRow } from "./CategoriesClient";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Categories",
  robots: { index: false, follow: false },
};

export default async function PortalCategoriesPage() {
  await requireAdmin();

  let rows: CategoryRow[] = [];
  let dbError: string | null = null;

  try {
    const cats = await prisma.category.findMany({
      orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
      include: { _count: { select: { products: true } } },
    });
    rows = cats.map((c) => ({
      id: c.id,
      name: c.name,
      slug: c.slug,
      description: c.description,
      sortOrder: c.sortOrder,
      productCount: c._count.products,
    }));
  } catch {
    dbError = "Catalog database is currently unreachable or not yet migrated.";
  }

  return <CategoriesClient initialCategories={rows} dbError={dbError} />;
}
