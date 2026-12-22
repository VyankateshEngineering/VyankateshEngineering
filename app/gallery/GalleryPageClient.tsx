'use client';

import { useState, useRef, useEffect } from 'react';
import Image from 'next/image';
import { ChevronLeft, ChevronRight, X, ZoomIn } from 'lucide-react';
import { GalleryItem } from '@/data/gallery';
import ImageWatermark from '@/components/common/ImageWatermark';
import styles from '@/components/common/ImageGallery.module.css';

interface Props {
  items: GalleryItem[];
  categories: string[];
}

export default function GalleryPageClient({ items, categories }: Props) {
  const [activeCategory, setActiveCategory] = useState('All');
  const [lightbox, setLightbox] = useState<number | null>(null);
  const touchStartX = useRef<number | null>(null);

  const filtered = activeCategory === 'All' ? items : items.filter(i => i.category === activeCategory);

  const openLightbox = (index: number) => setLightbox(index);
  const closeLightbox = () => setLightbox(null);
  const prev = (e?: React.MouseEvent) => { e?.stopPropagation(); setLightbox(l => l !== null ? (l - 1 + filtered.length) % filtered.length : 0); };
  const next = (e?: React.MouseEvent) => { e?.stopPropagation(); setLightbox(l => l !== null ? (l + 1) % filtered.length : 0); };

  useEffect(() => {
    if (lightbox === null) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        closeLightbox();
      } else if (e.key === 'ArrowLeft' && filtered.length > 1) {
        e.preventDefault();
        setLightbox(l => (l !== null ? (l - 1 + filtered.length) % filtered.length : 0));
      } else if (e.key === 'ArrowRight' && filtered.length > 1) {
        e.preventDefault();
        setLightbox(l => (l !== null ? (l + 1) % filtered.length : 0));
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [lightbox, filtered.length]);

  return (
    <>
      {/* Category Filters */}
      <div className={styles.filterBar}>
        {categories.map(cat => (
          <button
            key={cat}
            onClick={() => setActiveCategory(cat)}
            className={`${styles.filterBtn} ${activeCategory === cat ? styles.active : ''}`}
            style={{ whiteSpace: 'nowrap' }}
          >
            {cat} {cat === 'All' ? `(${items.length})` : `(${items.filter(i => i.category === cat).length})`}
          </button>
        ))}
      </div>

      {/* Grid */}
      <div className={styles.grid}>
        {filtered.map((item, index) => (
          <div
            key={item.id}
            onClick={() => openLightbox(index)}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => e.key === 'Enter' && openLightbox(index)}
            aria-label={`View ${item.alt} in full size`}
            className={styles.imageCard}
          >
            <div className={styles.imageWrap} data-protected-image="true">
              <Image
                src={item.url}
                alt={item.alt}
                fill
                quality={75}
                className="object-cover"
                sizes="(max-width: 640px) 48vw, (max-width: 1024px) 48vw, 340px"
                loading="lazy"
              />
              <ImageWatermark variant="card" />
              <div className={styles.imageOverlay}>
                <ZoomIn size={22} className={styles.zoomIcon} />
              </div>
              <span style={{
                position: 'absolute', top: 'var(--space-2)', left: 'var(--space-2)',
                background: 'rgba(0,0,0,0.6)', color: 'rgba(255,255,255,0.92)',
                fontSize: '11px', fontWeight: 600,
                padding: '2px 8px', borderRadius: 'var(--radius-full)',
              }}>
                {item.category}
              </span>
            </div>
            {item.caption && <p className={styles.caption}>{item.caption}</p>}
          </div>
        ))}
      </div>

      {/* Lightbox */}
      {lightbox !== null && (
        <div
          className={styles.lightbox}
          style={{ zIndex: 9999 }}
          onClick={closeLightbox}
          role="dialog"
          aria-modal="true"
          aria-label={`Viewing: ${filtered[lightbox]?.alt}`}
        >
          <button
            className={styles.lightboxClose}
            onClick={closeLightbox}
            aria-label="Close"
          >
            <X size={20} />
          </button>
          {filtered.length > 1 && (
            <>
              <button onClick={prev} aria-label="Previous" className={`${styles.lightboxNav} ${styles.navPrev}`}>
                <ChevronLeft size={24} />
              </button>
              <button onClick={next} aria-label="Next" className={`${styles.lightboxNav} ${styles.navNext}`}>
                <ChevronRight size={24} />
              </button>
            </>
          )}
          <div
            className={styles.lightboxImage}
            data-protected-image="true"
            onClick={e => e.stopPropagation()}
            onTouchStart={(e) => {
              touchStartX.current = e.touches[0]?.clientX ?? null;
            }}
            onTouchEnd={(e) => {
              if (touchStartX.current === null || filtered.length <= 1) return;
              const endX = e.changedTouches[0]?.clientX ?? touchStartX.current;
              const delta = endX - touchStartX.current;
              touchStartX.current = null;
              if (Math.abs(delta) > 40) {
                if (delta < 0) next();
                else prev();
              }
            }}
          >
            <Image
              src={filtered[lightbox]?.url || ''}
              alt={filtered[lightbox]?.alt || ''}
              fill
              className={styles.lightboxImg}
              sizes="94vw"
              priority
            />
            <ImageWatermark variant="lightbox" />
            {filtered[lightbox]?.caption && (
              <div className={styles.lightboxCaption}>{filtered[lightbox].caption}</div>
            )}
          </div>
          <div className={styles.lightboxCounter}>
            {lightbox + 1} / {filtered.length}
          </div>
        </div>
      )}
    </>
  );
}
