"use server";

import bcrypt from "bcryptjs";
import { z } from "zod";
import { requireAdmin } from "@/lib/security/adminAuth";
import { recordAuditEvent } from "@/lib/security/auditLog";
import { constantTimeCompare } from "@/lib/security/loginGuard";

const passwordSchema = z
  .object({
    currentPassword: z.string().min(1, "Current passphrase is required"),
    newPassword: z
      .string()
      .min(12, "New passphrase must be at least 12 characters")
      .max(128, "New passphrase is too long")
      .regex(/[A-Z]/, "Must contain at least one uppercase letter")
      .regex(/[a-z]/, "Must contain at least one lowercase letter")
      .regex(/[0-9]/, "Must contain at least one number")
      .regex(/[^A-Za-z0-9]/, "Must contain at least one special character"),
    confirmPassword: z.string().min(1),
  })
  .refine((d) => d.newPassword === d.confirmPassword, {
    message: "New passphrases do not match",
    path: ["confirmPassword"],
  });

export async function changeAdminPassword(input: {
  currentPassword: string;
  newPassword: string;
  confirmPassword: string;
}): Promise<{
  success: boolean;
  mode: "database" | "env_hash";
  message: string;
  generatedHash?: string;
}> {
  const admin = await requireAdmin();
  const parsed = passwordSchema.parse(input);

  let dbUpdated = false;
  let dbHasUsers = false;

  try {
    const { prisma } = await import("@/lib/db");
    const count = await prisma.user.count();
    if (count > 0) {
      dbHasUsers = true;
      const user = await prisma.user.findUnique({
        where: { email: admin.email.toLowerCase() },
      });
      if (!user || !user.passwordHash) {
        throw new Error("Operator account record not found.");
      }
      const valid = await bcrypt.compare(parsed.currentPassword, user.passwordHash);
      if (!valid) {
        await recordAuditEvent({
          action: "PASSWORD_CHANGE_FAILED",
          actor: admin.email,
          ip: admin.ip,
          userAgent: admin.userAgent,
          status: "failure",
          severity: "warn",
          details: "Incorrect current passphrase",
        });
        throw new Error("Current passphrase is incorrect.");
      }

      const newHash = await bcrypt.hash(parsed.newPassword, 12);
      await prisma.user.update({
        where: { id: user.id },
        data: { passwordHash: newHash },
      });
      dbUpdated = true;
    }
  } catch (err) {
    if (dbHasUsers) {
      throw err instanceof Error ? err : new Error("Failed to update passphrase.");
    }
  }

  if (dbUpdated) {
    await recordAuditEvent({
      action: "PASSWORD_CHANGED",
      actor: admin.email,
      ip: admin.ip,
      userAgent: admin.userAgent,
      status: "success",
      severity: "info",
    });
    return {
      success: true,
      mode: "database",
      message: "Operator passphrase updated in the database (bcrypt cost 12).",
    };
  }

  // Env-based fallback verification when DB User table is empty/unconnected
  const envHash = process.env.ADMIN_PASSWORD_HASH?.trim();
  const envPlain = process.env.ADMIN_PASSWORD;
  let currentOk = false;
  if (envHash) {
    currentOk = await bcrypt.compare(parsed.currentPassword, envHash);
  } else if (envPlain) {
    currentOk = constantTimeCompare(parsed.currentPassword, envPlain);
  }

  if (!currentOk) {
    await recordAuditEvent({
      action: "PASSWORD_CHANGE_FAILED",
      actor: admin.email,
      ip: admin.ip,
      userAgent: admin.userAgent,
      status: "failure",
      severity: "warn",
      details: "Incorrect current passphrase (env mode)",
    });
    throw new Error("Current passphrase is incorrect.");
  }

  const generatedHash = await bcrypt.hash(parsed.newPassword, 12);
  await recordAuditEvent({
    action: "PASSWORD_HASH_GENERATED",
    actor: admin.email,
    ip: admin.ip,
    userAgent: admin.userAgent,
    status: "success",
    severity: "info",
  });

  return {
    success: true,
    mode: "env_hash",
    message:
      "Database User table is not active. Set ADMIN_PASSWORD_HASH in your environment variables to the generated bcrypt hash below and redeploy.",
    generatedHash,
  };
}
