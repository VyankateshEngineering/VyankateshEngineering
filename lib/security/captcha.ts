import { serverEnv } from '@/lib/validations/env';

const ALLOWED_RECAPTCHA_HOSTS = new Set([
  'www.vyankateshengg.com',
  'vyankateshengg.com',
  'localhost',
  '127.0.0.1',
]);

function isAllowedRecaptchaHost(hostname: unknown): boolean {
  if (typeof hostname !== 'string' || !hostname.trim()) return true;
  const h = hostname.trim().toLowerCase();
  return ALLOWED_RECAPTCHA_HOSTS.has(h) || h.endsWith('.workers.dev');
}

export async function verifyCaptcha(token: string): Promise<boolean> {
  if (process.env.NODE_ENV !== 'production') {
    return true;
  }

  if (!serverEnv.RECAPTCHA_SECRET_KEY) {
    console.error('[Captcha] RECAPTCHA_SECRET_KEY missing in production — failing closed.');
    return false;
  }

  if (!token || token === 'dev-bypass' || token.length > 4096) {
    return false;
  }

  const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
  const timer = controller ? setTimeout(() => controller.abort(), 5000) : null;

  try {
    const response = await fetch('https://www.google.com/recaptcha/api/siteverify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: `secret=${encodeURIComponent(serverEnv.RECAPTCHA_SECRET_KEY)}&response=${encodeURIComponent(token)}`,
      signal: controller?.signal,
    });

    if (!response.ok) {
      console.error('[Captcha] Google API returned non-OK status:', response.status);
      return false;
    }

    const data = await response.json();

    const actionOk = data.action === 'submit_inquiry';
    const hostOk = isAllowedRecaptchaHost(data.hostname);
    if (data.success === true && typeof data.score === 'number' && data.score >= 0.5 && actionOk && hostOk) {
      return true;
    }

    console.warn('[Captcha] Verification failed:', {
      success: data.success,
      score: data.score,
      action: data.action,
      errorCodes: data['error-codes'],
    });
    return false;
  } catch (error) {
    console.error('[Captcha] Verification error:', error);
    return false;
  } finally {
    if (timer) clearTimeout(timer);
  }
}
