import { NextResponse } from "next/server";
import type { NextFetchEvent, NextRequest } from "next/server";
import NextAuth from "next-auth";
import { authConfig } from "@/lib/auth.config";
import { getClientIp } from "@/lib/security/rateLimiter";
import {
  getPublicPortalPrefix,
  INTERNAL_PORTAL_PREFIX,
  isDecoyProbePath,
} from "@/lib/admin-config";
import {
  CATALOGUE_COOKIE_NAME,
  CATALOGUE_DOWNLOAD_API,
  CATALOGUE_PDF_PATH,
  verifyCatalogueUnlockToken,
} from "@/lib/security/catalogueGate";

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
  // Strip any client-supplied internal routing, host-override, or Next.js subrequest spoof headers
  h.delete("x-middleware-subrequest");
  h.delete("x-middleware-rewrite");
  h.delete("x-middleware-invoke");
  h.delete("x-middleware-next");
  h.delete("x-middleware-override-headers");
  h.delete("x-portal-request");
  h.delete("x-portal-base");
  h.delete("x-invoke-path");
  h.delete("x-invoke-query");
  h.delete("x-action-redirect");
  h.delete("x-forwarded-host");
  h.set("x-pathname", pathname);
  h.set("x-url", req.nextUrl.href);
  return h;
}

function applySecurityHeaders(req: NextRequest, res: NextResponse): NextResponse {
  const forwardedProto = req.headers.get("x-forwarded-proto")?.split(",")[0]?.trim();
  const isHttps = req.nextUrl.protocol === "https:" || forwardedProto === "https";
  const isProd = process.env.NODE_ENV === "production";

  const csp = [
    "default-src 'self'",
    `script-src 'self' ${isProd ? "" : "'unsafe-eval' "}'unsafe-inline' https://www.google.com https://www.gstatic.com https://www.googletagmanager.com https://www.google-analytics.com https://www.clarity.ms https://*.clarity.ms https://www.bing.com`,
    "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
    "font-src 'self' https://fonts.gstatic.com",
    "img-src 'self' data: blob: https://res.cloudinary.com https://*.supabase.co https://maps.googleapis.com https://maps.gstatic.com https://streetviewpixels-pa.googleapis.com https://www.google-analytics.com https://www.googletagmanager.com https://*.clarity.ms https://www.bing.com https://c.bing.com",
    "connect-src 'self' https://www.google.com https://www.gstatic.com https://maps.googleapis.com https://maps.gstatic.com https://www.googletagmanager.com https://www.google-analytics.com https://*.google-analytics.com https://region1.google-analytics.com https://*.clarity.ms https://www.clarity.ms https://www.bing.com https://c.bing.com https://api.indexnow.org",
    "frame-src https://www.google.com https://maps.google.com https://www.bing.com",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'none'",
    "object-src 'none'",
    ...(isHttps ? ["upgrade-insecure-requests"] : []),
  ].join("; ");

  res.headers.set("Content-Security-Policy", csp);
  res.headers.set("X-Frame-Options", "DENY");
  res.headers.set("X-Content-Type-Options", "nosniff");
  res.headers.set("Referrer-Policy", "strict-origin-when-cross-origin");
  res.headers.set(
    "Permissions-Policy",
    "camera=(), microphone=(), geolocation=(), payment=(), usb=(), interest-cohort=()"
  );
  res.headers.set("Cross-Origin-Opener-Policy", "same-origin");
  res.headers.set("Cross-Origin-Resource-Policy", "same-origin");
  res.headers.set("X-Permitted-Cross-Domain-Policies", "none");
  if (isHttps) {
    res.headers.set(
      "Strict-Transport-Security",
      "max-age=63072000; includeSubDomains; preload"
    );
  }
  const reqHost = (req.headers.get("host") || req.nextUrl.hostname || "").split(":")[0].toLowerCase();
  if (reqHost.endsWith(".workers.dev") && !res.headers.has("X-Robots-Tag")) {
    res.headers.set("X-Robots-Tag", "noindex, nofollow, noarchive");
  }
  return res;
}

function stealthNotFound(req: NextRequest): NextResponse {
  const notFoundUrl = req.nextUrl.clone();
  notFoundUrl.pathname = "/__stealth_404__";
  notFoundUrl.search = "";
  const res = NextResponse.rewrite(notFoundUrl, { status: 404 });
  res.headers.set("X-Robots-Tag", "noindex, nofollow, noarchive");
  res.headers.set("Cache-Control", "no-store, no-cache, must-revalidate, private");
  return applySecurityHeaders(req, res);
}

const portalAuthMiddleware = auth(async (req) => {
  const path = req.nextUrl.pathname;
  const ip = getClientIp(req.headers);
  const publicPrefix = getPublicPortalPrefix();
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
    const res429 = new NextResponse("Too many requests.", {
      status: 429,
      headers: {
        "Retry-After": "60",
        "Cache-Control": "no-store",
        "X-Robots-Tag": "noindex, nofollow",
      },
    });
    return applySecurityHeaders(req, res429);
  }

  const session = (req as unknown as {
    auth?: { user?: { role?: string } } | null;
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
    return applySecurityHeaders(req, redir);
  }

  if (isLogin && isAdminAuthenticated) {
    const dashUrl = req.nextUrl.clone();
    dashUrl.pathname = publicPrefix;
    dashUrl.search = "";
    const redir = NextResponse.redirect(dashUrl);
    redir.headers.set("X-Robots-Tag", "noindex, nofollow, noarchive");
    redir.headers.set("Cache-Control", "no-store");
    return applySecurityHeaders(req, redir);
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
  return applySecurityHeaders(req, response);
});

export default async function middleware(req: NextRequest, event: NextFetchEvent) {
  // Reject unsafe trace/debug HTTP methods and malformed oversized URLs
  const method = req.method.toUpperCase();
  if (method === "TRACE" || method === "TRACK" || method === "CONNECT" || method === "DEBUG") {
    return applySecurityHeaders(
      req,
      new NextResponse("Method Not Allowed", {
        status: 405,
        headers: { Allow: "GET, HEAD, POST, OPTIONS", "Cache-Control": "no-store" },
      })
    );
  }

  if (req.url.length > 4096) {
    return applySecurityHeaders(
      req,
      new NextResponse("URI Too Long", { status: 414, headers: { "Cache-Control": "no-store" } })
    );
  }

  // Enforce canonical www host (301 permanent redirect apex -> https://www.vyankateshengg.com)
  // so Google/Bing do not split indexing authority across apex and www.
  const rawHost = (req.headers.get("host") || req.nextUrl.hostname || "").split(":")[0].toLowerCase();
  if (rawHost === "vyankateshengg.com") {
    const canonicalUrl = req.nextUrl.clone();
    canonicalUrl.protocol = "https:";
    canonicalUrl.hostname = "www.vyankateshengg.com";
    canonicalUrl.port = "";
    return applySecurityHeaders(req, NextResponse.redirect(canonicalUrl, 301));
  }

  const path = req.nextUrl.pathname;
  const normalizedLower = path.toLowerCase().replace(/\/+$/, "") || "/";
  const ip = getClientIp(req.headers);

  // Enforce gated catalogue PDF downloads case-insensitively and across trailing-slash variants
  if (normalizedLower === CATALOGUE_PDF_PATH.toLowerCase() || normalizedLower.endsWith(".pdf")) {
    const unlockCookie = req.cookies.get(CATALOGUE_COOKIE_NAME)?.value;
    const unlocked = await verifyCatalogueUnlockToken(unlockCookie);
    if (!unlocked) {
      const gateUrl = req.nextUrl.clone();
      gateUrl.pathname = "/catalogue";
      gateUrl.search = "?unlock=1";
      gateUrl.hash = "#unlock-catalogue";
      const redir = NextResponse.redirect(gateUrl, 302);
      redir.headers.set("Cache-Control", "no-store, no-cache, must-revalidate, private");
      redir.headers.set("X-Robots-Tag", "noindex, nofollow, noarchive");
      return applySecurityHeaders(req, redir);
    }
    const downloadUrl = req.nextUrl.clone();
    downloadUrl.pathname = CATALOGUE_DOWNLOAD_API;
    downloadUrl.search = "";
    const res = NextResponse.rewrite(downloadUrl);
    res.headers.set("Cache-Control", "no-store, no-cache, must-revalidate, private");
    res.headers.set("X-Robots-Tag", "noindex, nofollow, noarchive");
    return applySecurityHeaders(req, res);
  }

  const publicPrefix = getPublicPortalPrefix();

  // 1. Stealth-block common scanner/admin probe paths & public /api/auth/* discovery endpoints
  if (isDecoyProbePath(path) || normalizedLower === "/api/auth" || normalizedLower.startsWith("/api/auth/")) {
    return stealthNotFound(req);
  }

  // 2. If ADMIN_PORTAL_PATH is customized, hide the underlying internal folder from direct access
  if (
    publicPrefix !== INTERNAL_PORTAL_PREFIX &&
    (normalizedLower === INTERNAL_PORTAL_PREFIX || normalizedLower.startsWith(`${INTERNAL_PORTAL_PREFIX}/`))
  ) {
    return stealthNotFound(req);
  }

  // 3. Disguised Operations Portal routing & protection (Auth.js runs strictly here)
  const isPortalRequest =
    path === publicPrefix || path.startsWith(`${publicPrefix}/`);

  if (isPortalRequest) {
    return (
      portalAuthMiddleware as unknown as (
        request: NextRequest,
        context: NextFetchEvent
      ) => Promise<Response | undefined>
    )(req, event);
  }

  // 4. Rate limit & harden API routes
  if (path.startsWith("/api/")) {
    const isInquiry = path === "/api/inquiries";
    const limit = isInquiry ? 5 : 60;

    const { allowed, remaining } = checkRateLimit(
      `${ip}:api:${isInquiry ? "inq" : "gen"}`,
      limit,
      60_000
    );

    if (!allowed) {
      const res429 = new NextResponse(
        JSON.stringify({ error: "Too many requests. Please try again later." }),
        {
          status: 429,
          headers: {
            "Content-Type": "application/json",
            "Retry-After": "60",
            "X-RateLimit-Remaining": "0",
            "Cache-Control": "no-store",
            "X-Robots-Tag": "noindex, nofollow",
          },
        }
      );
      return applySecurityHeaders(req, res429);
    }

    const requestHeaders = buildSanitizedHeaders(req, path);
    const response = NextResponse.next({
      request: { headers: requestHeaders },
    });
    response.headers.set("X-RateLimit-Remaining", String(remaining));
    response.headers.set("X-Robots-Tag", "noindex, nofollow");
    return applySecurityHeaders(req, response);
  }

  // 5. Public pages: forward sanitized headers without running Auth.js cookies
  const requestHeaders = buildSanitizedHeaders(req, path);
  const res = NextResponse.next({
    request: { headers: requestHeaders },
  });
  if (normalizedLower === "/catalogue-print") {
    res.headers.set("X-Robots-Tag", "noindex, nofollow, noarchive");
    res.headers.set("Cache-Control", "no-store, no-cache, must-revalidate, private");
  }
  return applySecurityHeaders(req, res);
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon\\.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico|woff|woff2|txt|xml)$).*)",
  ],
};
