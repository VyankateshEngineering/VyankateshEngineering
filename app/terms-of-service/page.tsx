import { Metadata } from 'next';
import Link from 'next/link';
import { ChevronRight, FileText } from 'lucide-react';
import { settings } from '@/data/settings';
import styles from '../(authority)/authority.module.css';

const rawUrl = process.env.NEXT_PUBLIC_SITE_URL || 'https://www.vyankateshengg.com';
const baseUrl = rawUrl.includes('vyankateshengg.com')
  ? 'https://www.vyankateshengg.com'
  : rawUrl.startsWith('http')
    ? rawUrl
    : `https://${rawUrl}`;

export const metadata: Metadata = {
  title: 'Terms of Service',
  description:
    'Terms of Service governing website access, B2B tooling specifications, and intellectual property protections for Vyankatesh Engineering.',
  alternates: { canonical: `${baseUrl}/terms-of-service` },
};

export default function TermsOfServicePage() {
  return (
    <>
      <nav className={styles.breadcrumb} aria-label="Breadcrumb">
        <div className="container">
          <ol className={styles.breadcrumbList}>
            <li><Link href="/">Home</Link></li>
            <li aria-hidden="true"><ChevronRight size={14} /></li>
            <li className={styles.breadcrumbActive}>Terms of Service</li>
          </ol>
        </div>
      </nav>

      <section className={styles.hero}>
        <div className="container">
          <span className={styles.heroLabel}>Legal Terms</span>
          <h1 className={styles.heroTitle}>Terms of <span>Service</span></h1>
          <p className={styles.heroSubtitle}>
            Standard terms governing use of the {settings.companyName} website, technical catalog,
            product photography, and B2B engineering inquiry process.
          </p>
          <div className={styles.heroBadges}>
            <span className={styles.heroBadge}><FileText size={14} /> Effective: December 2026</span>
          </div>
        </div>
      </section>

      <section className="section">
        <div className="container" style={{ maxWidth: '880px' }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '2rem', lineHeight: 1.75, color: 'var(--neutral-700)' }}>
            <div>
              <h2 style={{ fontSize: '1.35rem', color: 'var(--neutral-900)', marginBottom: '0.5rem' }}>1. Acceptance of Terms</h2>
              <p>
                By accessing this website, you agree to comply with these Terms of Service and all applicable laws.
                If you do not agree, please discontinue use of the site.
              </p>
            </div>

            <div>
              <h2 style={{ fontSize: '1.35rem', color: 'var(--neutral-900)', marginBottom: '0.5rem' }}>2. Intellectual Property &amp; Image Protection</h2>
              <p>
                All photographs, component images, 3D visuals, technical descriptions, logos, and catalog layouts
                displayed on this site are the exclusive intellectual property of <strong>{settings.companyName}</strong>.
                Unauthorized downloading, copying, scraping, hotlinking, redistribution, or commercial reproduction of
                site imagery is strictly prohibited.
              </p>
            </div>

            <div>
              <h2 style={{ fontSize: '1.35rem', color: 'var(--neutral-900)', marginBottom: '0.5rem' }}>3. Engineering Specifications &amp; Quotations</h2>
              <p>
                Product specifications shown on this website (tolerances, hardness ranges, materials, and cooling
                configurations) are provided for technical reference. Final manufacturing tolerances, lead times,
                pricing, and heat-treatment criteria are confirmed solely via written commercial quotation following
                engineering drawing review.
              </p>
            </div>

            <div>
              <h2 style={{ fontSize: '1.35rem', color: 'var(--neutral-900)', marginBottom: '0.5rem' }}>4. Acceptable Use &amp; Security</h2>
              <p>
                Automated scraping, vulnerability probing, denial-of-service attempts, or submitting malicious files
                through the inquiry form is strictly prohibited and logged.
              </p>
            </div>

            <div>
              <h2 style={{ fontSize: '1.35rem', color: 'var(--neutral-900)', marginBottom: '0.5rem' }}>5. Governing Law &amp; Jurisdiction</h2>
              <p>
                These terms are governed by the laws of India, with exclusive jurisdiction in the courts of
                Chhatrapati Sambhajinagar (Aurangabad), Maharashtra. Contact{' '}
                <a href={`mailto:${settings.contactEmail}`} style={{ color: 'var(--primary-600)', textDecoration: 'underline' }}>
                  {settings.contactEmail}
                </a>{' '}
                for any legal notices.
              </p>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
