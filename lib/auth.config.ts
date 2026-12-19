import type { NextAuthConfig } from "next-auth";
import { getPublicPortalPrefix } from "@/lib/admin-config";

const portalPrefix = getPublicPortalPrefix();
const useSecureCookies =
  process.env.NODE_ENV === "production" &&
  (process.env.NEXT_PUBLIC_SITE_URL ?? "").startsWith("https://");

/**
 * Edge-safe NextAuth v5 configuration used by `middleware.ts`.
 * Must never import Node-only modules (bcryptjs, pg, prisma, loginGuard, auditLog).
 */
export const authConfig = {
  trustHost: true,
  secret: process.env.AUTH_SECRET || process.env.NEXTAUTH_SECRET,
  session: {
    strategy: "jwt",
    maxAge: 8 * 60 * 60, // 8 hours
    updateAge: 60 * 60,
  },
  pages: {
    signIn: `${portalPrefix}/login`,
    error: `${portalPrefix}/login`,
  },
  cookies: {
    sessionToken: {
      name: `${useSecureCookies ? "__Secure-" : ""}authjs.session-token`,
      options: {
        httpOnly: true,
        sameSite: "lax",
        path: "/",
        secure: useSecureCookies,
      },
    },
    callbackUrl: {
      name: `${useSecureCookies ? "__Secure-" : ""}authjs.callback-url`,
      options: {
        httpOnly: true,
        sameSite: "lax",
        path: "/",
        secure: useSecureCookies,
      },
    },
    csrfToken: {
      name: `${useSecureCookies ? "__Host-" : ""}authjs.csrf-token`,
      options: {
        httpOnly: true,
        sameSite: "lax",
        path: "/",
        secure: useSecureCookies,
      },
    },
  },
  providers: [],
  callbacks: {
    async jwt({ token, user }) {
      if (user) {
        token.id = user.id;
        token.email = user.email;
        token.role = (user as { role?: string }).role ?? "admin";
      }
      return token;
    },
    async session({ session, token }) {
      if (token && session.user) {
        (session.user as { id?: string; role?: string }).id = token.id as string;
        (session.user as { id?: string; role?: string }).role =
          (token.role as string) ?? "admin";
        session.user.email = token.email as string;
      }
      return session;
    },
  },
} satisfies NextAuthConfig;
