import { prisma } from "@/lib/db";
import { notFound } from "next/navigation";
import { requireAdmin } from "@/lib/security/adminAuth";
import { getPublicPortalPrefix } from "@/lib/admin-config";
import KnowledgeForm from "../_components/KnowledgeForm";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Edit Knowledge Article",
  robots: { index: false, follow: false },
};

type Props = { params: { id: string } | Promise<{ id: string }> };

function extractRelatedProductIds(content: unknown): string[] {
  if (!content || typeof content !== "object" || Array.isArray(content)) return [];
  const obj = content as Record<string, unknown>;
  const val = obj.relatedProductIds;
  if (Array.isArray(val)) return val.filter((x) => typeof x === "string") as string[];
  return [];
}

export default async function EditKnowledgePage({ params }: Props) {
  await requireAdmin();
  const basePath = getPublicPortalPrefix();
  const { id } = params instanceof Promise ? await params : params;

  const [article, products, existingCats] = await Promise.all([
    prisma.knowledgeArticle.findUnique({
      where: { id },
      include: { faqs: { orderBy: { sortOrder: "asc" } } },
    }),
    prisma.product.findMany({
      select: { id: true, name: true, slug: true },
      orderBy: { sortOrder: "asc" },
      take: 100,
    }),
    prisma.knowledgeArticle.findMany({ select: { category: true } }),
  ]);

  if (!article) notFound();

  const catSet = new Set<string>();
  for (const c of existingCats) if (c.category) catSet.add(c.category);
  const fallbackCats = ["Blog", "Industry Insights", "Case Study", "General", "Pins", "Inserts", "Dies", "Products", "Cooling Systems", "Manufacturing", "Quality"];
  for (const f of fallbackCats) catSet.add(f);
  const categories = Array.from(catSet).sort();

  const initialData = {
    id: article.id,
    slug: article.slug,
    title: article.title,
    excerpt: article.excerpt,
    content: article.content,
    coverBlobUrl: article.coverBlobUrl,
    category: article.category,
    isPublished: article.isPublished,
    seoTitle: article.seoTitle,
    seoDescription: article.seoDescription,
    faqs: article.faqs.map((f) => ({
      question: f.question,
      answer: f.answer,
      sortOrder: f.sortOrder,
    })),
    relatedProductIds: extractRelatedProductIds(article.content),
  };

  return (
    <div className="vp-stack">
      <div className="vp-page-header">
        <div>
          <h1 className="vp-h1">Edit Knowledge Article</h1>
          <p className="vp-subtitle">
            Editing <strong>{article.title}</strong> (<span className="vp-mono">/{article.slug}</span>)
          </p>
        </div>
      </div>

      <KnowledgeForm
        initialData={initialData}
        mode="edit"
        products={products}
        categories={categories}
        basePath={basePath}
      />
    </div>
  );
}
