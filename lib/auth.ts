import NextAuth from "next-auth";
import Credentials from "next-auth/providers/credentials";
import bcrypt from "bcryptjs";
import { authConfig } from "@/lib/auth.config";
import { getPublicPortalPrefix } from "@/lib/admin-config";
import { getClientIp } from "@/lib/security/rateLimiter";

function extractClientMeta(req?: Request): { ip: string; userAgent: string } {
  if (!req?.headers) return { ip: "unknown", userAgent: "unknown" };
  const ip = getClientIp(req.headers);
  const userAgent = req.headers.get("user-agent") || "unknown";
  return { ip, userAgent };
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export const { handlers, auth, signIn, signOut } = NextAuth({
  ...authConfig,
  providers: [
    Credentials({
      name: "Credentials",
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" },
      },
      async authorize(credentials, request) {
        const { ip, userAgent } = extractClientMeta(request);

        if (!credentials?.email || !credentials?.password) {
          return null;
        }

        const trap = String((credentials as Record<string, unknown>).company_code ?? "").trim();
        if (trap.length > 0) {
          return null;
        }

        const email = String(credentials.email).toLowerCase().trim();
        const password = String(credentials.password);

        if (!email || !password || email.length > 254 || password.length > 256) {
          return null;
        }

        const [
          {
            checkLoginAllowed,
            clearLoginFailures,
            constantTimeCompare,
            recordFailedLogin,
          },
          { recordAuditEvent },
        ] = await Promise.all([
          import("@/lib/security/loginGuard"),
          import("@/lib/security/auditLog"),
        ]);

        const guard = checkLoginAllowed(ip, email);
        if (!guard.allowed) {
          await recordAuditEvent({
            action: "LOGIN_BLOCKED_LOCKOUT",
            actor: email,
            ip,
            userAgent,
            status: "blocked",
            severity: "critical",
            details: `Locked out for ${guard.retryAfterSeconds}s after repeated failures`,
          });
          return null;
        }

        let authenticatedUser: { id: string; email: string; role: string } | null = null;
        let dbUserCount = 0;

        try {
          // Lazy import to keep middleware edge-compatible (prisma is Node-only)
          const { prisma } = await import("@/lib/db");
          dbUserCount = await prisma.user.count();

          if (dbUserCount > 0) {
            const user = await prisma.user.findUnique({
              where: { email },
            });

            if (user && user.passwordHash && (user.role ?? "").toLowerCase() === "admin") {
              const isValid = await bcrypt.compare(password, user.passwordHash);
              if (isValid) {
                authenticatedUser = {
                  id: user.id,
                  email: user.email,
                  role: "admin",
                };
              }
            }
          }
        } catch {
          // Database unreachable or unmigrated — allow env fallback check below if configured
        }

        // Secure env fallback ONLY when no DB operator accounts exist yet (unseeded/unreachable DB).
        // Once DB users exist, old env hashes/passwords cannot bypass rotated DB credentials.
        if (!authenticatedUser && dbUserCount === 0) {
          const envEmail = process.env.ADMIN_EMAIL?.toLowerCase().trim();
          const envPasswordHash = process.env.ADMIN_PASSWORD_HASH?.trim();
          const envPasswordPlain = process.env.ADMIN_PASSWORD;

          if (envEmail && constantTimeCompare(email, envEmail)) {
            if (envPasswordHash) {
              const valid = await bcrypt.compare(password, envPasswordHash);
              if (valid) {
                authenticatedUser = { id: "env-admin", email: envEmail, role: "admin" };
              }
            } else if (
              process.env.NODE_ENV !== "production" &&
              envPasswordPlain &&
              envPasswordPlain.length >= 12 &&
              envPasswordPlain !== "admin123" &&
              constantTimeCompare(password, envPasswordPlain)
            ) {
              authenticatedUser = { id: "env-admin", email: envEmail, role: "admin" };
            }
          }
        }

        if (!authenticatedUser) {
          const fail = recordFailedLogin(ip, email);
          await sleep(fail.delayMs);
          await recordAuditEvent({
            action: fail.locked ? "LOGIN_LOCKED_OUT" : "LOGIN_FAILED",
            actor: email,
            ip,
            userAgent,
            status: fail.locked ? "blocked" : "failure",
            severity: fail.locked ? "critical" : "warn",
            details: fail.locked
              ? "Account/IP temporarily locked after 5 failed attempts"
              : `Invalid credentials (${fail.attemptsRemaining} attempts remaining)`,
          });
          return null;
        }

        clearLoginFailures(ip, email);
        await recordAuditEvent({
          action: "LOGIN_SUCCESS",
          actor: authenticatedUser.email,
          ip,
          userAgent,
          status: "success",
          severity: "info",
        });

        return authenticatedUser;
      },
    }),
  ],
  callbacks: {
    async jwt({ token, user }) {
      if (user) {
        token.role = (user as unknown as { role?: string }).role ?? "admin";
        token.id = (user as unknown as { id?: string }).id;
        token.authAt = Date.now();
      }
      return token;
    },
    async session({ session, token }) {
      if (token && session.user) {
        (session.user as unknown as { id?: string }).id =
          token.sub ?? (token.id as string);
        (session.user as unknown as { role?: string }).role =
          token.role as string;
        (session.user as unknown as { authAt?: number }).authAt =
          typeof token.authAt === "number" ? token.authAt : undefined;
      }
      return session;
    },
    authorized({ auth: sessionAuth, request }) {
      const { pathname } = request.nextUrl;
      const prefix = getPublicPortalPrefix();
      const isPortal =
        pathname.startsWith(prefix) || pathname.startsWith("/ve-ops-9x4k2m");
      const isLogin =
        pathname === `${prefix}/login` || pathname === "/ve-ops-9x4k2m/login";
      const isAuthApi = pathname.startsWith("/api/auth");

      if (isAuthApi || isLogin) return true;
      if (isPortal) {
        const user = sessionAuth?.user as { role?: string } | undefined;
        return !!user && (user.role ?? "").toLowerCase() === "admin";
      }
      return true;
    },
  },
});
