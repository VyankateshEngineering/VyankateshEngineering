/**
 * Server-only configuration for the disguised operations portal.
 * Never import this module from client components or expose the portal path
 * via NEXT_PUBLIC_* environment variables.
 */

if (typeof window !== "undefined") {
  throw new Error("lib/admin-config must only be used on the server.");
}

/** Internal App Router folder name for the disguised portal */
export const INTERNAL_PORTAL_SEGMENT = "ve-ops-9x4k2m";
export const INTERNAL_PORTAL_PREFIX = `/${INTERNAL_PORTAL_SEGMENT}`;

const PORTAL_PATH_REGEX = /^\/[a-z0-9][a-z0-9-_]{3,63}$/i;

const RESERVED_PUBLIC_PREFIXES = new Set([
  "/admin",
  "/api",
  "/about",
  "/quality",
  "/manufacturing-process",
  "/industries",
  "/why-choose-us",
  "/gallery",
  "/catalogue",
  "/catalogue-print",
  "/products",
  "/categories",
  "/login",
  "/dashboard",
]);

/**
 * Returns the public URL prefix for the disguised operations portal.
 * Can be customized via the server-only `ADMIN_PORTAL_PATH` env var
 * (e.g. `/my-secret-ops-portal`), otherwise defaults to `/ve-ops-9x4k2m`.
 */
export function getPublicPortalPrefix(): string {
  const raw = process.env.ADMIN_PORTAL_PATH?.trim();
  if (!raw) return INTERNAL_PORTAL_PREFIX;

  const normalized = raw.startsWith("/") ? raw.replace(/\/+$/, "") : `/${raw.replace(/\/+$/, "")}`;
  if (!PORTAL_PATH_REGEX.test(normalized)) {
    return INTERNAL_PORTAL_PREFIX;
  }
  if (RESERVED_PUBLIC_PREFIXES.has(normalized.toLowerCase())) {
    return INTERNAL_PORTAL_PREFIX;
  }
  return normalized;
}

/**
 * Checks whether a pathname targets a known decoy/scanner path that must
 * return a clean 404 without revealing anything.
 */
const DECOY_PATHS = [
  "/admin",
  "/wp-admin",
  "/wp-login.php",
  "/wp-content",
  "/wp-includes",
  "/administrator",
  "/phpmyadmin",
  "/pma",
  "/cpanel",
  "/panel",
  "/cms",
  "/dashboard",
  "/backend",
  "/portal",
  "/login",
  "/signin",
  "/auth",
  "/xmlrpc.php",
  "/config.php",
  "/.env",
  "/.git",
  "/server-status",
  "/actuator",
  "/console",
];

export function isDecoyProbePath(pathname: string): boolean {
  const lower = pathname.toLowerCase();
  for (const prefix of DECOY_PATHS) {
    if (lower === prefix || lower.startsWith(`${prefix}/`)) {
      return true;
    }
  }
  return false;
}

/**
 * Prevents Open Redirect vulnerabilities on login callbackUrl.
 * Only permits relative paths inside the portal prefix.
 */
export function getSafePortalCallbackUrl(
  rawUrl: string | null | undefined,
  basePath: string
): string {
  if (!rawUrl || typeof rawUrl !== "string") return basePath;
  const trimmed = rawUrl.trim();
  // Reject protocol-relative URLs, absolute URLs, backslashes, or control chars
  if (
    !trimmed.startsWith("/") ||
    trimmed.startsWith("//") ||
    trimmed.includes("\\") ||
    trimmed.includes("@") ||
    /[\r\n\0]/.test(trimmed)
  ) {
    return basePath;
  }

  // Must remain strictly within the portal prefix
  if (trimmed === basePath || trimmed.startsWith(`${basePath}/`) || trimmed.startsWith(`${basePath}?`)) {
    return trimmed;
  }

  return basePath;
}
