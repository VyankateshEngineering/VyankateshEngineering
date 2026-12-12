'use client';

import SectionTitle from '@/components/ui/SectionTitle';
import ScrollReveal from '@/components/common/ScrollReveal';
import LogoSlider from '@/components/common/LogoSlider';
import { customers as staticCustomers } from '@/data/customers';
import styles from './CustomersSection.module.css';

interface CustomersSectionProps {
  initialLogos?: { name: string; url: string }[];
}

export default function CustomersSection({ initialLogos }: CustomersSectionProps) {
  const logos =
    initialLogos && initialLogos.length > 0
      ? initialLogos
      : staticCustomers
          .filter((c) => c.isVisible)
          .map((c) => ({ name: c.name, url: c.logoUrl }));

  return (
    <section className={`section ${styles.section}`} id="customers">
      <div className="container">
        <ScrollReveal>
          <SectionTitle
            label="Valued Customers"
            title="Trusted By Industry Leaders"
            align="center"
          />
        </ScrollReveal>

        <ScrollReveal delay={0.15} className={styles.sliderWrap}>
          {logos.length > 0 ? (
            <LogoSlider logos={logos} speed="normal" />
          ) : (
            <div className="text-center py-12 text-neutral-500 border border-dashed border-neutral-300 rounded-lg">
              Customer logos coming soon.
            </div>
          )}
        </ScrollReveal>
      </div>
    </section>
  );
}
