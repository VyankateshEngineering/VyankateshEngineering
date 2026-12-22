'use client';

export function loadRecaptchaScript(siteKey?: string): void {
  if (!siteKey || typeof document === 'undefined') return;
  if (document.querySelector('script[src*="recaptcha/api.js"]')) return;
  const script = document.createElement('script');
  script.src = `https://www.google.com/recaptcha/api.js?render=${siteKey}`;
  script.async = true;
  script.defer = true;
  document.body.appendChild(script);
}

/**
 * Resolves a Google reCAPTCHA v3 token for the requested action.
 * Waits up to 4 seconds for `grecaptcha.ready` if the script is still loading.
 */
export function getRecaptchaToken(
  siteKey?: string,
  action: string = 'submit_inquiry'
): Promise<string> {
  return new Promise((resolve) => {
    if (typeof window === 'undefined' || !siteKey) {
      resolve('dev-bypass');
      return;
    }

    loadRecaptchaScript(siteKey);

    const runExecute = () => {
      try {
        (window as any).grecaptcha.ready(() => {
          (window as any).grecaptcha
            .execute(siteKey, { action })
            .then((token: string) => resolve(token))
            .catch(() => resolve(process.env.NODE_ENV !== 'production' ? 'dev-bypass' : ''));
        });
      } catch {
        resolve(process.env.NODE_ENV !== 'production' ? 'dev-bypass' : '');
      }
    };

    if ((window as any).grecaptcha?.ready) {
      runExecute();
      return;
    }

    let waitedMs = 0;
    const interval = window.setInterval(() => {
      waitedMs += 100;
      if ((window as any).grecaptcha?.ready) {
        window.clearInterval(interval);
        runExecute();
      } else if (waitedMs >= 4000) {
        window.clearInterval(interval);
        resolve(process.env.NODE_ENV !== 'production' ? 'dev-bypass' : '');
      }
    }, 100);
  });
}
