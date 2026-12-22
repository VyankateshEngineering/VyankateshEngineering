import { Metadata } from 'next';
import Link from 'next/link';
import { ChevronRight, Cookie } from 'lucide-react';
import { settings } from '@/data/settings';
import CookiePreferencesButton from '@/components/common/CookiePreferencesButton';
import styles from '../(authority)/authority.module.css';

const rawUrl = process.env.NEXT_PUBLIC_SITE_URL || 'https://www.vyankateshengg.com';
const baseUrl = rawUrl.includes('vyankateshengg.com')
  ? 'https://www.vyankateshengg.com'
  : rawUrl.startsWith('http')
    ? rawUrl
    : `https://${rawUrl}`;

export const metadata: Metadata = {
  title: 'Cookie Policy',
  description:
    'Cookie Policy for Vyankatesh Engineering explaining essential reCAPTCHA security cookies, catalogue access tokens, and optional analytics cookies.',
  alternates: { canonical: `${baseUrl}/cookie-policy` },
};

export default function CookiePolicyPage() {
  return (
    <>
      <nav className={styles.breadcrumb} aria-label="Breadcrumb">
        <div className="container">
          <ol className={styles.breadcrumbList}>
            <li><Link href="/">Home</Link></li>
            <li aria-hidden="true"><ChevronRight size={14} /></li>
            <li className={styles.breadcrumbActive}>Cookie Policy</li>
          </ol>
        </div>
      </nav>

      <section className={styles.hero}>
        <div className="container">
          <span className={styles.heroLabel}>Cookie Transparency</span>
          <h1 className={styles.heroTitle}>Cookie <span>Policy</span></h1>
          <p className={styles.heroSubtitle}>
            Learn which cookies and browser storage entries {settings.companyName} uses and manage your consent preferences at any time.
          </p>
          <div className={styles.heroBadges}>
            <span className={styles.heroBadge}><Cookie size={14} /> Last Updated: December 2026</span>
          </div>
        </div>
      </section>

      <section className="section">
        <div className="container" style={{ maxWidth: '880px' }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '2rem', lineHeight: 1.75, color: 'var(--neutral-700)' }}>
            <div>
              <CookiePreferencesButton />
            </div>

            <div>
              <h2 style={{ fontSize: '1.35rem', color: 'var(--neutral-900)', marginBottom: '0.5rem' }}>1. Strictly Necessary Cookies</h2>
              <p>
                These cookies are essential for security, anti-spam verification, and storing your consent choice:
              </p>
              <ul style={{ paddingLeft: '1.25rem', marginTop: '0.5rem' }}>
                <li><code>ve_cookie_consent</code> — stores your consent preference (180 days).</li>
                <li><code>__Secure-authjs.*</code> / <code>__Host-authjs.csrf-token</code> — HTTP-only security cookies for authorized operator sessions only.</li>
                <li>Google reCAPTCHA v3 security tokens — prevents automated spam submissions on the RFQ form.</li>
              </ul>
            </div>

            <div>
              <h2 style={{ fontSize: '1.35rem', color: 'var(--neutral-900)', marginBottom: '0.5rem' }}>2. Optional Analytics Cookies</h2>
              <p>
                Enabled <strong>only after you accept Analytics cookies</strong>:
              </p>
              <ul style={{ paddingLeft: '1.25rem', marginTop: '0.5rem' }}>
                <li><strong>Google Analytics (<code>_ga</code>, <code>_ga_*</code>):</strong> Measures aggregate page visits and catalog engagement.</li>
                <li><strong>Microsoft Clarity (<code>_clck</code>, <code>_clsk</code>):</strong> Helps us understand page usability and layout issues.</li>
              </ul>
            </div>

            <div>
              <h2 style={{ fontSize: '1.35rem', color: 'var(--neutral-900)', marginBottom: '0.5rem' }}>3. Managing Your Choice</h2>
              <p>
                Click <strong>Manage Cookie Preferences</strong> above (or <strong>Cookie Settings</strong> in the Footer) to withdraw or grant analytics consent at any time, or consult our{' '}
                <Link href="/privacy-policy" style={{ color: 'var(--primary-600)', textDecoration: 'underline' }}>Privacy Policy</Link>.
              </p>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
