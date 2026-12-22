'use client';

import { useState, useRef, useEffect } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { ChevronDown, ChevronLeft, ChevronRight, Download, MessageSquare, ZoomIn, CheckCircle2, Factory, Tag, Layers } from 'lucide-react';
import { Product } from '@/data/products';
import ImageWatermark from '@/components/common/ImageWatermark';
import styles from './product.module.css';

// ---------- Gallery sub-component ----------
export function ProductGallery({ images, productName }: { images: Product['images']; productName: string }) {
  const safeImages = Array.isArray(images) ? images : [];
  const [activeIndex, setActiveIndex] = useState(0);
  const [lightbox, setLightbox] = useState<number | null>(null);
  const [showAllThumbs, setShowAllThumbs] = useState(false);
  const touchStartX = useRef<number | null>(null);

  const src = safeImages[activeIndex]?.url || '/og-image.jpg';
  const altText = safeImages[activeIndex]?.alt || productName;
  const INITIAL_VISIBLE = 8;
  const hasMore = safeImages.length > INITIAL_VISIBLE;
  const visibleThumbs = showAllThumbs ? safeImages : safeImages.slice(0, INITIAL_VISIBLE);

  useEffect(() => {
    if (lightbox === null) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        setLightbox(null);
      } else if (e.key === 'ArrowLeft' && safeImages.length > 1) {
        e.preventDefault();
        setLightbox((l) => (l !== null ? (l - 1 + safeImages.length) % safeImages.length : 0));
      } else if (e.key === 'ArrowRight' && safeImages.length > 1) {
        e.preventDefault();
        setLightbox((l) => (l !== null ? (l + 1) % safeImages.length : 0));
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [lightbox, safeImages.length]);

  return (
    <>
      {/* Main image */}
      <div
        className={styles.galleryMain}
        data-protected-image="true"
        onClick={() => safeImages.length > 0 && setLightbox(activeIndex)}
        style={{ cursor: safeImages.length > 0 ? 'zoom-in' : 'default' }}
      >
        <Image
          src={src}
          alt={altText}
          fill
          priority
          fetchPriority="high"
          decoding="async"
          style={{ objectFit: 'contain', padding: '2rem' }}
          sizes="(max-width: 1024px) 100vw, 50vw"
          quality={85}
        />
        <ImageWatermark variant="card" />
        {safeImages.length > 0 && (
          <div className={styles.zoomHint}>
            <ZoomIn size={12} /> Tap to zoom
          </div>
        )}
      </div>

      {/* Thumbnails — first 8 visible, View all reveals remaining (no layout shift, fast lazy-load) */}
      {safeImages.length > 1 && (
        <>
          <div className={styles.galleryThumbs}>
            {visibleThumbs.map((img, i) => {
              return (
                <button
                  key={`${img.url}-${i}`}
                  className={`${styles.galleryThumb} ${i === activeIndex ? styles.galleryThumbActive : ''}`}
                  onClick={() => setActiveIndex(i)}
                  aria-label={`View image ${i + 1} of ${safeImages.length}`}
                >
                  <Image
                    src={img.url}
                    alt={img.alt || `${productName} view ${i + 1}`}
                    fill
                    className="object-cover"
                    sizes="(max-width: 768px) 25vw, 15vw"
                    loading={i < 4 ? "eager" : "lazy"}
                    decoding="async"
                    quality={75}
                  />
                </button>
              );
            })}
          </div>
          {hasMore && (
            <button
              onClick={() => setShowAllThumbs(v => !v)}
              aria-expanded={showAllThumbs}
              style={{
                marginTop: 'var(--space-3)',
                width: '100%',
                padding: '10px 16px',
                borderRadius: 'var(--radius-lg)',
                border: '1px solid var(--neutral-200)',
                background: showAllThumbs ? 'var(--neutral-900)' : 'var(--neutral-0)',
                color: showAllThumbs ? 'white' : 'var(--neutral-700)',
                fontWeight: 600,
                fontSize: 'var(--text-sm)',
                cursor: 'pointer',
                transition: 'all 0.2s',
              }}
            >
              {showAllThumbs ? `Show less` : `View all ${safeImages.length} images`}
            </button>
          )}
        </>
      )}

      {/* Lightbox */}
      {lightbox !== null && safeImages.length > 0 && (
        <div
          className={styles.lightbox}
          onClick={() => setLightbox(null)}
          role="dialog"
          aria-modal="true"
          aria-label="Image lightbox"
        >
          <button className={styles.lightboxClose} onClick={() => setLightbox(null)} aria-label="Close lightbox">✕</button>

          {safeImages.length > 1 && (
            <>
              <button
                className={`${styles.lightboxNav} ${styles.lightboxPrev}`}
                onClick={e => { e.stopPropagation(); setLightbox(l => l !== null ? (l - 1 + safeImages.length) % safeImages.length : 0); }}
                aria-label="Previous image"
              >
                <ChevronLeft size={24} />
              </button>
              <button
                className={`${styles.lightboxNav} ${styles.lightboxNext}`}
                onClick={e => { e.stopPropagation(); setLightbox(l => l !== null ? (l + 1) % safeImages.length : 0); }}
                aria-label="Next image"
              >
                <ChevronRight size={24} />
              </button>
            </>
          )}

          <div
            className={styles.lightboxImageWrap}
            data-protected-image="true"
            onClick={e => e.stopPropagation()}
            onTouchStart={(e) => {
              touchStartX.current = e.touches[0]?.clientX ?? null;
            }}
            onTouchEnd={(e) => {
              if (touchStartX.current === null || safeImages.length <= 1) return;
              const endX = e.changedTouches[0]?.clientX ?? touchStartX.current;
              const delta = endX - touchStartX.current;
              touchStartX.current = null;
              if (Math.abs(delta) > 40) {
                setLightbox((l) => {
                  if (l === null) return null;
                  return delta < 0 ? (l + 1) % safeImages.length : (l - 1 + safeImages.length) % safeImages.length;
                });
              }
            }}
          >
            <Image
              src={safeImages[lightbox]?.url || '/og-image.jpg'}
              alt={safeImages[lightbox]?.alt || productName}
              fill
              className={styles.lightboxImage}
              sizes="90vw"
            />
            <ImageWatermark variant="lightbox" />
          </div>

          {safeImages.length > 1 && (
            <div className={styles.lightboxCounter}>{lightbox + 1} / {safeImages.length}</div>
          )}
        </div>
      )}
    </>
  );
}

// ---------- FAQ accordion sub-component ----------
export function FaqAccordion({ faqs }: { faqs: NonNullable<Product['faqs']> }) {
  const [openIndex, setOpenIndex] = useState<number | null>(null);

  return (
    <div className={styles.faqList} role="list">
      {faqs.map((faq, i) => {
        const isOpen = openIndex === i;
        return (
          <div key={i} className={styles.faqItem} role="listitem">
            <button
              className={styles.faqQuestion}
              onClick={() => setOpenIndex(isOpen ? null : i)}
              aria-expanded={isOpen}
            >
              <span>{faq.q}</span>
              <ChevronDown
                size={20}
                className={`${styles.faqChevron} ${isOpen ? styles.faqChevronOpen : ''}`}
                aria-hidden="true"
              />
            </button>
            {isOpen && (
              <div className={styles.faqAnswer}>
                {faq.a}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
