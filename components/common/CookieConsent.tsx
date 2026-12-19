'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Cookie, ShieldCheck, X } from 'lucide-react';
import styles from './CookieConsent.module.css';

export const COOKIE_CONSENT_KEY = 've_cookie_consent_v1';
export const COOKIE_CONSENT_COOKIE = 've_cookie_consent';
export const OPEN_COOKIE_SETTINGS_EVENT = 've:open-cookie-settings';
export const CONSENT_UPDATED_EVENT = 've:cookie-consent-updated';

export interface CookiePreferences {
  essential: true;
  analytics: boolean;
  updatedAt: string;
  version: 1;
}

export function readStoredConsent(): CookiePreferences | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(COOKIE_CONSENT_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<CookiePreferences>;
    if (typeof parsed.analytics === 'boolean') {
      return {
        essential: true,
        analytics: parsed.analytics,
        updatedAt: parsed.updatedAt || new Date().toISOString(),
        version: 1,
      };
    }
  } catch {
    // ignore storage errors
  }
  return null;
}

function clearAnalyticsCookies(): void {
  if (typeof document === 'undefined') return;
  const host = window.location.hostname;
  const domains = [host, `.${host}`, `.${host.replace(/^www\./, '')}`];
  const names = document.cookie
    .split(';')
    .map((c) => c.trim().split('=')[0])
    .filter((name) => /^(_ga|_gid|_gat|_clck|_clsk)/.test(name));

  for (const name of names) {
    document.cookie = `${name}=; Max-Age=0; Path=/`;
    for (const d of domains) {
      document.cookie = `${name}=; Max-Age=0; Path=/; Domain=${d}`;
    }
  }
}

function persistConsent(analytics: boolean): CookiePreferences {
  const prefs: CookiePreferences = {
    essential: true,
    analytics,
    updatedAt: new Date().toISOString(),
    version: 1,
  };

  try {
    window.localStorage.setItem(COOKIE_CONSENT_KEY, JSON.stringify(prefs));
  } catch {
    // ignore storage errors
  }

  const secureFlag = window.location.protocol === 'https:' ? '; Secure' : '';
  const cookieVal = encodeURIComponent(analytics ? 'essential:1,analytics:1' : 'essential:1,analytics:0');
  document.cookie = `${COOKIE_CONSENT_COOKIE}=${cookieVal}; Max-Age=15552000; Path=/; SameSite=Lax${secureFlag}`;

  if (!analytics) {
    clearAnalyticsCookies();
  }

  window.dispatchEvent(new CustomEvent(CONSENT_UPDATED_EVENT, { detail: prefs }));
  return prefs;
}

export function openCookiePreferences(): void {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(OPEN_COOKIE_SETTINGS_EVENT));
  }
}

export default function CookieConsent() {
  const [hydrated, setHydrated] = useState(false);
  const [showBanner, setShowBanner] = useState(false);
  const [showModal, setShowModal] = useState(false);
  const [analyticsEnabled, setAnalyticsEnabled] = useState(false);

  useEffect(() => {
    setHydrated(true);
    const existing = readStoredConsent();
    if (!existing) {
      setShowBanner(true);
      setAnalyticsEnabled(true);
    } else {
      setAnalyticsEnabled(existing.analytics);
    }

    const onOpen = () => {
      const latest = readStoredConsent();
      setAnalyticsEnabled(latest ? latest.analytics : true);
      setShowModal(true);
      setShowBanner(false);
    };

    window.addEventListener(OPEN_COOKIE_SETTINGS_EVENT, onOpen);
    return () => window.removeEventListener(OPEN_COOKIE_SETTINGS_EVENT, onOpen);
  }, []);

  if (!hydrated) return null;

  const acceptAll = () => {
    persistConsent(true);
    setAnalyticsEnabled(true);
    setShowBanner(false);
    setShowModal(false);
  };

  const rejectNonEssential = () => {
    persistConsent(false);
    setAnalyticsEnabled(false);
    setShowBanner(false);
    setShowModal(false);
  };

  const savePreferences = () => {
    persistConsent(analyticsEnabled);
    setShowBanner(false);
    setShowModal(false);
  };

  return (
    <>
      {showBanner && !showModal && (
        <div
          className={styles.banner}
          role="dialog"
          aria-live="polite"
          aria-label="Cookie consent notice"
        >
          <div className={styles.bannerInner}>
            <div className={styles.bannerCopy}>
              <h2 className={styles.bannerTitle}>
                <Cookie size={17} style={{ color: 'var(--primary-400)' }} aria-hidden="true" />
                Privacy &amp; Cookie Notice
              </h2>
              <p className={styles.bannerText}>
                We use strictly necessary cookies for site security and anti-spam protection (reCAPTCHA),
                plus optional analytics cookies (Google Analytics &amp; Microsoft Clarity) to improve our
                engineering catalog experience. Read our{' '}
                <Link href="/cookie-policy">Cookie Policy</Link> and{' '}
                <Link href="/privacy-policy">Privacy Policy</Link>.
              </p>
            </div>
            <div className={styles.bannerActions}>
              <button type="button" className={styles.btnLink} onClick={() => setShowModal(true)}>
                Manage Preferences
              </button>
              <button type="button" className={styles.btnSecondary} onClick={rejectNonEssential}>
                Essential Only
              </button>
              <button type="button" className={styles.btnPrimary} onClick={acceptAll}>
                Accept All
              </button>
            </div>
          </div>
        </div>
      )}

      {showModal && (
        <div
          className={styles.modalBackdrop}
          role="dialog"
          aria-modal="true"
          aria-label="Cookie Preferences"
          onClick={() => setShowModal(false)}
        >
          <div className={styles.modal} onClick={(e) => e.stopPropagation()}>
            <div className={styles.modalHead}>
              <h2 className={styles.modalTitle}>
                <ShieldCheck size={18} style={{ color: 'var(--primary-500)' }} aria-hidden="true" />
                Cookie Preferences
              </h2>
              <button
                type="button"
                className={styles.closeBtn}
                onClick={() => setShowModal(false)}
                aria-label="Close cookie preferences"
              >
                <X size={16} />
              </button>
            </div>

            <div className={styles.modalBody}>
              <p className={styles.modalIntro}>
                Control how Vyankatesh Engineering uses cookies on your browser. You can revisit these
                settings anytime via the Footer.
              </p>

              <div className={styles.prefCard}>
                <div className={styles.prefRow}>
                  <span className={styles.prefName}>Strictly Necessary &amp; Security</span>
                  <span className={styles.alwaysOn}>Always Active</span>
                </div>
                <p className={styles.prefDesc}>
                  Required for core navigation, CSRF protection, your saved cookie preference, and
                  Google reCAPTCHA v3 bot prevention on the quote request form.
                </p>
              </div>

              <div className={styles.prefCard}>
                <div className={styles.prefRow}>
                  <label htmlFor="ve-analytics-toggle" className={styles.prefName} style={{ cursor: 'pointer' }}>
                    Analytics &amp; Performance Telemetry
                  </label>
                  <label className={styles.toggle}>
                    <input
                      id="ve-analytics-toggle"
                      type="checkbox"
                      checked={analyticsEnabled}
                      onChange={(e) => setAnalyticsEnabled(e.target.checked)}
                    />
                    <span className={styles.toggleSlider} />
                  </label>
                </div>
                <p className={styles.prefDesc}>
                  Helps us measure product page traffic and usability via Google Analytics and Microsoft Clarity.
                </p>
              </div>
            </div>

            <div className={styles.modalFoot}>
              <button
                type="button"
                className={`${styles.modalFootBtn} ${styles.modalFootGhost}`}
                onClick={rejectNonEssential}
              >
                Essential Only
              </button>
              <button
                type="button"
                className={`${styles.modalFootBtn} ${styles.modalFootGhost}`}
                onClick={savePreferences}
              >
                Save Preferences
              </button>
              <button type="button" className={styles.btnPrimary} onClick={acceptAll}>
                Accept All
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
