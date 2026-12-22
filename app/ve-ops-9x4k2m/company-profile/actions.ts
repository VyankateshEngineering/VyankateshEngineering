"use server";

import { prisma } from "@/lib/db";
import { z } from "zod";
import { revalidateTag, revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/security/adminAuth";
import { recordAuditEvent } from "@/lib/security/auditLog";
import { isSafeMapEmbedUrl, sanitizeInput } from "@/lib/security/sanitize";
import { getPublicPortalPrefix, INTERNAL_PORTAL_PREFIX } from "@/lib/admin-config";
import { notifyIndexNow } from "@/lib/indexnow";

function revalidateCompanyPaths() {
  revalidateTag("company");
  const pub = getPublicPortalPrefix();
  try {
    revalidatePath("/company-profile");
    revalidatePath("/about");
    revalidatePath("/");
    revalidatePath(`${INTERNAL_PORTAL_PREFIX}/company-profile`);
    revalidatePath(`${pub}/company-profile`);
    revalidatePath("/sitemap.xml");
    void notifyIndexNow(["/", "/about"]);
  } catch {}
}

const addressSchema = z
  .object({
    street: z.string().max(300).optional(),
    locality: z.string().max(150).optional(),
    region: z.string().max(150).optional(),
    postalCode: z.string().max(32).optional(),
    country: z.string().max(100).optional(),
  })
  .optional()
  .nullable();

const geoSchema = z
  .object({
    lat: z.coerce.number().min(-90).max(90).optional(),
    lng: z.coerce.number().min(-180).max(180).optional(),
  })
  .optional()
  .nullable();

const contactSchema = z
  .object({
    email: z.string().email().max(254).optional().or(z.literal("")),
    phone: z.string().max(50).optional(),
    mapEmbedUrl: z
      .string()
      .max(600)
      .refine((v) => !v || isSafeMapEmbedUrl(v), {
        message: "Map embed URL must be a valid HTTPS Google Maps URL.",
      })
      .optional(),
  })
  .optional()
  .nullable();

const processItemSchema = z.object({
  title: z.string().min(1).max(150),
  desc: z.string().max(1000).optional().nullable(),
});

const companyProfileSchema = z.object({
  name: z.string().min(2, "Name required").max(200),
  description: z.string().min(10, "Description must be at least 10 characters").max(10000),
  foundedYear: z.coerce.number().int().min(1800).max(2100).optional().nullable(),
  address: addressSchema,
  geo: geoSchema,
  contact: contactSchema,
  capabilities: z.array(z.string().max(200)).optional().default([]),
  processes: z.array(processItemSchema).optional().nullable(),
  industries: z.array(z.string().max(150)).optional().default([]),
});

export type CompanyProfilePayload = z.infer<typeof companyProfileSchema>;

export async function upsertCompanyProfile(input: CompanyProfilePayload) {
  const admin = await requireAdmin();
  const data = companyProfileSchema.parse(input);

  const sanitizedName = sanitizeInput(data.name.trim());
  const sanitizedDesc = sanitizeInput(data.description.trim());

  const existing = await prisma.companyProfile.findFirst();

  const payload = {
    name: sanitizedName,
    description: sanitizedDesc,
    foundedYear: data.foundedYear ?? null,
    address: (data.address ?? undefined) as never,
    geo: (data.geo ?? undefined) as never,
    contact: (data.contact ?? undefined) as never,
    capabilities: (data.capabilities ?? []).map((c) => sanitizeInput(c.trim())).filter(Boolean),
    processes: (data.processes ?? undefined) as never,
    industries: (data.industries ?? []).map((i) => sanitizeInput(i.trim())).filter(Boolean),
  };

  const result = existing
    ? await prisma.companyProfile.update({ where: { id: existing.id }, data: payload })
    : await prisma.companyProfile.create({ data: payload });

  await recordAuditEvent({
    action: "COMPANY_PROFILE_UPDATED",
    actor: admin.email,
    ip: admin.ip,
    userAgent: admin.userAgent,
    target: result.id,
    status: "success",
    severity: "info",
  });

  revalidateCompanyPaths();
  return { success: true as const, profile: result };
}
