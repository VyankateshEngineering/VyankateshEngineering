import { serverEnv } from '@/lib/validations/env';

export async function verifyCaptcha(token: string): Promise<boolean> {
  if (process.env.NODE_ENV !== 'production') {
    return true;
  }

  if (!serverEnv.RECAPTCHA_SECRET_KEY) {
    console.error('[Captcha] RECAPTCHA_SECRET_KEY missing in production — failing closed.');
    return false;
  }

  if (!token || token === 'dev-bypass') {
    return false;
  }

  try {
    const response = await fetch('https://www.google.com/recaptcha/api/siteverify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: `secret=${encodeURIComponent(serverEnv.RECAPTCHA_SECRET_KEY)}&response=${encodeURIComponent(token)}`,
    });

    if (!response.ok) {
      console.error('[Captcha] Google API returned non-OK status:', response.status);
      return false;
    }

    const data = await response.json();

    const actionOk = !data.action || data.action === 'submit_inquiry';
    if (data.success && (data.score ?? 0) >= 0.5 && actionOk) {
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
  }
}
