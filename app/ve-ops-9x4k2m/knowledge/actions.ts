"use server";

import { prisma } from "@/lib/db";
import { z } from "zod";
import { revalidateTag, revalidatePath } from "next/cache";
import { del } from "@vercel/blob";
import { uploadToBlob } from "@/lib/blob";
import { requireAdmin } from "@/lib/security/adminAuth";
import { recordAuditEvent } from "@/lib/security/auditLog";
import { isSafeHttpUrl } from "@/lib/security/sanitize";
import { getPublicPortalPrefix, INTERNAL_PORTAL_PREFIX } from "@/lib/admin-config";

function revalidateKnowledgePaths(slug?: string | null) {
  revalidateTag("knowledge");
  const pub = getPublicPortalPrefix();
  try {
    revalidatePath("/knowledge");
    revalidatePath(`${INTERNAL_PORTAL_PREFIX}/knowledge`);
    revalidatePath(`${pub}/knowledge`);
    revalidatePath("/sitemap.xml");
    if (slug) revalidatePath(`/knowledge/${slug}`);
  } catch {}
}

function parseBoolean(v: unknown): boolean {
  if (typeof v === "boolean") return v;
  if (typeof v === "string") return v === "true" || v === "on" || v === "1";
  return false;
}

const slugRegex = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const idSchema = z.string().min(1).max(64).regex(/^[a-zA-Z0-9_-]+$/);

function slugify(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");
}

const faqInputSchema = z.object({
  question: z.string().min(1, "Question required").max(500),
  answer: z.string().min(1, "Answer required").max(5000),
  sortOrder: z.coerce.number().int().min(0).default(0),
});

const knowledgeFormSchema = z.object({
  slug: z.string().min(2).max(200).regex(slugRegex, "Invalid slug format"),
  title: z.string().min(2, "Title too short").max(200),
  excerpt: z.string().max(500).optional().nullable(),
  content: z.any().optional().nullable(),
  category: z.string().max(100).optional().nullable(),
  isPublished: z.boolean().default(false),
  seoTitle: z.string().max(70).optional().nullable(),
  seoDescription: z.string().max(320).optional().nullable(),
  faqs: z.array(faqInputSchema).optional().default([]),
  relatedProductIds: z.array(idSchema).optional().default([]),
});

type KnowledgeInput = z.infer<typeof knowledgeFormSchema>;

function extractKnowledgeInput(
  input: FormData | Record<string, unknown> | KnowledgeInput
): KnowledgeInput {
  const parseJsonArray = (raw: string | null | undefined): string[] => {
    if (!raw) return [];
    try {
      const p = JSON.parse(raw);
      if (Array.isArray(p)) return p.filter((x) => typeof x === "string") as string[];
      return [];
    } catch {
      return raw
        .split(/[\n,]+/)
        .map((s) => s.trim())
        .filter(Boolean);
    }
  };

  const parseFaqs = (raw: string | null | undefined): z.infer<typeof faqInputSchema>[] => {
    if (!raw) return [];
    try {
      const p = JSON.parse(raw);
      if (Array.isArray(p)) return p;
    } catch {}
    return [];
  };

  const parseContent = (raw: unknown): unknown => {
    if (raw == null) return null;
    if (typeof raw === "object") return raw;
    if (typeof raw === "string") {
      const trimmed = raw.trim();
      if (!trimmed) return null;
      try {
        return JSON.parse(trimmed);
      } catch {
        return trimmed;
      }
    }
    return null;
  };

  if (typeof FormData !== "undefined" && input instanceof FormData) {
    const fd = input as FormData;
    const get = (k: string) => {
      const v = fd.get(k);
      return v === null ? undefined : String(v);
    };
    const titleRaw = get("title")?.trim() || "";
    const slugRaw = get("slug")?.trim() || "";
    const slug = slugRaw ? slugRaw : slugify(titleRaw);

    const relatedRaw = get("relatedProductIds") ?? get("relatedProducts");
    let relatedProductIds: string[] = [];
    if (relatedRaw) {
      relatedProductIds = parseJsonArray(relatedRaw);
    }

    const contentRaw = fd.get("content");
    const contentParsed = contentRaw != null ? parseContent(String(contentRaw)) : null;

    return {
      slug,
      title: titleRaw,
      excerpt: get("excerpt") || null,
      content: contentParsed,
      category: get("category") || null,
      isPublished: parseBoolean(get("isPublished")),
      seoTitle: get("seoTitle") || null,
      seoDescription: get("seoDescription") || null,
      faqs: parseFaqs(get("faqs")),
      relatedProductIds,
    };
  }

  if (input && typeof input === "object") {
    const obj = input as Record<string, unknown>;
    const title = String(obj.title ?? "").trim();
    const slugCand = String(obj.slug ?? "").trim();
    const slug = slugCand ? slugCand : slugify(title);

    let relatedProductIds: string[] = [];
    const rawRelated = obj.relatedProductIds ?? obj.relatedProducts;
    if (Array.isArray(rawRelated)) {
      relatedProductIds = rawRelated.filter((x) => typeof x === "string") as string[];
    } else if (typeof rawRelated === "string") {
      relatedProductIds = parseJsonArray(rawRelated);
    }

    let faqs: z.infer<typeof faqInputSchema>[] = [];
    if (Array.isArray(obj.faqs)) faqs = obj.faqs as z.infer<typeof faqInputSchema>[];
    else if (typeof obj.faqs === "string") {
      try {
        const p = JSON.parse(obj.faqs as string);
        if (Array.isArray(p)) faqs = p;
      } catch {}
    }

    return {
      slug,
      title,
      excerpt: obj.excerpt ? String(obj.excerpt) : null,
      content: parseContent(obj.content),
      category: obj.category ? String(obj.category) : null,
      isPublished: parseBoolean(obj.isPublished),
      seoTitle: obj.seoTitle ? String(obj.seoTitle) : null,
      seoDescription: obj.seoDescription ? String(obj.seoDescription) : null,
      faqs,
      relatedProductIds,
    };
  }

  throw new Error("Invalid input");
}

async function handleCoverUpload(file: File | null | undefined, slug: string): Promise<string | null> {
  if (!file || typeof file !== "object" || !("size" in file) || (file as File).size === 0) return null;
  const blobPath = `knowledge/${slug}.webp`;
  const blob = await uploadToBlob(file as File, blobPath);
  return blob.url;
}

export async function createKnowledgeArticle(input: FormData | Record<string, unknown>) {
  const admin = await requireAdmin();
  const parsedInput = extractKnowledgeInput(input as FormData | Record<string, unknown>);
  const data = knowledgeFormSchema.parse(parsedInput);

  const existing = await prisma.knowledgeArticle.findUnique({ where: { slug: data.slug } });
  if (existing) throw new Error(`Slug "${data.slug}" already exists`);

  if (data.relatedProductIds.length) {
    const found = await prisma.product.findMany({
      where: { id: { in: data.relatedProductIds } },
      select: { id: true },
    });
    const foundIds = new Set(found.map((p) => p.id));
    const missing = data.relatedProductIds.filter((id) => !foundIds.has(id));
    if (missing.length) throw new Error(`Related products not found: ${missing.join(", ")}`);
  }

  let coverBlobUrl: string | null = null;
  if (typeof FormData !== "undefined" && input instanceof FormData) {
    const fd = input as FormData;
    const file = fd.get("coverFile") as unknown as File | null;
    if (file && typeof file === "object" && "size" in file && (file as File).size > 0) {
      coverBlobUrl = await handleCoverUpload(file as File, data.slug);
    } else {
      const urlRaw = fd.get("coverBlobUrl");
      if (urlRaw) {
        const candidate = String(urlRaw).trim();
        if (candidate && !isSafeHttpUrl(candidate)) {
          throw new Error("Cover URL must be a valid HTTPS or relative image path.");
        }
        coverBlobUrl = candidate || null;
      }
    }
  } else if (input && typeof input === "object") {
    const obj = input as Record<string, unknown>;
    if (obj.coverBlobUrl) {
      const candidate = String(obj.coverBlobUrl).trim();
      if (candidate && !isSafeHttpUrl(candidate)) {
        throw new Error("Cover URL must be a valid HTTPS or relative image path.");
      }
      coverBlobUrl = candidate || null;
    }
  }

  let contentToStore: unknown = data.content;
  if (data.relatedProductIds.length) {
    if (contentToStore && typeof contentToStore === "object" && !Array.isArray(contentToStore)) {
      contentToStore = {
        ...(contentToStore as Record<string, unknown>),
        relatedProductIds: data.relatedProductIds,
      };
    } else if (typeof contentToStore === "string" && contentToStore) {
      contentToStore = { mdx: contentToStore, relatedProductIds: data.relatedProductIds };
    } else if (!contentToStore) {
      contentToStore = { relatedProductIds: data.relatedProductIds };
    } else {
      contentToStore = { value: contentToStore, relatedProductIds: data.relatedProductIds };
    }
  }

  const article = await prisma.knowledgeArticle.create({
    data: {
      slug: data.slug,
      title: data.title,
      excerpt: data.excerpt,
      content: contentToStore === null || contentToStore === undefined ? undefined : (contentToStore as never),
      coverBlobUrl,
      category: data.category,
      isPublished: data.isPublished,
      seoTitle: data.seoTitle,
      seoDescription: data.seoDescription,
      faqs: data.faqs.length
        ? {
            create: data.faqs.map((f, idx) => ({
              question: f.question,
              answer: f.answer,
              sortOrder: f.sortOrder ?? idx,
            })),
          }
        : undefined,
    },
    include: { faqs: true },
  });

  await recordAuditEvent({
    action: "KNOWLEDGE_CREATED",
    actor: admin.email,
    ip: admin.ip,
    userAgent: admin.userAgent,
    target: article.slug,
    status: "success",
    severity: "info",
  });

  revalidateKnowledgePaths(article.slug);
  return { success: true as const, article };
}

export async function updateKnowledgeArticle(
  id: string | FormData,
  input?: FormData | Record<string, unknown>
) {
  const admin = await requireAdmin();
  let articleId = "";
  let rawInput: FormData | Record<string, unknown> | undefined = input;

  if (typeof FormData !== "undefined" && (id as unknown) instanceof FormData) {
    const fd = id as unknown as FormData;
    articleId = String(fd.get("id") ?? fd.get("articleId") ?? "");
    rawInput = fd;
  } else {
    articleId = String(id);
  }

  const validatedId = idSchema.parse(articleId);
  if (!rawInput) throw new Error("Input required");

  const parsedInput = extractKnowledgeInput(rawInput as FormData | Record<string, unknown>);
  const data = knowledgeFormSchema.parse(parsedInput);

  const existing = await prisma.knowledgeArticle.findUnique({
    where: { id: validatedId },
    include: { faqs: true },
  });
  if (!existing) throw new Error("Knowledge article not found");

  if (data.slug !== existing.slug) {
    const slugExists = await prisma.knowledgeArticle.findUnique({ where: { slug: data.slug } });
    if (slugExists) throw new Error(`Slug "${data.slug}" already exists`);
  }

  if (data.relatedProductIds.length) {
    const found = await prisma.product.findMany({
      where: { id: { in: data.relatedProductIds } },
      select: { id: true },
    });
    const foundIds = new Set(found.map((p) => p.id));
    const missing = data.relatedProductIds.filter((pid) => !foundIds.has(pid));
    if (missing.length) throw new Error(`Related products not found: ${missing.join(", ")}`);
  }

  let coverBlobUrl: string | null | undefined = undefined;
  if (typeof FormData !== "undefined" && rawInput instanceof FormData) {
    const fd = rawInput as FormData;
    const file = fd.get("coverFile") as unknown as File | null;
    if (file && typeof file === "object" && "size" in file && (file as File).size > 0) {
      const newCoverUrl = await handleCoverUpload(file as File, data.slug);
      if (existing.coverBlobUrl && existing.coverBlobUrl !== newCoverUrl) {
        try {
          await del(existing.coverBlobUrl);
        } catch {}
      }
      coverBlobUrl = newCoverUrl;
    } else {
      const urlRaw = fd.get("coverBlobUrl");
      if (urlRaw !== null && urlRaw !== undefined) {
        const str = String(urlRaw).trim();
        if (str && !isSafeHttpUrl(str)) {
          throw new Error("Cover URL must be a valid HTTPS or relative image path.");
        }
        coverBlobUrl = str ? str : null;
        if (!str && existing.coverBlobUrl) {
          try {
            await del(existing.coverBlobUrl);
          } catch {}
        }
      }
    }
  } else if (rawInput && typeof rawInput === "object") {
    const obj = rawInput as Record<string, unknown>;
    if ("coverBlobUrl" in obj) {
      const str = obj.coverBlobUrl ? String(obj.coverBlobUrl).trim() : "";
      if (str && !isSafeHttpUrl(str)) {
        throw new Error("Cover URL must be a valid HTTPS or relative image path.");
      }
      coverBlobUrl = str || null;
    }
  }

  let contentToStore: unknown = data.content;
  if (data.relatedProductIds.length) {
    if (contentToStore && typeof contentToStore === "object" && !Array.isArray(contentToStore)) {
      contentToStore = {
        ...(contentToStore as Record<string, unknown>),
        relatedProductIds: data.relatedProductIds,
      };
    } else if (typeof contentToStore === "string" && contentToStore) {
      contentToStore = { mdx: contentToStore, relatedProductIds: data.relatedProductIds };
    } else if (!contentToStore) {
      contentToStore = { relatedProductIds: data.relatedProductIds };
    } else {
      contentToStore = { value: contentToStore, relatedProductIds: data.relatedProductIds };
    }
  } else if (
    contentToStore &&
    typeof contentToStore === "object" &&
    !Array.isArray(contentToStore) &&
    "relatedProductIds" in (contentToStore as Record<string, unknown>)
  ) {
    const c = { ...(contentToStore as Record<string, unknown>) };
    delete c.relatedProductIds;
    contentToStore = Object.keys(c).length ? c : null;
    if (
      contentToStore &&
      typeof contentToStore === "object" &&
      "mdx" in (contentToStore as Record<string, unknown>) &&
      Object.keys(contentToStore as object).length === 1
    ) {
      contentToStore = (contentToStore as Record<string, unknown>).mdx;
    }
  }

  const updated = await prisma.$transaction(async (tx) => {
    await tx.knowledgeFAQ.deleteMany({ where: { articleId: validatedId } });
    return tx.knowledgeArticle.update({
      where: { id: validatedId },
      data: {
        slug: data.slug,
        title: data.title,
        excerpt: data.excerpt,
        content: contentToStore === undefined ? undefined : (contentToStore as never),
        ...(coverBlobUrl !== undefined ? { coverBlobUrl } : {}),
        category: data.category,
        isPublished: data.isPublished,
        seoTitle: data.seoTitle,
        seoDescription: data.seoDescription,
        faqs: data.faqs.length
          ? {
              create: data.faqs.map((f, idx) => ({
                question: f.question,
                answer: f.answer,
                sortOrder: f.sortOrder ?? idx,
              })),
            }
          : undefined,
      },
      include: { faqs: true },
    });
  });

  await recordAuditEvent({
    action: "KNOWLEDGE_UPDATED",
    actor: admin.email,
    ip: admin.ip,
    userAgent: admin.userAgent,
    target: updated.slug,
    status: "success",
    severity: "info",
  });

  revalidateKnowledgePaths(existing.slug);
  revalidateKnowledgePaths(updated.slug);
  return { success: true as const, article: updated };
}

export async function deleteKnowledgeArticle(input: string | FormData) {
  const admin = await requireAdmin();
  let id: string;
  if (typeof FormData !== "undefined" && (input as unknown) instanceof FormData) {
    const fd = input as unknown as FormData;
    id = String(fd.get("id") ?? fd.get("articleId") ?? "");
  } else {
    id = String(input);
  }
  const validatedId = idSchema.parse(id);
  const existing = await prisma.knowledgeArticle.findUnique({ where: { id: validatedId } });
  if (!existing) throw new Error("Knowledge article not found");

  if (existing.coverBlobUrl) {
    try {
      await del(existing.coverBlobUrl);
    } catch {}
  }

  await prisma.knowledgeArticle.delete({ where: { id: validatedId } });

  await recordAuditEvent({
    action: "KNOWLEDGE_DELETED",
    actor: admin.email,
    ip: admin.ip,
    userAgent: admin.userAgent,
    target: existing.slug,
    status: "success",
    severity: "warn",
  });

  revalidateKnowledgePaths(existing.slug);
  return { success: true as const };
}

export async function toggleKnowledgePublish(
  input: string | FormData | { id: string; isPublished?: boolean }
) {
  const admin = await requireAdmin();
  let id: string;
  let isPublished: boolean | undefined;
  if (typeof FormData !== "undefined" && (input as unknown) instanceof FormData) {
    const fd = input as unknown as FormData;
    id = String(fd.get("id") ?? "");
    const raw = fd.get("isPublished");
    if (raw !== null) isPublished = parseBoolean(String(raw));
  } else if (input && typeof input === "object" && "id" in (input as Record<string, unknown>)) {
    const obj = input as { id: string; isPublished?: boolean };
    id = obj.id;
    isPublished = obj.isPublished;
  } else {
    id = String(input);
  }

  const parsed = z.object({ id: idSchema, isPublished: z.boolean().optional() }).parse({
    id,
    isPublished,
  });
  const existing = await prisma.knowledgeArticle.findUnique({ where: { id: parsed.id } });
  if (!existing) throw new Error("Knowledge article not found");
  const newVal = parsed.isPublished !== undefined ? parsed.isPublished : !existing.isPublished;
  const updated = await prisma.knowledgeArticle.update({
    where: { id: parsed.id },
    data: { isPublished: newVal },
  });

  await recordAuditEvent({
    action: "KNOWLEDGE_PUBLISH_TOGGLED",
    actor: admin.email,
    ip: admin.ip,
    userAgent: admin.userAgent,
    target: updated.slug,
    status: "success",
    severity: "info",
    details: `isPublished=${updated.isPublished}`,
  });

  revalidateKnowledgePaths(updated.slug);
  return { success: true as const, isPublished: updated.isPublished };
}
