"use server";

import { z } from "zod";
import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/security/adminAuth";
import { recordAuditEvent } from "@/lib/security/auditLog";
import { getPublicPortalPrefix, INTERNAL_PORTAL_PREFIX } from "@/lib/admin-config";

const idSchema = z
  .string()
  .min(1)
  .max(64)
  .regex(/^[a-zA-Z0-9-]+$/, "Invalid inquiry ID");

const statusSchema = z.enum(["NEW", "CONTACTED", "QUOTED", "CLOSED"]);

function revalidateInquiryPages() {
  const pub = getPublicPortalPrefix();
  revalidatePath(`${INTERNAL_PORTAL_PREFIX}/inquiries`);
  revalidatePath(`${pub}/inquiries`);
  revalidatePath(INTERNAL_PORTAL_PREFIX);
  revalidatePath(pub);
}

export async function updateInquiryStatus(id: string, status: string) {
  const admin = await requireAdmin();
  const validId = idSchema.parse(id);
  const validStatus = statusSchema.parse(status);

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) {
    throw new Error("Supabase service credentials are not configured.");
  }

  const query = new URLSearchParams({ id: `eq.${validId}` });
  const res = await fetch(`${url}/rest/v1/inquiries?${query.toString()}`, {
    method: "PATCH",
    headers: {
      "Content-Type": "application/json",
      apikey: key,
      Authorization: `Bearer ${key}`,
      Prefer: "return=minimal",
    },
    body: JSON.stringify({ status: validStatus }),
  });

  if (!res.ok) {
    throw new Error("Failed to update inquiry status.");
  }

  await recordAuditEvent({
    action: "INQUIRY_STATUS_UPDATED",
    actor: admin.email,
    ip: admin.ip,
    userAgent: admin.userAgent,
    target: validId,
    status: "success",
    severity: "info",
    details: `Status set to ${validStatus}`,
  });

  revalidateInquiryPages();
  return { success: true as const, status: validStatus };
}

export async function deleteInquiry(id: string) {
  const admin = await requireAdmin();
  const validId = idSchema.parse(id);

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) {
    throw new Error("Supabase service credentials are not configured.");
  }

  const query = new URLSearchParams({ id: `eq.${validId}` });
  const res = await fetch(`${url}/rest/v1/inquiries?${query.toString()}`, {
    method: "DELETE",
    headers: {
      apikey: key,
      Authorization: `Bearer ${key}`,
    },
  });

  if (!res.ok) {
    throw new Error("Failed to delete inquiry.");
  }

  await recordAuditEvent({
    action: "INQUIRY_DELETED",
    actor: admin.email,
    ip: admin.ip,
    userAgent: admin.userAgent,
    target: validId,
    status: "success",
    severity: "warn",
  });

  revalidateInquiryPages();
  return { success: true as const };
}
