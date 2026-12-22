import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/security/adminAuth";
import { getPublicPortalPrefix } from "@/lib/admin-config";
import KnowledgeForm from "../_components/KnowledgeForm";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "New Knowledge Article",
  robots: { index: false, follow: false },
};

export default async function NewKnowledgePage() {
  await requireAdmin();
  const basePath = getPublicPortalPrefix();

  let products: { id: string; name: string; slug: string }[] = [];
  let existingCats: { category: string | null }[] = [];
  try {
    [products, existingCats] = await Promise.all([
      prisma.product.findMany({
        select: { id: true, name: true, slug: true },
        orderBy: { sortOrder: "asc" },
        take: 100,
      }),
      prisma.knowledgeArticle.findMany({ select: { category: true } }),
    ]);
  } catch {}

  const catSet = new Set<string>();
  for (const c of existingCats) if (c.category) catSet.add(c.category);
  const fallbackCats = ["Blog", "Industry Insights", "Case Study", "General", "Pins", "Inserts", "Dies", "Products", "Cooling Systems", "Manufacturing", "Quality"];
  for (const f of fallbackCats) catSet.add(f);
  const categories = Array.from(catSet).sort();

  return (
    <div className="vp-stack">
      <div className="vp-page-header">
        <div>
          <h1 className="vp-h1">New Knowledge Article</h1>
          <p className="vp-subtitle">
            Publish technical guides, engineering FAQs, and AEO structured content.
          </p>
        </div>
      </div>

      <KnowledgeForm mode="create" products={products} categories={categories} basePath={basePath} />
    </div>
  );
}
