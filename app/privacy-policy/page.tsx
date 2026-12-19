import { Metadata } from 'next';
import Link from 'next/link';
import { ChevronRight, ShieldCheck } from 'lucide-react';
import { settings } from '@/data/settings';
import styles from '../(authority)/authority.module.css';

const rawUrl = process.env.NEXT_PUBLIC_SITE_URL || 'https://www.vyankateshengg.com';
const baseUrl = rawUrl.includes('vyankateshengg.com')
  ? 'https://www.vyankateshengg.com'
  : rawUrl.startsWith('http')
    ? rawUrl
    : `https://${rawUrl}`;

export const metadata: Metadata = {
  title: 'Privacy Policy',
  description:
    'Privacy Policy of Vyankatesh Engineering explaining how business inquiry details, technical drawings, and website telemetry are handled.',
  alternates: { canonical: `${baseUrl}/privacy-policy` },
};

export default function PrivacyPolicyPage() {
  return (
    <>
      <nav className={styles.breadcrumb} aria-label="Breadcrumb">
        <div className="container">
          <ol className={styles.breadcrumbList}>
            <li><Link href="/">Home</Link></li>
            <li aria-hidden="true"><ChevronRight size={14} /></li>
            <li className={styles.breadcrumbActive}>Privacy Policy</li>
          </ol>
        </div>
      </nav>

      <section className={styles.hero}>
        <div className="container">
          <span className={styles.heroLabel}>Legal &amp; Data Protection</span>
          <h1 className={styles.heroTitle}>Privacy <span>Policy</span></h1>
          <p className={styles.heroSubtitle}>
            How {settings.companyName} collects, processes, protects, and retains business contact and
            technical inquiry information in line with the Digital Personal Data Protection Act, 2023 (India)
            and applicable privacy standards.
          </p>
          <div className={styles.heroBadges}>
            <span className={styles.heroBadge}><ShieldCheck size={14} /> Effective: December 2026</span>
          </div>
        </div>
      </section>

      <section className="section">
        <div className="container" style={{ maxWidth: '880px' }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '2rem', lineHeight: 1.75, color: 'var(--neutral-700)' }}>
            <div>
              <h2 style={{ fontSize: '1.35rem', color: 'var(--neutral-900)', marginBottom: '0.5rem' }}>1. Data Controller</h2>
              <p>
                This website is operated by <strong>{settings.companyName}</strong>, located at{' '}
                {settings.address.replace(/\n/g, ', ')}. For privacy queries or data requests, email{' '}
                <a href={`mailto:${settings.contactEmail}`} style={{ color: 'var(--primary-600)', textDecoration: 'underline' }}>
                  {settings.contactEmail}
                </a>.
              </p>
            </div>

            <div>
              <h2 style={{ fontSize: '1.35rem', color: 'var(--neutral-900)', marginBottom: '0.5rem' }}>2. Information We Collect</h2>
              <p>
                When you submit a Request for Quote (RFQ) or consultation inquiry, we collect the details you
                provide: your name, company name, business email address, tooling requirement category,
                specification notes, and any engineering drawings or files you voluntarily attach (PDF, JPG, PNG,
                WEBP, or ZIP). Technical security logs (IP rate-limiting and bot verification via Google reCAPTCHA v3)
                are processed to protect our infrastructure from spam and abuse.
              </p>
            </div>

            <div>
              <h2 style={{ fontSize: '1.35rem', color: 'var(--neutral-900)', marginBottom: '0.5rem' }}>3. How We Use &amp; Store Your Data</h2>
              <p>
                Submitted inquiry details and attached engineering drawings are used strictly to prepare quotations,
                review manufacturability, and communicate regarding your tooling requirements. Inquiries are
                delivered via encrypted email transport (Resend) and stored in access-controlled database storage
                (Supabase). We never sell, rent, or trade business contact information or customer drawings to third parties.
              </p>
            </div>

            <div>
              <h2 style={{ fontSize: '1.35rem', color: 'var(--neutral-900)', marginBottom: '0.5rem' }}>4. Analytics &amp; Cookies</h2>
              <p>
                Optional analytics tools (Google Analytics and Microsoft Clarity) are enabled only if you consent
                through our Cookie Preferences banner. You can withdraw or update analytics consent at any time via
                our <Link href="/cookie-policy" style={{ color: 'var(--primary-600)', textDecoration: 'underline' }}>Cookie Policy</Link>.
              </p>
            </div>

            <div>
              <h2 style={{ fontSize: '1.35rem', color: 'var(--neutral-900)', marginBottom: '0.5rem' }}>5. Data Retention &amp; Your Rights</h2>
              <p>
                Commercial inquiry records are retained only as long as necessary to fulfill quotations, ongoing
                manufacturing orders, or statutory accounting obligations. You may request access, correction, or
                deletion of your business contact data by writing to{' '}
                <a href={`mailto:${settings.contactEmail}`} style={{ color: 'var(--primary-600)', textDecoration: 'underline' }}>
                  {settings.contactEmail}
                </a>.
              </p>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
