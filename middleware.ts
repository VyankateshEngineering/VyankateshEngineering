import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import NextAuth from "next-auth";
import { authConfig } from "@/lib/auth.config";
import {
  getPublicPortalPrefix,
  INTERNAL_PORTAL_PREFIX,
  isDecoyProbePath,
} from "@/lib/admin-config";

const { auth } = NextAuth(authConfig);

interface RateLimitRecord {
  count: number;
  resetTime: number;
}

const MAX_RATE_KEYS = 10_000;
const rateLimitStore = new Map<string, RateLimitRecord>();
const CLEANUP_INTERVAL = 60_000;
let lastCleanup = Date.now();

function cleanupStore(): void {
  const now = Date.now();
  if (rateLimitStore.size > MAX_RATE_KEYS) {
    rateLimitStore.clear();
    lastCleanup = now;
    return;
  }
  if (now - lastCleanup < CLEANUP_INTERVAL) return;
  lastCleanup = now;
  for (const [key, record] of rateLimitStore) {
    if (now > record.resetTime) {
      rateLimitStore.delete(key);
    }
  }
}

function checkRateLimit(
  key: string,
  limit: number,
  windowMs: number
): { allowed: boolean; remaining: number } {
  cleanupStore();
  const now = Date.now();
  const record = rateLimitStore.get(key);

  if (!record || now > record.resetTime) {
    rateLimitStore.set(key, { count: 1, resetTime: now + windowMs });
    return { allowed: true, remaining: limit - 1 };
  }

  if (record.count >= limit) {
    return { allowed: false, remaining: 0 };
  }

  record.count += 1;
  return { allowed: true, remaining: limit - record.count };
}

function buildSanitizedHeaders(req: NextRequest, pathname: string): Headers {
  const h = new Headers(req.headers);
  // Strip any client-supplied internal routing or Next.js subrequest spoof headers
  h.delete("x-middleware-subrequest");
  h.delete("x-portal-request");
  h.delete("x-portal-base");
  h.delete("x-invoke-path");
  h.set("x-pathname", pathname);
  h.set("x-url", req.nextUrl.href);
  return h;
}

function stealthNotFound(req: NextRequest): NextResponse {
  const notFoundUrl = req.nextUrl.clone();
  notFoundUrl.pathname = "/__stealth_404__";
  notFoundUrl.search = "";
  const res = NextResponse.rewrite(notFoundUrl, { status: 404 });
  res.headers.set("X-Robots-Tag", "noindex, nofollow, noarchive");
  res.headers.set("Cache-Control", "no-store, no-cache, must-revalidate, private");
  return res;
}

export default auth((req: NextRequest & { auth: unknown }) => {
  const path = req.nextUrl.pathname;
  const ip =
    req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    req.headers.get("x-real-ip")?.trim() ||
    "unknown";

  const publicPrefix = getPublicPortalPrefix();

  // 1. Stealth-block common scanner/admin probe paths with an opaque 404
  if (isDecoyProbePath(path)) {
    return stealthNotFound(req);
  }

  // 2. If ADMIN_PORTAL_PATH is customized, hide the underlying internal folder from direct access
  if (
    publicPrefix !== INTERNAL_PORTAL_PREFIX &&
    (path === INTERNAL_PORTAL_PREFIX || path.startsWith(`${INTERNAL_PORTAL_PREFIX}/`))
  ) {
    return stealthNotFound(req);
  }

  // 3. Disguised Operations Portal routing & protection
  const isPortalRequest =
    path === publicPrefix || path.startsWith(`${publicPrefix}/`);

  if (isPortalRequest) {
    const subPath = path.slice(publicPrefix.length) || "/";
    const isLogin = subPath === "/login" || subPath.startsWith("/login/");

    // Rate limit portal traffic (stricter on login page)
    const portalLimit = isLogin ? 30 : 120;
    const { allowed } = checkRateLimit(
      `${ip}:portal:${isLogin ? "login" : "app"}`,
      portalLimit,
      60_000
    );
    if (!allowed) {
      return new NextResponse("Too many requests.", {
        status: 429,
        headers: {
          "Retry-After": "60",
          "Cache-Control": "no-store",
          "X-Robots-Tag": "noindex, nofollow",
        },
      });
    }

    const session = (req as unknown as {
      auth?: { user?: { role?: string } };
    }).auth;
    const isAdminAuthenticated =
      !!session?.user && (session.user.role ?? "").toLowerCase() === "admin";

    if (!isLogin && !isAdminAuthenticated) {
      const loginUrl = req.nextUrl.clone();
      loginUrl.pathname = `${publicPrefix}/login`;
      loginUrl.search = "";
      loginUrl.searchParams.set("callbackUrl", path + req.nextUrl.search);
      const redir = NextResponse.redirect(loginUrl);
      redir.headers.set("X-Robots-Tag", "noindex, nofollow, noarchive");
      redir.headers.set("Cache-Control", "no-store, no-cache, must-revalidate, private");
      return redir;
    }

    if (isLogin && isAdminAuthenticated) {
      const dashUrl = req.nextUrl.clone();
      dashUrl.pathname = publicPrefix;
      dashUrl.search = "";
      const redir = NextResponse.redirect(dashUrl);
      redir.headers.set("X-Robots-Tag", "noindex, nofollow, noarchive");
      redir.headers.set("Cache-Control", "no-store");
      return redir;
    }

    const requestHeaders = buildSanitizedHeaders(req, path);
    requestHeaders.set("x-portal-request", "1");
    requestHeaders.set("x-portal-base", publicPrefix);

    const rewriteUrl = req.nextUrl.clone();
    rewriteUrl.pathname = `${INTERNAL_PORTAL_PREFIX}${subPath === "/" ? "" : subPath}`;

    const response = NextResponse.rewrite(rewriteUrl, {
      request: { headers: requestHeaders },
    });
    response.headers.set("X-Robots-Tag", "noindex, nofollow, noarchive, nosnippet");
    response.headers.set("Cache-Control", "no-store, no-cache, must-revalidate, private");
    response.headers.set("Pragma", "no-cache");
    return response;
  }

  // 4. Rate limit & harden API routes
  if (path.startsWith("/api/")) {
    const isInquiry = path === "/api/inquiries";
    const isAuth = path.startsWith("/api/auth");
    const limit = isInquiry ? 5 : isAuth ? 20 : 60;

    const { allowed, remaining } = checkRateLimit(
      `${ip}:api:${isInquiry ? "inq" : isAuth ? "auth" : "gen"}`,
      limit,
      60_000
    );

    if (!allowed) {
      return new NextResponse(
        JSON.stringify({ error: "Too many requests. Please try again later." }),
        {
          status: 429,
          headers: {
            "Content-Type": "application/json",
            "Retry-After": "60",
            "X-RateLimit-Remaining": "0",
            "Cache-Control": "no-store",
          },
        }
      );
    }

    const requestHeaders = buildSanitizedHeaders(req, path);
    const response = NextResponse.next({
      request: { headers: requestHeaders },
    });
    response.headers.set("X-RateLimit-Remaining", String(remaining));
    response.headers.set("X-Robots-Tag", "noindex, nofollow");
    response.headers.set("X-Content-Type-Options", "nosniff");
    return response;
  }

  // 5. Public pages: forward sanitized headers without altering appearance or caching
  const requestHeaders = buildSanitizedHeaders(req, path);
  return NextResponse.next({
    request: { headers: requestHeaders },
  });
});

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon\\.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico|woff|woff2|css|js|pdf|txt|xml)$).*)",
  ],
};
