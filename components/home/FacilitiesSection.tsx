'use client';

import { useRef } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { ArrowRight, Wrench, Microscope, Factory, Cog, Zap, Target, Layers, Crosshair, ChevronLeft, ChevronRight } from 'lucide-react';
import SectionTitle from '@/components/ui/SectionTitle';
import ScrollReveal from '@/components/common/ScrollReveal';
import { LinkButton } from '@/components/ui/Button';
import styles from './FacilitiesSection.module.css';

const FACILITIES = [
  {
    title: 'CNC Machining Centers',
    desc: 'High-precision multi-axis CNC machines for complex geometries and tight tolerances.',
    icon: <Cog size={26} strokeWidth={1.6} />,
    image: '/facilities/cnc-machining.png',
    contain: true,
  },
  {
    title: 'VMC Machining',
    desc: 'High-speed Haas VF-4 and STM VL850 Vertical Machining Centers for precision die blocks and cavity inserts.',
    icon: <Factory size={24} strokeWidth={1.6} />,
    image: '/facilities/vmc-machining-new.jpg',
    contain: true,
  },
  {
    title: 'ZNC EDM Machining',
    desc: 'Electronica ELTECH-D 400 ZNC Spark Erosion EDM for intricate profiles, deep ribs, and sharp internal corners.',
    icon: <Zap size={26} strokeWidth={1.6} />,
    image: '/facilities/edm-machining.jpg',
    contain: true,
  },
  {
    title: 'Deep Hole Drilling',
    desc: 'Dedicated twin-spindle gun drilling & deep-hole boring setup for concentric internal cooling channels in Jet Cool Core Pins (3mm min bore up to 600mm+ length).',
    icon: <Crosshair size={26} strokeWidth={1.6} />,
    image: '/facilities/deep-hole-drilling.jpg',
    contain: false,
  },
  {
    title: 'Precision Cylindrical Grinding',
    desc: 'Twin Fortuna cylindrical grinding centers delivering micron-level concentricity and mirror surface finishes.',
    icon: <Target size={26} strokeWidth={1.6} />,
    image: '/facilities/cylindrical-grinding.jpg',
    contain: true,
  },
  {
    title: 'Conventional Turning & Surface Grinding',
    desc: 'Dedicated center lathes, vertical milling, and BMT surface grinding machines for rapid roughing and custom fixtures.',
    icon: <Layers size={26} strokeWidth={1.6} />,
    image: '/facilities/conventional-machining.jpg',
    contain: true,
  },
  {
    title: 'Laser Engraving',
    desc: 'Precision laser engraving for part specification and brand name marking.',
    icon: <Microscope size={26} strokeWidth={1.6} />,
    image: '/facilities/laser-engraving-new.jpg',
    contain: false,
  },
  {
    title: 'Dedicated Tool Room',
    desc: 'Fully equipped in-house tool room for rapid prototyping, inspection, and maintenance.',
    icon: <Wrench size={26} strokeWidth={1.6} />,
    image: '/facilities/tool-room-new.jpg',
    contain: false,
  },
];


export default function FacilitiesSection() {
  const sliderRef = useRef<HTMLDivElement>(null);

  const scrollFacilities = (direction: 'prev' | 'next') => {
    const el = sliderRef.current;
    if (!el) return;
    const step = Math.max(260, Math.round(el.clientWidth * 0.84));
    el.scrollBy({
      left: direction === 'next' ? step : -step,
      behavior: 'smooth',
    });
  };

  return (
    <section className={`section ${styles.section}`} id="facilities">
      <div className="container">
        <div className={styles.header}>
          <ScrollReveal>
            <SectionTitle
              label="Infrastructure"
              title="State-of-the-Art Manufacturing Facilities"
              subtitle="A robust, fully integrated manufacturing setup equipped with advanced VMC, CNC, ZNC EDM, deep hole gun drilling, precision cylindrical grinding, and inspection tools to reliably handle complex tooling requirements."
            />
          </ScrollReveal>
          
          <ScrollReveal delay={0.2}>
            <LinkButton href="#contact" variant="outline" icon={<ArrowRight size={18} />} iconPosition="right" className={styles.headerBtn}>
              Inquire About Equipment
            </LinkButton>
          </ScrollReveal>
        </div>

        {/* Mobile Horizontal Scroll Controls */}
        <div className={styles.mobileScrollBar}>
          <span className={styles.swipeHint}>Swipe to explore ({FACILITIES.length} facilities)</span>
          <div className={styles.navButtons}>
            <button
              type="button"
              className={styles.navBtn}
              onClick={() => scrollFacilities('prev')}
              aria-label="Scroll facilities left"
            >
              <ChevronLeft size={18} />
            </button>
            <button
              type="button"
              className={styles.navBtn}
              onClick={() => scrollFacilities('next')}
              aria-label="Scroll facilities right"
            >
              <ChevronRight size={18} />
            </button>
          </div>
        </div>

        <div ref={sliderRef} className={styles.grid}>
          {FACILITIES.map((fac, i) => (
            <Link key={i} href="/manufacturing-process" className={styles.card}>
              <div className={`${styles.imageWrap} ${fac.contain ? styles.imageWrapContain : ''}`}>
                <Image
                  src={fac.image}
                  alt={fac.title}
                  fill
                  quality={75}
                  className={`${styles.image} ${fac.contain ? styles.imageContain : ''}`}
                  sizes="(max-width: 640px) 82vw, (max-width: 1024px) 46vw, 25vw"
                  loading="lazy"
                />
                {!fac.contain && <div className={styles.overlay} />}
                <div className={styles.iconWrap}>
                  {fac.icon}
                </div>
              </div>
              <div className={styles.content}>
                <h3 className={styles.title}>{fac.title}</h3>
                <p className={styles.desc}>{fac.desc}</p>
              </div>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}
