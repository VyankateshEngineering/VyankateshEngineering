'use client';

import Image from 'next/image';
import Link from 'next/link';
import { CheckCircle2 } from 'lucide-react';
import SectionTitle from '@/components/ui/SectionTitle';
import ScrollReveal from '@/components/common/ScrollReveal';
import ImageWatermark from '@/components/common/ImageWatermark';
import styles from './CapabilitiesSection.module.css';

export default function CapabilitiesSection() {
  return (
    <section className="section" id="capabilities" style={{ backgroundColor: 'var(--neutral-50)' }}>
      <div className="container">
        <div className={styles.header}>
          <ScrollReveal>
            <SectionTitle
              label="Our Capabilities"
              title="Manufacturing Capabilities"
              subtitle="Specialized precision engineering services for complex industrial requirements."
              align="center"
            />
          </ScrollReveal>
        </div>

        <div className={styles.grid}>
          {/* Card 1: VMC Manufacturing */}
          <ScrollReveal delay={0.2} direction="up">
            <div className={styles.card}>
              <h3 className={styles.cardTitle}>VMC Manufacturing</h3>
              
              <ul className={styles.list}>
                <li className={styles.listItem}>
                  <CheckCircle2 size={18} className={styles.icon} />
                  <span>All types aluminium proto.</span>
                </li>
                <li className={styles.listItem}>
                  <CheckCircle2 size={18} className={styles.icon} />
                  <span>All type aluminium die casting insert.</span>
                </li>
                <li className={styles.listItem}>
                  <CheckCircle2 size={18} className={styles.icon} />
                  <span>All type profile core pin.</span>
                </li>
              </ul>

              <div className={styles.imagesGrid}>
                <Link href="/products/gdc-die" className={styles.imageWrap} aria-label="View GDC Die Specifications" data-protected-image="true">
                  <Image 
                    src="/gallery/gdc-die-block.png" 
                    alt="GDC Die Block" 
                    fill 
                    className={styles.image} 
                    sizes="(max-width: 900px) 100vw, 50vw"
                  />
                  <ImageWatermark variant="card" />
                </Link>
                <Link href="/products/gdc-die" className={styles.imageWrap} aria-label="View GDC Die Assembly" data-protected-image="true">
                  <Image 
                    src="/gallery/gdc-die.png" 
                    alt="GDC Die" 
                    fill 
                    className={styles.image} 
                    sizes="(max-width: 900px) 50vw, 25vw"
                  />
                  <ImageWatermark variant="card" />
                </Link>
                <Link href="/products/profile-inserts" className={styles.imageWrap} aria-label="View Curve Insert Specifications" data-protected-image="true">
                  <Image 
                    src="/gallery/curve-insert-outside.png" 
                    alt="Curve Insert" 
                    fill 
                    className={styles.image} 
                    sizes="(max-width: 900px) 50vw, 25vw"
                  />
                  <ImageWatermark variant="card" />
                </Link>
              </div>
            </div>
          </ScrollReveal>

          {/* Card 2: Core Pin and Cavity MFG */}
          <ScrollReveal delay={0.4} direction="up">
            <div className={styles.card}>
              <h3 className={styles.cardTitle}>Die Casting Core Pin & Cavity MFG</h3>
              
              <ul className={styles.list}>
                <li className={styles.listItem}>
                  <CheckCircle2 size={18} className={styles.icon} />
                  <span>All types core pin&apos;s with PVD coating.</span>
                </li>
                <li className={styles.listItem}>
                  <CheckCircle2 size={18} className={styles.icon} />
                  <span>All type sleeve.</span>
                </li>
                <li className={styles.listItem}>
                  <CheckCircle2 size={18} className={styles.icon} />
                  <span>Sprue bush.</span>
                </li>
              </ul>

              <div className={styles.imagesGrid}>
                <Link href="/products/core-pin" className={styles.imageWrap} aria-label="View Core Pin Specifications" data-protected-image="true">
                  <Image 
                    src="/products/core-pin-set.png" 
                    alt="Core Pin Set" 
                    fill 
                    className={styles.image} 
                    sizes="(max-width: 900px) 100vw, 50vw"
                  />
                  <ImageWatermark variant="card" />
                </Link>
                <Link href="/products/shot-sleeve" className={styles.imageWrap} aria-label="View Shot Sleeve Specifications" data-protected-image="true">
                  <Image 
                    src="/products/shot-sleeve.png" 
                    alt="Shot Sleeve" 
                    fill 
                    className={styles.image} 
                    sizes="(max-width: 900px) 50vw, 25vw"
                  />
                  <ImageWatermark variant="card" />
                </Link>
                <Link href="/products/sprue-bush-diffuser" className={styles.imageWrap} aria-label="View Sprue Bush Specifications" data-protected-image="true">
                  <Image 
                    src="/products/sprue-bush.png" 
                    alt="Sprue Bush" 
                    fill 
                    className={styles.image} 
                    sizes="(max-width: 900px) 50vw, 25vw"
                  />
                  <ImageWatermark variant="card" />
                </Link>
              </div>
            </div>
          </ScrollReveal>
        </div>

        {/* Full Scans / Brochures */}
        <ScrollReveal delay={0.6} direction="up">
          <div className={styles.scansGrid}>
            <Link href="/catalogue" className={styles.scanWrap} aria-label="View VMC Manufacturing Catalogue">
              <Image 
                src="/catalogue/scan-1.png" 
                alt="VMC Manufacturing Brochure Scan" 
                fill 
                className={styles.scanImage} 
                sizes="(max-width: 900px) 100vw, 50vw"
              />
            </Link>
            <Link href="/catalogue" className={styles.scanWrap} aria-label="View Core Pin Catalogue">
              <Image 
                src="/catalogue/scan-2.png" 
                alt="Die Casting Core Pin Brochure Scan" 
                fill 
                className={styles.scanImage} 
                sizes="(max-width: 900px) 100vw, 50vw"
              />
            </Link>
          </div>
        </ScrollReveal>

      </div>
    </section>
  );
}
