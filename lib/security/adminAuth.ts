import "server-only";

import { auth } from "@/lib/auth";
import { headers } from "next/headers";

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

  const user = session.user as { id?: string; email?: string | null; role?: string };
  const role = (user.role ?? "").toLowerCase();
  if (role !== "admin") {
    throw new Error("Forbidden");
  }

  let ip = "unknown";
  let userAgent = "unknown";
  try {
    const h = await headers();
    ip =
      h.get("x-forwarded-for")?.split(",")[0]?.trim() ||
      h.get("x-real-ip")?.trim() ||
      "unknown";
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
