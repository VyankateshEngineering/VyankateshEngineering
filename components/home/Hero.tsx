'use client';

import { useState, useEffect } from 'react';
import Image from 'next/image';
import { motion, AnimatePresence } from 'framer-motion';
import { LinkButton } from '@/components/ui/Button';
import { ArrowRight, ChevronDown, FileDown } from 'lucide-react';
import { heroSlides, type HeroSlide } from '@/data/hero';
import styles from './Hero.module.css';

interface HeroProps {
  initialSlides?: HeroSlide[];
}

export default function Hero({ initialSlides }: HeroProps) {
  const defaultSlides = (initialSlides && initialSlides.length > 0
    ? initialSlides
    : heroSlides
  ).filter((s) => s.isVisible);

  const [currentIndex, setCurrentIndex] = useState(0);
  const [slides] = useState<HeroSlide[]>(defaultSlides);

  useEffect(() => {
    if (slides.length <= 1) return;
    const timer = setInterval(() => {
      setCurrentIndex((prev) => (prev + 1) % slides.length);
    }, 6000);
    return () => clearInterval(timer);
  }, [slides.length]);

  const currentSlide = slides[currentIndex] ?? heroSlides[0];

  return (
    <section id="hero" className={styles.hero} aria-label="Hero Section">
      {/* ── Background Image Slider ── */}
      <div className={styles.sliderContainer}>
        <AnimatePresence mode="popLayout" initial={false}>
          <motion.div
            key={currentSlide.id}
            initial={{ opacity: 0, scale: 1.03 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.9, ease: 'easeInOut' }}
            className={styles.imageWrapper}
          >
            <Image
              src={currentSlide.imageUrl}
              alt={currentSlide.title}
              fill
              priority
              fetchPriority="high"
              quality={80}
              className={styles.image}
              sizes="100vw"
            />
            <div className={styles.overlay} />
          </motion.div>
        </AnimatePresence>
      </div>

      {/* ── Content ── */}
      <div className={`container ${styles.contentContainer}`}>
        <div className={styles.content}>
          <motion.div
            key={`title-${currentSlide.id}`}
            initial={false}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, ease: [0.25, 0.1, 0.25, 1] }}
          >
            <span className={styles.badge}>Vyankatesh Engineering</span>
            <h1 className="display-lg">{currentSlide.title}</h1>
          </motion.div>

          <motion.p
            key={`sub-${currentSlide.id}`}
            className={styles.subtitle}
            initial={false}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, ease: [0.25, 0.1, 0.25, 1] }}
          >
            {currentSlide.subtitle}
          </motion.p>

          <motion.div
            key={`action-${currentSlide.id}`}
            className={styles.actions}
            initial={false}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, ease: [0.25, 0.1, 0.25, 1] }}
          >
            <LinkButton
              href={currentSlide.ctaLink?.replace('/parts-gallery', '#gallery') || '#products'}
              size="xl"
              icon={<ArrowRight size={18} />}
              iconPosition="right"
            >
              {currentSlide.ctaText || 'View Products'}
            </LinkButton>
            <LinkButton
              href="/Vyankatesh-Engineering-Catalogue-v1.0.pdf"
              variant="outline"
              size="xl"
              icon={<FileDown size={18} />}
              className={styles.outlineWhite}
            >
              Download Catalogue
            </LinkButton>
          </motion.div>
        </div>
      </div>

      {/* ── Decorative HUD Elements ── */}
      <div className={styles.hudTopLeft}>
        <div className={styles.hudCrosshair} />
        <span>COORD-X: 142.11</span>
        <span>COORD-Y: 89.04</span>
      </div>
      <div className={styles.hudTopRight}>
        <span>TOL: ±0.005mm</span>
        <span>SYS: ONLINE</span>
        <div className={styles.hudCrosshair} />
      </div>
      <div className={styles.hudBottomLeft}>
        <div className={styles.hudCrosshair} />
        <span>V-ENG // ACTIVE</span>
      </div>

      {/* ── Scroll Indicator ── */}
      <a href="#company" className={styles.scrollIndicator} aria-label="Scroll to company overview">
        <span className={styles.scrollText}>Scroll to explore</span>
        <motion.div
          animate={{ y: [0, 8, 0] }}
          transition={{ duration: 2, repeat: Infinity, ease: 'easeInOut' }}
        >
          <ChevronDown size={20} className={styles.scrollIcon} />
        </motion.div>
      </a>

      {/* ── Slider Progress Indicators ── */}
      {slides.length > 1 && (
        <div className={styles.progressContainer}>
          {slides.map((slide, idx) => (
            <button
              key={slide.id}
              className={`${styles.dot} ${currentIndex === idx ? styles.dotActive : ''}`}
              onClick={() => setCurrentIndex(idx)}
              aria-label={`Go to slide ${idx + 1}`}
            >
              {currentIndex === idx && (
                <motion.div
                  className={styles.dotFill}
                  layoutId="hero-dot"
                  initial={{ width: '0%' }}
                  animate={{ width: '100%' }}
                  transition={{ duration: 6, ease: 'linear' }}
                />
              )}
            </button>
          ))}
        </div>
      )}
    </section>
  );
}
