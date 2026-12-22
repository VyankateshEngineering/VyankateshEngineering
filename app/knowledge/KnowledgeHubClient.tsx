'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { ArrowRight, BookOpen, Calendar, Clock, Newspaper, Search, User } from 'lucide-react';
import type { KnowledgeArticlePublic } from '@/data/knowledge';
import ImageWatermark from '@/components/common/ImageWatermark';
import styles from './knowledge.module.css';

interface KnowledgeHubClientProps {
  articles: KnowledgeArticlePublic[];
}

type ViewMode = 'all' | 'blog' | 'guide';

export default function KnowledgeHubClient({ articles }: KnowledgeHubClientProps) {
  const [viewMode, setViewMode] = useState<ViewMode>('all');
  const [selectedGuideCategory, setSelectedGuideCategory] = useState<string>('All');
  const [searchQuery, setSearchQuery] = useState<string>('');

  const blogArticles = useMemo(
    () => articles.filter((a) => a.postType === 'blog'),
    [articles]
  );

  const guideArticles = useMemo(
    () => articles.filter((a) => a.postType !== 'blog'),
    [articles]
  );

  const guideCategories = useMemo(() => {
    const unique = Array.from(new Set(guideArticles.map((a) => a.category).filter(Boolean)));
    return ['All', ...unique];
  }, [guideArticles]);

  const normalizedQuery = searchQuery.trim().toLowerCase();

  const matchesQuery = (article: KnowledgeArticlePublic) => {
    if (!normalizedQuery) return true;
    const haystack = [
      article.title,
      article.excerpt,
      article.category,
      ...(article.tags || []),
    ]
      .join(' ')
      .toLowerCase();
    return haystack.includes(normalizedQuery);
  };

  const filteredBlogs = useMemo(
    () => blogArticles.filter(matchesQuery),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [blogArticles, normalizedQuery]
  );

  const filteredGuides = useMemo(() => {
    return guideArticles.filter((a) => {
      if (selectedGuideCategory !== 'All' && a.category !== selectedGuideCategory) {
        return false;
      }
      return matchesQuery(a);
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [guideArticles, selectedGuideCategory, normalizedQuery]);

  const featuredBlog = !normalizedQuery && viewMode !== 'guide' ? filteredBlogs[0] : null;
  const remainingBlogs = featuredBlog ? filteredBlogs.slice(1) : filteredBlogs;

  const showBlogsSection = viewMode === 'all' || viewMode === 'blog';
  const showGuidesSection = viewMode === 'all' || viewMode === 'guide';

  const hasAnyMatches =
    (showBlogsSection && filteredBlogs.length > 0) ||
    (showGuidesSection && filteredGuides.length > 0);

  return (
    <>
      {/* ── Hub Toolbar: All / Blog / Technical Guides + Search ── */}
      <div className={styles.hubToolbar}>
        <div className={styles.modeTabs} role="tablist" aria-label="Knowledge Hub Sections">
          <button
            type="button"
            role="tab"
            aria-selected={viewMode === 'all'}
            onClick={() => setViewMode('all')}
            className={`${styles.modeTab} ${viewMode === 'all' ? styles.modeTabActive : ''}`}
          >
            All ({articles.length})
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={viewMode === 'blog'}
            onClick={() => setViewMode('blog')}
            className={`${styles.modeTab} ${viewMode === 'blog' ? styles.modeTabActive : ''}`}
          >
            <Newspaper size={14} aria-hidden="true" />
            Engineering Blog ({blogArticles.length})
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={viewMode === 'guide'}
            onClick={() => setViewMode('guide')}
            className={`${styles.modeTab} ${viewMode === 'guide' ? styles.modeTabActive : ''}`}
          >
            <BookOpen size={14} aria-hidden="true" />
            Technical Guides ({guideArticles.length})
          </button>
        </div>

        <div className={styles.searchWrap}>
          <Search size={16} className={styles.searchIcon} aria-hidden="true" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search blog posts, core pins, H-13..."
            aria-label="Search Knowledge Hub"
            className={styles.searchInput}
          />
        </div>
      </div>

      {!hasAnyMatches && (
        <div className={styles.emptyState}>
          <p style={{ fontWeight: 700, color: 'var(--neutral-800)', marginBottom: 'var(--space-2)' }}>
            No matching articles or guides found for &ldquo;{searchQuery}&rdquo;.
          </p>
          <button
            type="button"
            onClick={() => {
              setSearchQuery('');
              setSelectedGuideCategory('All');
              setViewMode('all');
            }}
            className="btn btn-outline btn-sm"
          >
            Reset Filters
          </button>
        </div>
      )}

      {/* ── Section 1: Standard Editorial Engineering Blog ── */}
      {showBlogsSection && filteredBlogs.length > 0 && (
        <div id="blog" className={styles.sectionBlock}>
          <div className={styles.blockHeader}>
            <div>
              <p className={styles.blockKicker}>Editorial &amp; Field Notes</p>
              <h2 className={styles.blockHeading}>Engineering Blog</h2>
              <p className={styles.blockSub}>
                Industry insights, die-casting failure analyses, shop-floor lessons, and tooling sourcing perspectives.
              </p>
            </div>
          </div>

          {featuredBlog && (
            <Link href={`/knowledge/${featuredBlog.slug}`} className={styles.featuredCard}>
              <div className={styles.featuredMedia} data-protected-image="true">
                <Image
                  src={featuredBlog.coverImage}
                  alt={featuredBlog.coverAlt}
                  fill
                  style={{ objectFit: 'cover' }}
                  sizes="(max-width: 860px) 100vw, 50vw"
                />
                <ImageWatermark variant="card" />
              </div>
              <div className={styles.featuredBody}>
                <span className={styles.featuredBadge}>Featured Blog • {featuredBlog.category}</span>
                <h3 className={styles.featuredTitle}>{featuredBlog.title}</h3>
                <div className={styles.bylineRow}>
                  <span className={styles.bylineItem}>
                    <User size={13} aria-hidden="true" />
                    {featuredBlog.author || 'Vyankatesh Engineering Desk'}
                  </span>
                  <span className={styles.bylineItem}>
                    <Calendar size={13} aria-hidden="true" />
                    {featuredBlog.updatedAt}
                  </span>
                  <span className={styles.bylineItem}>
                    <Clock size={13} aria-hidden="true" />
                    {featuredBlog.readTime}
                  </span>
                </div>
                <p className={styles.featuredExcerpt}>{featuredBlog.excerpt}</p>
                {featuredBlog.tags && featuredBlog.tags.length > 0 && (
                  <div className={styles.tagRow}>
                    {featuredBlog.tags.slice(0, 4).map((tag) => (
                      <span key={tag} className={styles.tagChip}>
                        {tag}
                      </span>
                    ))}
                  </div>
                )}
                <span className={styles.readMore}>
                  Read Full Article <ArrowRight size={15} aria-hidden="true" />
                </span>
              </div>
            </Link>
          )}

          {remainingBlogs.length > 0 && (
            <div className={styles.articlesGrid}>
              {remainingBlogs.map((post) => (
                <Link key={post.slug} href={`/knowledge/${post.slug}`} className={styles.articleCard}>
                  <div className={styles.articleThumb} data-protected-image="true">
                    <Image
                      src={post.coverImage}
                      alt={post.coverAlt}
                      fill
                      style={{ objectFit: 'cover' }}
                      sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                    />
                    <ImageWatermark variant="card" />
                  </div>
                  <div className={styles.articleBody}>
                    <div className={styles.articleMeta}>
                      <span className={`${styles.catTag} ${styles.blogTag}`}>
                        Blog • {post.category}
                      </span>
                      <span className={styles.readTime}>
                        <Clock size={13} aria-hidden="true" />
                        {post.readTime}
                      </span>
                    </div>
                    <h3 className={styles.articleTitle}>{post.title}</h3>
                    <div className={styles.bylineRow} style={{ marginBottom: 'var(--space-2)' }}>
                      <span className={styles.bylineItem}>
                        <User size={12} aria-hidden="true" />
                        {post.author || 'Vyankatesh Engineering Desk'}
                      </span>
                      <span className={styles.bylineItem}>
                        <Calendar size={12} aria-hidden="true" />
                        {post.updatedAt}
                      </span>
                    </div>
                    <p className={styles.articleExcerpt}>{post.excerpt}</p>
                    <span className={styles.readMore}>
                      <Newspaper size={14} aria-hidden="true" />
                      Read Article <ArrowRight size={14} aria-hidden="true" />
                    </span>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>
      )}

      {/* ── Section 2: Technical Engineering Guides ── */}
      {showGuidesSection && (
        <div id="guides" className={styles.sectionBlock}>
          <div className={styles.blockHeader}>
            <div>
              <p className={styles.blockKicker}>Reference Library</p>
              <h2 className={styles.blockHeading}>Technical Engineering Guides</h2>
              <p className={styles.blockSub}>
                Specifications for deep hole gun drilling, DIN 1.2344 H-13 heat treatment, copper chills, and ISO tolerances.
              </p>
            </div>
          </div>

          <div className={styles.filterRow} role="tablist" aria-label="Filter technical guides by category">
            {guideCategories.map((cat) => {
              const active = selectedGuideCategory === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setSelectedGuideCategory(cat)}
                  className={`${styles.filterPill} ${active ? styles.filterPillActive : ''}`}
                >
                  {cat}
                </button>
              );
            })}
          </div>

          {filteredGuides.length > 0 && (
            <div className={styles.articlesGrid}>
              {filteredGuides.map((article) => (
                <Link key={article.slug} href={`/knowledge/${article.slug}`} className={styles.articleCard}>
                  <div className={styles.articleThumb} data-protected-image="true">
                    <Image
                      src={article.coverImage}
                      alt={article.coverAlt}
                      fill
                      style={{ objectFit: 'cover' }}
                      sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                    />
                    <ImageWatermark variant="card" />
                  </div>

                  <div className={styles.articleBody}>
                    <div className={styles.articleMeta}>
                      <span className={styles.catTag}>{article.category}</span>
                      <span className={styles.readTime}>
                        <Clock size={13} aria-hidden="true" />
                        {article.readTime}
                      </span>
                    </div>

                    <h3 className={styles.articleTitle}>{article.title}</h3>
                    <p className={styles.articleExcerpt}>{article.excerpt}</p>

                    <span className={styles.readMore}>
                      <BookOpen size={14} aria-hidden="true" />
                      Read Technical Guide <ArrowRight size={14} aria-hidden="true" />
                    </span>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>
      )}
    </>
  );
}
