import sanitizeHtml from 'sanitize-html';

export function sanitizeInput(input: string): string {
  if (!input) return input;
  return sanitizeHtml(input, {
    allowedTags: [],
    allowedAttributes: {},
  });
}

export function sanitizeHtmlContent(html: string): string {
  if (!html) return html;
  return sanitizeHtml(html, {
    allowedTags: sanitizeHtml.defaults.allowedTags.concat(['img']),
    allowedAttributes: {
      ...sanitizeHtml.defaults.allowedAttributes,
      img: ['src', 'alt', 'width', 'height'],
      a: ['href', 'name', 'target', 'rel'],
    },
    allowedSchemes: ['http', 'https', 'mailto'],
    allowedIframeHostnames: ['www.youtube.com'],
  });
}

/**
 * Strips CR, LF, and NUL characters to prevent SMTP / HTTP header injection.
 */
export function stripHeaderInjection(input: string): string {
  return (input || '').replace(/[\r\n\0]+/g, ' ').trim();
}

/**
 * Validates that a URL is safe for external links or image sources
 * (prevents javascript:, data:, vbscript:, file:, and SSRF to private IPs).
 */
export function isSafeHttpUrl(rawUrl: string): boolean {
  if (!rawUrl || typeof rawUrl !== 'string') return false;
  const trimmed = rawUrl.trim();
  if (trimmed.startsWith('/') && !trimmed.startsWith('//')) {
    return true; // Safe site-relative path
  }
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
      return false;
    }
    if (parsed.username || parsed.password) {
      return false;
    }
    const host = parsed.hostname.toLowerCase().replace(/^\[|\]$/g, '');
    // Block localhost, IPv6 private/link-local, internal TLDs, numeric IP tricks, and RFC1918/link-local (SSRF guard)
    if (
      !host ||
      host === 'localhost' ||
      host === '127.0.0.1' ||
      host === '0.0.0.0' ||
      host === '::1' ||
      host === '::' ||
      host.includes(':') ||
      host.endsWith('.local') ||
      host.endsWith('.internal') ||
      host.endsWith('.localhost') ||
      /^\d+$/.test(host) ||
      /^0x[0-9a-f]+$/i.test(host) ||
      host.startsWith('127.') ||
      host.startsWith('169.254.') ||
      host.startsWith('10.') ||
      host.startsWith('192.168.') ||
      /^172\.(1[6-9]|2\d|3[0-1])\./.test(host)
    ) {
      return false;
    }
    return true;
  } catch {
    return false;
  }
}

/**
 * Restricts Google Map embed URLs strictly to HTTPS Google Maps domains.
 */
export function isSafeMapEmbedUrl(rawUrl: string): boolean {
  if (!rawUrl || typeof rawUrl !== 'string') return false;
  try {
    const parsed = new URL(rawUrl.trim());
    if (parsed.protocol !== 'https:') return false;
    const host = parsed.hostname.toLowerCase();
    return host === 'www.google.com' || host === 'maps.google.com';
  } catch {
    return false;
  }
}

/**
 * Safely serializes JSON-LD for <script type="application/ld+json">
 * by escaping HTML-breaking characters so </script> injection is impossible.
 */
export function escapeJsonLd(data: unknown): string {
  return JSON.stringify(data)
    .replace(/</g, '\\u003c')
    .replace(/>/g, '\\u003e')
    .replace(/&/g, '\\u0026');
}

/**
 * Neutralizes CSV formula injection (=, +, -, @, tab, CR) and quotes cell.
 */
export function escapeCsvCell(value: unknown): string {
  const str = String(value ?? '');
  const neutralized = /^[=+\-@\t\r]/.test(str) ? `'${str}` : str;
  return `"${neutralized.replace(/"/g, '""')}"`;
}

/**
 * Verifies same-origin browser requests using Fetch Metadata and Origin/Host headers
 * to block Cross-Site Request Forgery (CSRF) on state-changing endpoints.
 */
export function verifySameOriginRequest(req: Request): boolean {
  const fetchSite = req.headers.get('sec-fetch-site')?.toLowerCase().trim();
  if (fetchSite && fetchSite !== 'same-origin' && fetchSite !== 'same-site' && fetchSite !== 'none') {
    return false;
  }

  const expectedHost = (req.headers.get('host') || '').split(':')[0].toLowerCase().trim();
  const origin = req.headers.get('origin')?.trim();
  if (origin) {
    try {
      const originHost = new URL(origin).hostname.toLowerCase();
      if (
        expectedHost &&
        originHost !== expectedHost &&
        originHost !== 'www.vyankateshengg.com' &&
        originHost !== 'vyankateshengg.com'
      ) {
        return false;
      }
    } catch {
      return false;
    }
  }

  return true;
}
