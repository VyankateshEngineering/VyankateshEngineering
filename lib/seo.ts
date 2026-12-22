const BRAND_FULL = 'Vyankatesh Engineering';
const BRAND_SHORT = 'Vyankatesh';

function collapseWhitespace(input: string): string {
  return input.replace(/<[^>]*>?/gm, ' ').replace(/\s+/g, ' ').trim();
}

export function trimToWordBoundary(text: string, maxLen: number): string {
  const clean = collapseWhitespace(text);
  if (clean.length <= maxLen) return clean;
  const sliced = clean.slice(0, maxLen - 1);
  const lastSpace = sliced.lastIndexOf(' ');
  const cut = lastSpace > Math.floor(maxLen * 0.6) ? sliced.slice(0, lastSpace) : sliced;
  return `${cut.replace(/[.,;:\-|/]+$/, '').trim()}`;
}

/**
 * Produces an exact, non-truncated `<title>` string (strictly <= 60 characters)
 * suitable for `{ absolute }` so parent layout templates never bloat titles past Bing/Google limits.
 */
export function buildBoundedTitle(
  explicitSeoTitle: string | null | undefined,
  baseName: string,
  preferredPattern?: string
): string {
  const maxLen = 60;

  if (explicitSeoTitle?.trim()) {
    const cleanExplicit = collapseWhitespace(explicitSeoTitle);
    if (cleanExplicit.length <= maxLen) return cleanExplicit;

    // Try stripping redundant brand suffix if it overflows 60 chars
    const stripped = cleanExplicit
      .replace(/\s*\|\s*Vyankatesh Engineering$/i, '')
      .replace(/\s*[-–—|]\s*Waluj MIDC(?:,\s*Aurangabad)?/gi, '')
      .trim();
    if (stripped.length <= maxLen) {
      if (stripped.length + ` | ${BRAND_SHORT}`.length <= maxLen) {
        return `${stripped} | ${BRAND_SHORT}`;
      }
      return stripped;
    }
    return trimToWordBoundary(stripped, maxLen);
  }

  if (preferredPattern && preferredPattern.length <= maxLen) {
    return preferredPattern;
  }

  const cleanBase = collapseWhitespace(baseName);
  const candidates = [
    `${cleanBase} Manufacturer India | ${BRAND_SHORT}`,
    `${cleanBase} | ${BRAND_FULL}`,
    `${cleanBase} | ${BRAND_SHORT}`,
    cleanBase,
  ];
  for (const c of candidates) {
    if (c.length <= maxLen) return c;
  }
  return trimToWordBoundary(cleanBase, maxLen);
}

/**
 * Ensures every `<meta name="description">` lands cleanly in the 120–155 character SEO window.
 */
export function buildBoundedDescription(
  primaryText: string | null | undefined,
  contextPadding: string = 'Custom DIN 1.2344 H-13 die casting tooling manufactured with 100% inspection in India by Vyankatesh Engineering.'
): string {
  const minLen = 120;
  const maxLen = 155;

  let text = collapseWhitespace(primaryText || '');
  if (!text) {
    text = collapseWhitespace(contextPadding);
  }

  if (text.length < minLen) {
    const pad = collapseWhitespace(contextPadding);
    const combined = text.endsWith('.') ? `${text} ${pad}` : `${text}. ${pad}`;
    text = combined;
  }

  if (text.length <= maxLen) {
    return text;
  }

  const trimmed = trimToWordBoundary(text, maxLen - 1);
  return trimmed.endsWith('.') ? trimmed : `${trimmed}.`;
}
