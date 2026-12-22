"use server";

import { prisma } from "@/lib/db";
import { z } from "zod";
import { revalidatePath, revalidateTag } from "next/cache";
import { requireAdmin } from "@/lib/security/adminAuth";
import { recordAuditEvent } from "@/lib/security/auditLog";
import { sanitizeInput } from "@/lib/security/sanitize";
import { getPublicPortalPrefix, INTERNAL_PORTAL_PREFIX } from "@/lib/admin-config";
import { notifyIndexNow } from "@/lib/indexnow";

const slugRegex = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

const categorySchema = z.object({
  name: z.string().min(2, "Name must be at least 2 characters").max(120),
  slug: z.string().min(2).max(120).regex(slugRegex, "Slug must be lowercase alphanumeric with hyphens"),
  description: z.string().max(2000).optional().nullable(),
  sortOrder: z.coerce.number().int().min(0).default(0),
});

function revalidateCategoryPaths(slug?: string) {
  revalidateTag("products");
  const pub = getPublicPortalPrefix();
  try {
    revalidatePath("/");
    revalidatePath("/sitemap.xml");
    revalidatePath(`${INTERNAL_PORTAL_PREFIX}/categories`);
    revalidatePath(`${pub}/categories`);
    revalidatePath(`${INTERNAL_PORTAL_PREFIX}/products`);
    revalidatePath(`${pub}/products`);
    if (slug) revalidatePath(`/categories/${slug}`);
    void notifyIndexNow(["/", ...(slug ? [`/categories/${slug}`] : [])]);
  } catch {
    // ignore outside request
  }
}

export async function createCategory(input: {
  name: string;
  slug: string;
  description?: string | null;
  sortOrder?: number;
}) {
  const admin = await requireAdmin();
  const parsed = categorySchema.parse({
    name: sanitizeInput(input.name.trim()),
    slug: input.slug.trim().toLowerCase(),
    description: input.description ? sanitizeInput(input.description.trim()) : null,
    sortOrder: input.sortOrder ?? 0,
  });

  const existing = await prisma.category.findFirst({
    where: { OR: [{ slug: parsed.slug }, { name: parsed.name }] },
  });
  if (existing) {
    throw new Error("A category with that name or slug already exists.");
  }

  const category = await prisma.category.create({
    data: {
      name: parsed.name,
      slug: parsed.slug,
      description: parsed.description,
      sortOrder: parsed.sortOrder,
    },
  });

  await recordAuditEvent({
    action: "CATEGORY_CREATED",
    actor: admin.email,
    ip: admin.ip,
    userAgent: admin.userAgent,
    target: category.slug,
    status: "success",
    severity: "info",
  });

  revalidateCategoryPaths(category.slug);
  return { success: true as const, category };
}

export async function updateCategory(
  id: string,
  input: {
    name: string;
    slug: string;
    description?: string | null;
    sortOrder?: number;
  }
) {
  const admin = await requireAdmin();
  const validId = z.string().min(1).max(64).parse(id);
  const parsed = categorySchema.parse({
    name: sanitizeInput(input.name.trim()),
    slug: input.slug.trim().toLowerCase(),
    description: input.description ? sanitizeInput(input.description.trim()) : null,
    sortOrder: input.sortOrder ?? 0,
  });

  const existing = await prisma.category.findUnique({ where: { id: validId } });
  if (!existing) throw new Error("Category not found.");

  const conflict = await prisma.category.findFirst({
    where: {
      NOT: { id: validId },
      OR: [{ slug: parsed.slug }, { name: parsed.name }],
    },
  });
  if (conflict) {
    throw new Error("Another category already uses this name or slug.");
  }

  const updated = await prisma.category.update({
    where: { id: validId },
    data: {
      name: parsed.name,
      slug: parsed.slug,
      description: parsed.description,
      sortOrder: parsed.sortOrder,
    },
  });

  await recordAuditEvent({
    action: "CATEGORY_UPDATED",
    actor: admin.email,
    ip: admin.ip,
    userAgent: admin.userAgent,
    target: updated.slug,
    status: "success",
    severity: "info",
  });

  revalidateCategoryPaths(existing.slug);
  revalidateCategoryPaths(updated.slug);
  return { success: true as const, category: updated };
}

export async function deleteCategory(id: string) {
  const admin = await requireAdmin();
  const validId = z.string().min(1).max(64).parse(id);

  const cat = await prisma.category.findUnique({
    where: { id: validId },
    include: { _count: { select: { products: true } } },
  });
  if (!cat) throw new Error("Category not found.");
  if (cat._count.products > 0) {
    throw new Error(
      `Cannot delete "${cat.name}" while ${cat._count.products} product(s) belong to it. Reassign those products first.`
    );
  }

  await prisma.category.delete({ where: { id: validId } });

  await recordAuditEvent({
    action: "CATEGORY_DELETED",
    actor: admin.email,
    ip: admin.ip,
    userAgent: admin.userAgent,
    target: cat.slug,
    status: "success",
    severity: "warn",
  });

  revalidateCategoryPaths(cat.slug);
  return { success: true as const };
}

export async function reorderCategories(orderedIds: string[]) {
  const admin = await requireAdmin();
  const validated = z.array(z.string().min(1).max(64)).min(1).parse(orderedIds);

  await prisma.$transaction(
    validated.map((id, idx) =>
      prisma.category.update({
        where: { id },
        data: { sortOrder: idx },
      })
    )
  );

  await recordAuditEvent({
    action: "CATEGORIES_REORDERED",
    actor: admin.email,
    ip: admin.ip,
    userAgent: admin.userAgent,
    status: "success",
    severity: "info",
  });

  revalidateCategoryPaths();
  return { success: true as const };
}
