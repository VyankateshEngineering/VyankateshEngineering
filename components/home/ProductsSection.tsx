'use client';

import { useState, useRef, useEffect } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { ChevronLeft, ChevronRight, MessageSquare, ArrowRight, Loader2, Play, Pause, ZoomIn } from 'lucide-react';
import SectionTitle from '@/components/ui/SectionTitle';
import ScrollReveal from '@/components/common/ScrollReveal';
import ImageWatermark from '@/components/common/ImageWatermark';
import { LinkButton } from '@/components/ui/Button';
import styles from './ProductsSection.module.css';
import { products as fallbackProducts } from '@/data/products';

interface Category {
  slug: string;
  name: string;
}

interface Product {
  id: string;
  slug: string;
  name: string;
  description: string;
  applications: string;
  specs: any;
  category: {
    name: string;
    slug: string;
  };
  images: { url: string; alt?: string }[];
}

interface ProductsSectionProps {
  products?: Product[];
}

export default function ProductsSection({ products: propProducts }: ProductsSectionProps) {
  const [activeCat, setActiveCat] = useState('All');
  // Use DB products if provided, otherwise fallback to hardcoded (for build without DB)
  const products = (propProducts && propProducts.length > 0 ? propProducts : fallbackProducts.filter(p => p.isPublished)) as Product[];
  const categories = (() => {
    const map = new Map();
    for (const p of products) {
      if (p.category?.slug) {
        map.set(p.category.slug, { name: p.category.name, slug: p.category.slug });
      }
    }
    return Array.from(map.values()) as Category[];
  })();
  const loading = false;
  const [expandedProducts, setExpandedProducts] = useState<Record<string, boolean>>({});
  const [lightboxState, setLightboxState] = useState<{ images: string[], index: number } | null>(null);
  const touchStartX = useRef<number | null>(null);
  const sliderRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!lightboxState) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        setLightboxState(null);
      } else if (e.key === 'ArrowLeft' && lightboxState.images.length > 1) {
        e.preventDefault();
        setLightboxState((prev) =>
          prev ? { ...prev, index: (prev.index - 1 + prev.images.length) % prev.images.length } : null
        );
      } else if (e.key === 'ArrowRight' && lightboxState.images.length > 1) {
        e.preventDefault();
        setLightboxState((prev) =>
          prev ? { ...prev, index: (prev.index + 1) % prev.images.length } : null
        );
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [lightboxState]);

  const scrollSlider = (direction: 'prev' | 'next') => {
    const el = sliderRef.current;
    if (!el) return;
    const step = Math.max(260, Math.round(el.clientWidth * 0.84));
    el.scrollBy({
      left: direction === 'next' ? step : -step,
      behavior: 'smooth',
    });
  };

  const allCategories = ['All', ...categories.map(c => c.name)];

  const filtered = activeCat === 'All' 
    ? products 
    : products.filter(p => p.category?.name === activeCat);



  const toggleExpand = (id: string, type: 'desc' | 'apps') => {
    const key = `${id}-${type}`;
    setExpandedProducts(prev => ({ ...prev, [key]: !prev[key] }));
  };

  const getSpecsList = (specs: any) => {
    if (!specs) return [];
    if (Array.isArray(specs)) return specs;
    if (typeof specs === 'object') {
      return Object.entries(specs).map(([k, v]) => `${k}: ${v}`);
    }
    return [String(specs)];
  };

  const stripHtml = (html: string) => {
    return html.replace(/<[^>]*>?/gm, '');
  };

  return (
    <>
      <section className="section" id="products">
      <div className="container">
        <div className={styles.header}>
          <ScrollReveal>
            <SectionTitle
              label="Our Catalog"
              title="Precision Engineered Products"
              subtitle="Browse our comprehensive range of high-performance tooling components."
            />
          </ScrollReveal>
          

        </div>

        {/* Category Filters */}
        <div className={styles.filterWrap}>
          <div className={styles.filters}>
            {loading ? (
               <div className="flex gap-4 p-2"><Loader2 className="animate-spin text-neutral-400" size={24} /></div>
            ) : (
              allCategories.map(cat => (
                <button
                  key={cat}
                  onClick={() => {
                    setActiveCat(cat);
                    sliderRef.current?.scrollTo({ left: 0, behavior: 'smooth' });
                  }}
                  className={`${styles.filterBtn} ${activeCat === cat ? styles.filterActive : ''}`}
                >
                  {cat}
                </button>
              ))
            )}
          </div>
        </div>

        {/* Mobile Horizontal Scroll Controls */}
        {filtered.length > 1 && (
          <div className={styles.mobileScrollBar}>
            <span className={styles.swipeHint}>Swipe to browse ({filtered.length} products)</span>
            <div className={styles.navButtons}>
              <button
                type="button"
                className={styles.navBtn}
                onClick={() => scrollSlider('prev')}
                aria-label="Scroll products left"
              >
                <ChevronLeft size={18} />
              </button>
              <button
                type="button"
                className={styles.navBtn}
                onClick={() => scrollSlider('next')}
                aria-label="Scroll products right"
              >
                <ChevronRight size={18} />
              </button>
            </div>
          </div>
        )}

        {/* Product Slider */}
        <div className={styles.sliderWrap}>
            <div ref={sliderRef} className={styles.slider}>
              {loading ? (
                 <div className={styles.empty}>
                   <Loader2 className="animate-spin text-primary" size={32} />
                 </div>
              ) : (
                filtered.map(product => {
                  const safeImages = Array.isArray(product.images) ? product.images : [];
                  const imgUrls = safeImages.map((img) => img?.url).filter((u): u is string => Boolean(u));
                  const fallbackImage = 'data:image/svg+xml;charset=UTF-8,%3Csvg%20width%3D%22800%22%20height%3D%22600%22%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%3E%3Cdefs%3E%3Cpattern%20id%3D%22smallGrid%22%20width%3D%2220%22%20height%3D%2220%22%20patternUnits%3D%22userSpaceOnUse%22%3E%3Cpath%20d%3D%22M%2020%200%20L%200%200%200%2020%22%20fill%3D%22none%22%20stroke%3D%22%23e2e5ed%22%20stroke-width%3D%221%22%2F%3E%3C%2Fpattern%3E%3C%2Fdefs%3E%3Crect%20width%3D%22100%25%22%20height%3D%22100%25%22%20fill%3D%22%23f0f2f7%22%2F%3E%3Crect%20width%3D%22100%25%22%20height%3D%22100%25%22%20fill%3D%22url(%23smallGrid)%22%2F%3E%3C%2Fsvg%3E';
                  const imageUrl = imgUrls[0] || fallbackImage;
                  const specList = getSpecsList(product.specs);

                  // Truncation & Expansion logic
                  const isDescExpanded = expandedProducts[`${product.id}-desc`] || false;
                  const isAppsExpanded = expandedProducts[`${product.id}-apps`] || false;
                  
                  const descText = stripHtml(product.description);
                  const hasMoreDesc = descText.length > 100;
                  const truncatedDesc = hasMoreDesc ? descText.substring(0, 100) : descText;

                  const appText = product.applications ? stripHtml(product.applications) : '';
                  const hasMoreApp = appText.length > 60;
                  const truncatedApp = hasMoreApp ? appText.substring(0, 60) : appText;

                  const containImageIds = ['core-pin', 'jet-cool-core-pin', 'jet-cool-profile-pin', 'jet-cool-profile-core-pin', 'jet-cooler'];
                  const isContain = containImageIds.includes(product.id);

                  return (
                    <div
                      key={product.id}
                      className={styles.card}
                    >
                      <div className={styles.imageWrap} data-protected-image="true">
                        <Link
                          href={`/products/${product.slug}`}
                          className={styles.imageLink}
                          aria-label={`View ${product.name} specifications`}
                        >
                          <Image src={imageUrl} alt={product.name} fill quality={75} loading="lazy" className={`${styles.image} ${isContain ? styles.imageContain : ''}`} sizes="(max-width: 640px) 92vw, (max-width: 1024px) 46vw, 380px" />
                          <ImageWatermark variant="card" />
                          <div className={styles.categoryBadge}>{product.category?.name || 'Uncategorized'}</div>
                        </Link>
                        {imgUrls.length > 0 && (
                          <button
                            type="button"
                            className={styles.zoomBtn}
                            onClick={(e) => {
                              e.preventDefault();
                              e.stopPropagation();
                              setLightboxState({ images: imgUrls, index: 0 });
                            }}
                            aria-label={`Zoom ${product.name} photo`}
                            title="Zoom image"
                          >
                            <ZoomIn size={16} aria-hidden="true" />
                          </button>
                        )}
                      </div>
                      
                      <div className={styles.content}>
                        <h3 className={styles.title}>
                          <Link
                            href={`/products/${product.slug}`}
                            onClick={(e) => e.stopPropagation()}
                            style={{ color: 'inherit', textDecoration: 'none' }}
                          >
                            {product.name}
                          </Link>
                        </h3>
                        
                        <p className={styles.desc}>
                          {isDescExpanded ? descText : truncatedDesc}
                          {hasMoreDesc && (
                            <button 
                              onClick={(e) => { e.stopPropagation(); toggleExpand(product.id, 'desc'); }} 
                              className={styles.readMoreBtn}
                              aria-expanded={isDescExpanded}
                            >
                              {isDescExpanded ? ' Read Less' : '... Read More'}
                            </button>
                          )}
                        </p>
                        
                        {specList.length > 0 && (
                          <div className={styles.specs}>
                            <strong className={styles.specTitle}>Key Specs:</strong>
                            <ul className={styles.specList}>
                              {specList.slice(0, 3).map((s, i) => <li key={i}>{s}</li>)}
                            </ul>
                          </div>
                        )}

                        {product.applications && (
                          <div className={styles.apps}>
                            <strong className={styles.specTitle}>Applications:</strong>
                            <p className={styles.desc}>
                              {isAppsExpanded ? appText : truncatedApp}
                              {hasMoreApp && (
                                <button 
                                  onClick={(e) => { e.stopPropagation(); toggleExpand(product.id, 'apps'); }} 
                                  className={styles.readMoreBtn}
                                  aria-expanded={isAppsExpanded}
                                >
                                  {isAppsExpanded ? ' Read Less' : '... Read More'}
                                </button>
                              )}
                            </p>
                          </div>
                        )}

                        {/* View Full Details Link */}
                        <div className={styles.viewDetails}>
                          <Link
                            href={`/products/${product.slug}`}
                            className={styles.viewDetailsLink}
                            onClick={(e) => e.stopPropagation()}
                          >
                            {product.name} Specifications →
                          </Link>
                        </div>

                      </div>
                    </div>
                  );
                })
              )}
              {!loading && filtered.length === 0 && (
                <div className={styles.empty}>
                  <p>No products found in this category.</p>
                </div>
              )}
            </div>
          </div>

        <div className={styles.footer}>
          <LinkButton href="#gallery" size="lg" variant="ghost" icon={<ArrowRight size={18} />} iconPosition="right">
            View Complete Parts Gallery
          </LinkButton>
        </div>
      </div>
    </section>
      
      {lightboxState && lightboxState.images.length > 0 && (
        <div className={styles.lightbox} onClick={() => setLightboxState(null)}>
          <button className={styles.lightboxClose} onClick={() => setLightboxState(null)}>
            ✕
          </button>
          
          {lightboxState.images.length > 1 && (
            <>
              <button 
                className={`${styles.lightboxNav} ${styles.navPrev}`}
                onClick={(e) => {
                  e.stopPropagation();
                  setLightboxState(prev => prev ? { ...prev, index: (prev.index - 1 + prev.images.length) % prev.images.length } : null);
                }}
              >
                <ChevronLeft size={28} />
              </button>
              <button 
                className={`${styles.lightboxNav} ${styles.navNext}`}
                onClick={(e) => {
                  e.stopPropagation();
                  setLightboxState(prev => prev ? { ...prev, index: (prev.index + 1) % prev.images.length } : null);
                }}
              >
                <ChevronRight size={28} />
              </button>
            </>
          )}

          <div
            className={styles.lightboxImage}
            data-protected-image="true"
            onClick={(e) => e.stopPropagation()}
            onTouchStart={(e) => {
              touchStartX.current = e.touches[0]?.clientX ?? null;
            }}
            onTouchEnd={(e) => {
              if (touchStartX.current === null || lightboxState.images.length <= 1) return;
              const endX = e.changedTouches[0]?.clientX ?? touchStartX.current;
              const delta = endX - touchStartX.current;
              touchStartX.current = null;
              if (Math.abs(delta) > 40) {
                setLightboxState((prev) => {
                  if (!prev) return null;
                  const len = prev.images.length;
                  return {
                    ...prev,
                    index: delta < 0 ? (prev.index + 1) % len : (prev.index - 1 + len) % len,
                  };
                });
              }
            }}
          >
            <Image 
              src={lightboxState.images[lightboxState.index]} 
              alt="Enlarged view" 
              fill 
              className={styles.lightboxImg} 
              sizes="90vw"
            />
            <ImageWatermark variant="lightbox" />
          </div>
          
          {lightboxState.images.length > 1 && (
            <div className={styles.lightboxCounter}>
              {lightboxState.index + 1} / {lightboxState.images.length}
            </div>
          )}
        </div>
      )}
    </>
  );
}
