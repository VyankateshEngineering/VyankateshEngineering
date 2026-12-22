export const CATALOGUE_COOKIE_NAME = 've_cat_unlock';
export const CATALOGUE_PDF_PATH = '/Vyankatesh-Engineering-Catalogue-v1.0.pdf';
export const CATALOGUE_DOWNLOAD_API = '/api/catalogue/download';
export const CATALOGUE_UNLOCK_TTL_SECONDS = 120; // 2 minutes (short-lived PDF open/view handover)

function getSigningSecret(): string {
  const secret = process.env.AUTH_SECRET?.trim();
  if (secret) return secret;
  if (process.env.NODE_ENV !== 'production') {
    return 'dev-catalogue-gate-fallback-secret';
  }
  throw new Error('AUTH_SECRET is required to sign catalogue access tokens.');
}

function toBase64Url(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

function fromBase64Url(str: string): Uint8Array | null {
  try {
    const padded = str.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((str.length + 3) % 4);
    const binary = atob(padded);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
    return bytes;
  } catch {
    return null;
  }
}

async function importHmacKey(secret: string): Promise<CryptoKey> {
  const enc = new TextEncoder();
  return crypto.subtle.importKey(
    'raw',
    enc.encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign', 'verify']
  );
}

/**
 * Generates an HMAC-SHA256 signed token granting 24h catalogue PDF download access
 * after submitting a valid customer inquiry.
 */
export async function createCatalogueUnlockToken(): Promise<string> {
  const exp = Math.floor(Date.now() / 1000) + CATALOGUE_UNLOCK_TTL_SECONDS;
  const payload = `ve_cat_v1.${exp}`;
  const key = await importHmacKey(getSigningSecret());
  const sig = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(payload));
  return `${payload}.${toBase64Url(new Uint8Array(sig))}`;
}

/**
 * Verifies signature and expiration of a `ve_cat_unlock` token in Edge/Worker/Node runtimes.
 */
export async function verifyCatalogueUnlockToken(token: string | undefined | null): Promise<boolean> {
  if (!token || typeof token !== 'string') return false;
  const parts = token.split('.');
  if (parts.length !== 3 || parts[0] !== 've_cat_v1') return false;

  const exp = Number(parts[1]);
  if (!Number.isFinite(exp) || exp <= Math.floor(Date.now() / 1000)) {
    return false;
  }

  const sigBytes = fromBase64Url(parts[2]);
  if (!sigBytes || sigBytes.length === 0) return false;

  try {
    const payload = `${parts[0]}.${parts[1]}`;
    const key = await importHmacKey(getSigningSecret());
    return await crypto.subtle.verify(
      'HMAC',
      key,
      sigBytes.buffer.slice(sigBytes.byteOffset, sigBytes.byteOffset + sigBytes.byteLength) as ArrayBuffer,
      new TextEncoder().encode(payload)
    );
  } catch {
    return false;
  }
}
