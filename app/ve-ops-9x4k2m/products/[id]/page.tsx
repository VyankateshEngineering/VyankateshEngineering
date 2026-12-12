import { prisma } from "@/lib/db";
import { notFound } from "next/navigation";
import { requireAdmin } from "@/lib/security/adminAuth";
import { getPublicPortalPrefix } from "@/lib/admin-config";
import ProductForm from "../_components/ProductForm";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Edit Product",
  robots: { index: false, follow: false },
};

type Props = { params: { id: string } | Promise<{ id: string }> };

export default async function EditProductPage({ params }: Props) {
  await requireAdmin();
  const basePath = getPublicPortalPrefix();
  const { id } = params instanceof Promise ? await params : params;

  const [categories, product] = await Promise.all([
    prisma.category.findMany({
      orderBy: { sortOrder: "asc" },
      select: { id: true, name: true, slug: true },
    }),
    prisma.product.findUnique({
      where: { id },
      include: {
        images: { orderBy: [{ sortOrder: "asc" }] },
        faqs: { orderBy: { sortOrder: "asc" } },
      },
    }),
  ]);

  if (!product) notFound();

  const initialData = {
    id: product.id,
    name: product.name,
    slug: product.slug,
    categoryId: product.categoryId,
    description: product.description,
    overview: product.overview,
    specs: (product.specs as Record<string, string> | null) ?? null,
    features: product.features ?? [],
    applications: product.applications,
    applicationsList: product.applicationsList ?? [],
    industries: product.industries ?? [],
    material: product.material,
    tolerance: product.tolerance,
    surfaceFinish: product.surfaceFinish,
    customization: product.customization,
    availableSizes: product.availableSizes,
    qualityNote: product.qualityNote,
    seoTitle: product.seoTitle,
    seoDescription: product.seoDescription,
    isPublished: product.isPublished,
    isFeatured: product.isFeatured,
    sortOrder: product.sortOrder,
    images: product.images.map((img) => ({
      id: img.id,
      blobUrl: img.blobUrl,
      alt: img.alt,
      caption: img.caption,
      sortOrder: img.sortOrder,
      isPrimary: img.isPrimary,
    })),
    faqs: product.faqs.map((f) => ({
      id: f.id,
      question: f.question,
      answer: f.answer,
      sortOrder: f.sortOrder,
    })),
  };

  return (
    <div className="vp-stack">
      <div className="vp-page-header">
        <div>
          <h1 className="vp-h1">Edit Product</h1>
          <p className="vp-subtitle">
            Editing <strong>{product.name}</strong> (<span className="vp-mono">/{product.slug}</span>)
          </p>
        </div>
      </div>

      <ProductForm categories={categories} initialData={initialData} mode="edit" basePath={basePath} />
    </div>
  );
}
