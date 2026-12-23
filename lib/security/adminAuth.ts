import "server-only";

import { auth } from "@/lib/auth";
import { headers } from "next/headers";
import { getClientIp } from "@/lib/security/rateLimiter";

export interface AdminContext {
  userId: string;
  email: string;
  role: string;
  ip: string;
  userAgent: string;
}

/**
 * Defense-in-depth server-side authorization guard.
 * Must be called at the start of every admin Server Action, Route Handler,
 * and sensitive Server Component.
 */
export async function requireAdmin(): Promise<AdminContext> {
  const session = await auth();
  if (!session?.user) {
    throw new Error("Unauthorized");
  }

  const user = session.user as {
    id?: string;
    email?: string | null;
    role?: string;
    authAt?: number;
  };
  const role = (user.role ?? "").toLowerCase();
  if (role !== "admin") {
    throw new Error("Forbidden");
  }

  // Immediate session revocation check when backed by DB user accounts:
  // rotating the passphrase updates `users.updated_at`, invalidating older JWTs.
  if (user.id && user.id !== "env-admin" && typeof user.authAt === "number") {
    try {
      const { prisma } = await import("@/lib/db");
      const dbUser = await prisma.user.findUnique({
        where: { id: user.id },
        select: { role: true, updatedAt: true },
      });
      if (dbUser) {
        if ((dbUser.role ?? "").toLowerCase() !== "admin") {
          throw new Error("Forbidden");
        }
        const updatedMs = new Date(dbUser.updatedAt).getTime();
        if (Number.isFinite(updatedMs) && updatedMs > user.authAt + 2000) {
          throw new Error("Session expired after credential change");
        }
      }
    } catch (err) {
      if (
        err instanceof Error &&
        (err.message === "Forbidden" || err.message.startsWith("Session expired"))
      ) {
        throw err;
      }
      // DB unreachable -> allow verified signed JWT fallback safely
    }
  }

  let ip = "unknown";
  let userAgent = "unknown";
  try {
    const h = await headers();
    ip = getClientIp(h);
    userAgent = h.get("user-agent") || "unknown";
  } catch {
    // ignore outside request context
  }

  return {
    userId: user.id ?? "admin",
    email: user.email ?? "admin",
    role,
    ip,
    userAgent,
  };
}
