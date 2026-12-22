"use server";

import { prisma } from "@/lib/db";
import { z } from "zod";
import { revalidateTag, revalidatePath } from "next/cache";
import { randomUUID } from "crypto";
import { deleteFromBlob as del, uploadToBlob } from "@/lib/blob";
import { requireAdmin } from "@/lib/security/adminAuth";
import { recordAuditEvent } from "@/lib/security/auditLog";
import { getPublicPortalPrefix, INTERNAL_PORTAL_PREFIX } from "@/lib/admin-config";
import { notifyIndexNow } from "@/lib/indexnow";

function revalidateGalleryPaths() {
  revalidateTag("gallery");
  const pub = getPublicPortalPrefix();
  try {
    revalidatePath("/gallery");
    revalidatePath("/");
    revalidatePath("/sitemap.xml");
    revalidatePath(`${INTERNAL_PORTAL_PREFIX}/gallery`);
    revalidatePath(`${pub}/gallery`);
    void notifyIndexNow(["/", "/gallery"]);
  } catch {}
}

function parseBoolean(v: unknown): boolean {
  if (typeof v === "boolean") return v;
  if (typeof v === "string") return v === "true" || v === "on" || v === "1";
  return false;
}

function parseIntSafe(v: unknown, fallback = 0): number {
  if (typeof v === "number") return Math.trunc(v);
  const n = parseInt(String(v ?? ""), 10);
  return Number.isFinite(n) ? n : fallback;
}

const idSchema = z.string().min(1).max(64).regex(/^[a-zA-Z0-9_-]+$/);

const galleryInputSchema = z.object({
  title: z.string().max(200).optional().nullable(),
  alt: z.string().max(500).optional().nullable(),
  caption: z.string().max(500).optional().nullable(),
  category: z.string().max(100).optional().nullable(),
  sortOrder: z.coerce.number().int().min(0).default(0),
  isPublished: z.boolean().default(true),
});

type GalleryInput = z.infer<typeof galleryInputSchema>;

function extractGalleryInput(
  formData: FormData | Record<string, unknown> | GalleryInput
): GalleryInput {
  if (typeof FormData !== "undefined" && formData instanceof FormData) {
    const fd = formData as FormData;
    const get = (k: string) => {
      const v = fd.get(k);
      return v === null ? undefined : String(v);
    };
    return {
      title: get("title") || null,
      alt: get("alt") || null,
      caption: get("caption") || null,
      category: get("category") || null,
      sortOrder: parseIntSafe(get("sortOrder") ?? "0", 0),
      isPublished: parseBoolean(get("isPublished")),
    };
  }
  if (formData && typeof formData === "object") {
    const obj = formData as Record<string, unknown>;
    return {
      title: obj.title ? String(obj.title) : null,
      alt: obj.alt ? String(obj.alt) : null,
      caption: obj.caption ? String(obj.caption) : null,
      category: obj.category ? String(obj.category) : null,
      sortOrder: parseIntSafe(obj.sortOrder, 0),
      isPublished: parseBoolean(obj.isPublished),
    };
  }
  throw new Error("Invalid input");
}

export async function createGalleryImage(input: FormData) {
  const admin = await requireAdmin();
  if (!(input instanceof FormData)) throw new Error("FormData required");
  const fd = input as FormData;
  const data = galleryInputSchema.parse(extractGalleryInput(fd));
  const file = fd.get("file") as unknown as File | null;

  if (!file || typeof file !== "object" || !("size" in file)) {
    throw new Error("File is required");
  }

  const uuid = randomUUID();
  const blobPath = `gallery/${uuid}.webp`;
  const blob = await uploadToBlob(file as File, blobPath);

  const created = await prisma.galleryImage.create({
    data: {
      blobUrl: blob.url,
      title: data.title,
      alt: data.alt,
      caption: data.caption,
      category: data.category,
      sortOrder: data.sortOrder,
      isPublished: data.isPublished,
    },
  });

  await recordAuditEvent({
    action: "GALLERY_IMAGE_CREATED",
    actor: admin.email,
    ip: admin.ip,
    userAgent: admin.userAgent,
    target: created.id,
    status: "success",
    severity: "info",
  });

  revalidateGalleryPaths();
  return { success: true as const, image: created };
}

export async function updateGalleryImage(
  id: string | FormData,
  input?: FormData | Record<string, unknown>
) {
  const admin = await requireAdmin();

  let galleryId = "";
  let fd: FormData | Record<string, unknown> | undefined = input;

  if (typeof FormData !== "undefined" && (id as unknown) instanceof FormData) {
    const form = id as unknown as FormData;
    galleryId = String(form.get("id") ?? form.get("imageId") ?? "");
    fd = form;
  } else {
    galleryId = String(id);
  }

  const validatedId = idSchema.parse(galleryId);
  if (!fd) throw new Error("FormData or input required");

  let data: GalleryInput;
  let file: File | null = null;

  if (typeof FormData !== "undefined" && fd instanceof FormData) {
    data = galleryInputSchema.parse(extractGalleryInput(fd));
    const rawFile = fd.get("file") as unknown as File | null;
    if (rawFile && typeof rawFile === "object" && "size" in rawFile && (rawFile as File).size > 0) {
      file = rawFile as File;
    }
  } else {
    data = galleryInputSchema.parse(extractGalleryInput(fd as Record<string, unknown>));
  }

  const existing = await prisma.galleryImage.findUnique({ where: { id: validatedId } });
  if (!existing) throw new Error("Gallery image not found");

  let blobUrl = existing.blobUrl;
  if (file) {
    const uuid = randomUUID();
    const blobPath = `gallery/${uuid}.webp`;
    const blob = await uploadToBlob(file, blobPath);
    try {
      await del(existing.blobUrl);
    } catch {}
    blobUrl = blob.url;
  }

  const updated = await prisma.galleryImage.update({
    where: { id: validatedId },
    data: {
      blobUrl,
      title: data.title,
      alt: data.alt,
      caption: data.caption,
      category: data.category,
      sortOrder: data.sortOrder,
      isPublished: data.isPublished,
    },
  });

  await recordAuditEvent({
    action: "GALLERY_IMAGE_UPDATED",
    actor: admin.email,
    ip: admin.ip,
    userAgent: admin.userAgent,
    target: updated.id,
    status: "success",
    severity: "info",
  });

  revalidateGalleryPaths();
  return { success: true as const, image: updated };
}

export async function deleteGalleryImage(input: string | FormData) {
  const admin = await requireAdmin();
  let id: string;
  if (typeof FormData !== "undefined" && (input as unknown) instanceof FormData) {
    const fd = input as unknown as FormData;
    id = String(fd.get("id") ?? fd.get("imageId") ?? "");
  } else {
    id = String(input);
  }
  const validatedId = idSchema.parse(id);
  const existing = await prisma.galleryImage.findUnique({ where: { id: validatedId } });
  if (!existing) throw new Error("Gallery image not found");

  try {
    await del(existing.blobUrl);
  } catch {}

  await prisma.galleryImage.delete({ where: { id: validatedId } });

  await recordAuditEvent({
    action: "GALLERY_IMAGE_DELETED",
    actor: admin.email,
    ip: admin.ip,
    userAgent: admin.userAgent,
    target: validatedId,
    status: "success",
    severity: "warn",
  });

  revalidateGalleryPaths();
  return { success: true as const };
}

export async function toggleGalleryPublish(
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
  const existing = await prisma.galleryImage.findUnique({ where: { id: parsed.id } });
  if (!existing) throw new Error("Gallery image not found");
  const newVal = parsed.isPublished !== undefined ? parsed.isPublished : !existing.isPublished;
  const updated = await prisma.galleryImage.update({
    where: { id: parsed.id },
    data: { isPublished: newVal },
  });

  await recordAuditEvent({
    action: "GALLERY_PUBLISH_TOGGLED",
    actor: admin.email,
    ip: admin.ip,
    userAgent: admin.userAgent,
    target: parsed.id,
    status: "success",
    severity: "info",
    details: `isPublished=${updated.isPublished}`,
  });

  revalidateGalleryPaths();
  return { success: true as const, isPublished: updated.isPublished };
}

export async function reorderGalleryImages(input: string[] | FormData) {
  const admin = await requireAdmin();
  let orderedIds: string[] = [];
  if (typeof FormData !== "undefined" && (input as unknown) instanceof FormData) {
    const fd = input as unknown as FormData;
    const raw = fd.get("orderedIds") ?? fd.get("ids");
    if (raw) {
      try {
        const parsed = JSON.parse(String(raw));
        if (Array.isArray(parsed)) orderedIds = parsed;
      } catch {
        orderedIds = String(raw)
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean);
      }
    } else {
      const all = fd.getAll("id").map((v: FormDataEntryValue) => String(v));
      if (all.length) orderedIds = all;
    }
  } else if (Array.isArray(input)) {
    orderedIds = input;
  } else {
    throw new Error("Invalid input for reorderGalleryImages");
  }

  const validated = z.array(idSchema).min(1).parse(orderedIds);

  await prisma.$transaction(
    validated.map((id, idx) =>
      prisma.galleryImage.update({
        where: { id },
        data: { sortOrder: idx },
      })
    )
  );

  await recordAuditEvent({
    action: "GALLERY_REORDERED",
    actor: admin.email,
    ip: admin.ip,
    userAgent: admin.userAgent,
    status: "success",
    severity: "info",
  });

  revalidateGalleryPaths();
  return { success: true as const };
}
