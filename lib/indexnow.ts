export const INDEXNOW_KEY = '82ac6226da64485cb80aea18ec778966';
export const INDEXNOW_HOST = 'www.vyankateshengg.com';
export const INDEXNOW_KEY_LOCATION = `https://${INDEXNOW_HOST}/${INDEXNOW_KEY}.txt`;
const INDEXNOW_ENDPOINT = 'https://api.indexnow.org/IndexNow';

export function normalizeIndexNowUrls(pathsOrUrls: string[]): string[] {
  const out = new Set<string>();
  for (const raw of pathsOrUrls) {
    if (!raw) continue;
    const trimmed = raw.trim();
    if (!trimmed) continue;
    if (/^https?:\/\//i.test(trimmed)) {
      if (trimmed.startsWith(`https://${INDEXNOW_HOST}`)) {
        out.add(trimmed);
      }
      continue;
    }
    const path = trimmed.startsWith('/') ? trimmed : `/${trimmed}`;
    out.add(path === '/' ? `https://${INDEXNOW_HOST}` : `https://${INDEXNOW_HOST}${path}`);
  }
  return Array.from(out).slice(0, 10_000);
}

export interface IndexNowResult {
  submitted: boolean;
  status?: number;
  urlCount: number;
  reason?: string;
}

/**
 * Submits changed or canonical URLs to IndexNow (Bing, Yandex, Seznam, Naver).
 * Non-blocking and safe during builds or local development.
 */
export async function notifyIndexNow(
  pathsOrUrls: string[],
  options?: { force?: boolean }
): Promise<IndexNowResult> {
  const urlList = normalizeIndexNowUrls(pathsOrUrls);
  if (urlList.length === 0) {
    return { submitted: false, urlCount: 0, reason: 'No valid URLs' };
  }

  const isBuild = Boolean(process.env.NEXT_PHASE && process.env.NEXT_PHASE.includes('build'));
  if (!options?.force && (process.env.NODE_ENV !== 'production' || isBuild)) {
    return { submitted: false, urlCount: urlList.length, reason: 'Skipped outside production runtime' };
  }

  try {
    const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
    const timer = controller ? setTimeout(() => controller.abort(), 4500) : null;

    const res = await fetch(INDEXNOW_ENDPOINT, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json; charset=utf-8' },
      body: JSON.stringify({
        host: INDEXNOW_HOST,
        key: INDEXNOW_KEY,
        keyLocation: INDEXNOW_KEY_LOCATION,
        urlList,
      }),
      signal: controller?.signal,
    });

    if (timer) clearTimeout(timer);

    return {
      submitted: res.ok,
      status: res.status,
      urlCount: urlList.length,
    };
  } catch (err: unknown) {
    return {
      submitted: false,
      urlCount: urlList.length,
      reason: err instanceof Error ? err.message : 'IndexNow request failed',
    };
  }
}
