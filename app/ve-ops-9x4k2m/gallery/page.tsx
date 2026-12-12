import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/security/adminAuth";
import GalleryManager from "./GalleryManager";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Gallery",
  robots: { index: false, follow: false },
};

async function getCategories() {
  try {
    const cats = await prisma.category.findMany({ orderBy: { sortOrder: "asc" } });
    if (cats.length > 0) return cats;
  } catch {}
  const fallback = ["Pins", "Inserts", "Dies", "Products", "Cores", "Gallery", "Cooling Systems", "Accessories"];
  return fallback.map((name) => ({
    id: name,
    name,
    slug: name.toLowerCase().replace(/\s+/g, "-"),
  }));
}

export default async function PortalGalleryPage() {
  await requireAdmin();

  let images: Awaited<ReturnType<typeof prisma.galleryImage.findMany>> = [];
  let categories: Awaited<ReturnType<typeof getCategories>> = [];
  let dbError: string | null = null;

  try {
    [images, categories] = await Promise.all([
      prisma.galleryImage.findMany({ orderBy: [{ sortOrder: "asc" }, { createdAt: "desc" }] }),
      getCategories(),
    ]);
  } catch {
    dbError = "Gallery database is currently unreachable or not yet migrated.";
    categories = await getCategories();
  }

  return (
    <div className="vp-stack">
      <div className="vp-page-header">
        <div>
          <h1 className="vp-h1">Parts &amp; Facility Gallery</h1>
          <p className="vp-subtitle">
            Upload, categorize, publish, and reorder gallery photography shown on the website.
          </p>
        </div>
        <span className="vp-badge vp-badge-neutral">{images.length} Images</span>
      </div>

      {dbError && (
        <div className="vp-alert vp-alert-warn">
          <strong>Database Notice:</strong> {dbError}
        </div>
      )}

      <GalleryManager initialImages={images} categories={categories} />
    </div>
  );
}
