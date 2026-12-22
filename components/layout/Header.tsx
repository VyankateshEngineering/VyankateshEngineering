'use client';

import { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { usePathname } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
import { Menu, X, Mail, ChevronDown } from 'lucide-react';
import { settings } from '@/data/settings';
import styles from './Header.module.css';

type DropdownKey = 'products' | 'facilities' | 'company';

interface NavSubItem {
  id: string;
  label: string;
  href: string;
}

interface NavDropdownGroup {
  key: DropdownKey;
  label: string;
  items: NavSubItem[];
  matchPrefixes: string[];
  matchSections?: string[];
}

const NAV_DROPDOWNS: NavDropdownGroup[] = [
  {
    key: 'products',
    label: 'Products',
    matchPrefixes: ['/categories', '/products', '/gallery', '/catalogue'],
    matchSections: ['products', 'gallery'],
    items: [
      { id: 'prod-all',         label: 'All Products Overview',   href: '/#products' },
      { id: 'prod-pins',        label: 'Core & Jet Cool Pins',    href: '/categories/pins' },
      { id: 'prod-inserts',     label: 'Die Casting Inserts',     href: '/categories/inserts' },
      { id: 'prod-dies',        label: 'HPDC, GDC & LPDC Dies',   href: '/categories/dies' },
      { id: 'prod-cooling',     label: 'Cooling Systems',         href: '/categories/cooling' },
      { id: 'prod-accessories', label: 'Casting Accessories',     href: '/categories/accessories' },
      { id: 'prod-gallery',     label: 'Parts Gallery',           href: '/gallery' },
      { id: 'prod-catalogue',   label: 'Product Catalogue',       href: '/catalogue' },
    ],
  },
  {
    key: 'facilities',
    label: 'Facilities & Quality',
    matchPrefixes: ['/manufacturing-process', '/quality'],
    matchSections: ['facilities', 'capabilities'],
    items: [
      { id: 'fac-overview',     label: 'Facilities & Machinery',  href: '/#facilities' },
      { id: 'fac-capabilities', label: 'Capabilities',            href: '/#capabilities' },
      { id: 'fac-process',      label: 'Manufacturing Process',   href: '/manufacturing-process' },
      { id: 'fac-quality',      label: 'Quality Assurance',       href: '/quality' },
    ],
  },
  {
    key: 'company',
    label: 'Company',
    matchPrefixes: ['/about', '/industries', '/why-choose-us'],
    matchSections: ['customers'],
    items: [
      { id: 'co-about',      label: 'About Us',          href: '/about' },
      { id: 'co-industries', label: 'Industries Served', href: '/industries' },
      { id: 'co-wcu',        label: 'Why Choose Us',     href: '/why-choose-us' },
      { id: 'co-customers',  label: 'Valued Customers',  href: '/#customers' },
    ],
  },
];

export default function Header() {
  const pathname = usePathname();
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [activeSection, setActiveSection] = useState('hero');
  const [openDropdown, setOpenDropdown] = useState<DropdownKey | null>(null);
  const [mobileDropdown, setMobileDropdown] = useState<DropdownKey | null>(null);
  const navRef = useRef<HTMLElement>(null);
  const hoverOpenTimeRef = useRef<number>(0);

  /* ── scroll detection ── */
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  /* ── close menus on route change ── */
  useEffect(() => {
    setMobileOpen(false);
    setOpenDropdown(null);
  }, [pathname]);

  /* ── body scroll lock ── */
  useEffect(() => {
    document.body.style.overflow = mobileOpen ? 'hidden' : '';
    return () => { document.body.style.overflow = ''; };
  }, [mobileOpen]);

  /* ── active section observer ── */
  useEffect(() => {
    const handleScrollSpy = () => {
      const sections = document.querySelectorAll('section[id]');
      let currentActive = 'hero';

      sections.forEach((section) => {
        const rect = section.getBoundingClientRect();
        if (rect.top <= 250) {
          currentActive = section.id;
        }
      });

      setActiveSection(currentActive);
    };

    window.addEventListener('scroll', handleScrollSpy, { passive: true });
    handleScrollSpy();

    return () => window.removeEventListener('scroll', handleScrollSpy);
  }, []);

  /* ── focus management ── */
  const drawerRef = useRef<HTMLElement>(null);
  const triggerRef = useRef<HTMLElement | null>(null);

  const openDrawer = (e: React.MouseEvent<HTMLButtonElement>) => {
    triggerRef.current = e.currentTarget;
    setMobileOpen(true);
  };

  const closeDrawer = () => {
    setMobileOpen(false);
    if (triggerRef.current) {
      triggerRef.current.focus();
    }
  };

  useEffect(() => {
    if (mobileOpen && drawerRef.current) {
      drawerRef.current.focus();
    }
  }, [mobileOpen]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (!mobileOpen) return;
      if (e.key === 'Escape') {
        e.preventDefault();
        closeDrawer();
      }
      if (e.key === 'Tab') {
        if (!drawerRef.current) return;
        const focusableElements = drawerRef.current.querySelectorAll<HTMLElement>(
          'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
        );
        const first = focusableElements[0];
        const last = focusableElements[focusableElements.length - 1];

        if (e.shiftKey) {
          if (document.activeElement === first) {
            e.preventDefault();
            last?.focus();
          }
        } else {
          if (document.activeElement === last) {
            e.preventDefault();
            first?.focus();
          }
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [mobileOpen]);

  /* ── close desktop dropdown on outside click or Escape ── */
  useEffect(() => {
    if (!openDropdown) return;
    const handleOutside = (e: MouseEvent) => {
      if (navRef.current && !navRef.current.contains(e.target as Node)) {
        setOpenDropdown(null);
      }
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpenDropdown(null);
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleEsc);
    };
  }, [openDropdown]);

  const isLinkActive = (href: string) => {
    if (href.startsWith('/#')) {
      return pathname === '/' && activeSection === href.replace('/#', '');
    }
    return pathname === href || pathname.startsWith(href + '/');
  };

  const isGroupActive = (group: NavDropdownGroup) => {
    const pathMatch = group.matchPrefixes.some(
      (prefix) => pathname === prefix || pathname.startsWith(prefix + '/')
    );
    const sectionMatch =
      pathname === '/' && Boolean(group.matchSections?.includes(activeSection));
    return pathMatch || sectionMatch;
  };

  const isKnowledgeActive = isLinkActive('/knowledge');

  return (
    <>
      {/* ────── Main sticky header ────── */}
      <header
        className={`${styles.header} ${scrolled ? styles.scrolled : styles.transparent}`}
        role="banner"
      >
        <div className={styles.inner}>

          {/* Logo */}
          <Link href="/#hero" className={styles.logo} aria-label="Vyankatesh Engineering — Home">
            <Image
              src="/logo.png"
              alt="Vyankatesh Engineering Logo"
              width={55}
              height={55}
              style={{ height: '48px', width: 'auto', objectFit: 'contain' }}
              priority
            />
            <div className={styles.logoWords}>
              <span className={styles.logoName}>Vyankatesh</span>
              <span className={styles.logoSub}>Engineering</span>
            </div>
          </Link>

          {/* Desktop nav */}
          <nav ref={navRef} aria-label="Primary navigation" className={styles.desktopNav}>
            <ul className={styles.navList} role="list">
              {NAV_DROPDOWNS.map((group) => {
                const active = isGroupActive(group);
                const isOpen = openDropdown === group.key;
                return (
                  <li
                    key={group.key}
                    className={styles.dropdownItem}
                    onMouseEnter={() => {
                      if (openDropdown !== group.key) {
                        hoverOpenTimeRef.current = Date.now();
                      }
                      setOpenDropdown(group.key);
                    }}
                    onMouseLeave={() => setOpenDropdown(null)}
                  >
                    <button
                      type="button"
                      className={`${styles.navLink} ${styles.dropdownTrigger} ${active ? styles.navActive : ''}`}
                      aria-haspopup="true"
                      aria-expanded={isOpen}
                      onClick={() => {
                        if (isOpen && Date.now() - hoverOpenTimeRef.current < 350) {
                          return;
                        }
                        setOpenDropdown(isOpen ? null : group.key);
                      }}
                    >
                      {group.label}
                      <ChevronDown
                        size={14}
                        style={{
                          transition: 'transform 200ms',
                          transform: isOpen ? 'rotate(180deg)' : 'rotate(0deg)',
                        }}
                        aria-hidden="true"
                      />
                      {active && (
                        <motion.span
                          className={styles.navIndicator}
                          layoutId="nav-indicator"
                          transition={{ type: 'spring', stiffness: 380, damping: 30 }}
                        />
                      )}
                    </button>

                    <AnimatePresence>
                      {isOpen && (
                        <motion.ul
                          role="menu"
                          aria-label={`${group.label} menu`}
                          initial={{ opacity: 0, y: -6 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0, y: -6 }}
                          transition={{ duration: 0.15 }}
                          className={styles.dropdownMenu}
                        >
                          {group.items.map(({ id, label, href }) => {
                            const itemActive = isLinkActive(href);
                            return (
                              <li key={id} role="none">
                                <Link
                                  href={href}
                                  role="menuitem"
                                  onClick={() => setOpenDropdown(null)}
                                  className={`${styles.dropdownLink} ${itemActive ? styles.dropdownLinkActive : ''}`}
                                >
                                  {label}
                                </Link>
                              </li>
                            );
                          })}
                        </motion.ul>
                      )}
                    </AnimatePresence>
                  </li>
                );
              })}

              {/* Direct Knowledge Hub link */}
              <li>
                <Link
                  href="/knowledge"
                  className={`${styles.navLink} ${isKnowledgeActive ? styles.navActive : ''}`}
                >
                  Knowledge Hub
                  {isKnowledgeActive && (
                    <motion.span
                      className={styles.navIndicator}
                      layoutId="nav-indicator"
                      transition={{ type: 'spring', stiffness: 380, damping: 30 }}
                    />
                  )}
                </Link>
              </li>
            </ul>
          </nav>

          {/* Desktop Single Primary CTA */}
          <div className={styles.navActions}>
            <Link href="/#contact" className="btn btn-primary btn-sm" id="nav-cta">
              Get a Quote
            </Link>
          </div>

          {/* Hamburger */}
          <button
            className={styles.hamburger}
            onClick={(e) => mobileOpen ? closeDrawer() : openDrawer(e)}
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileOpen}
            aria-controls="mobile-menu"
          >
            <AnimatePresence mode="wait" initial={false}>
              {mobileOpen ? (
                <motion.span key="close"
                  initial={{ rotate: -90, opacity: 0 }} animate={{ rotate: 0, opacity: 1 }}
                  exit={{ rotate: 90, opacity: 0 }} transition={{ duration: 0.18 }}>
                  <X size={21} strokeWidth={2} />
                </motion.span>
              ) : (
                <motion.span key="open"
                  initial={{ rotate: 90, opacity: 0 }} animate={{ rotate: 0, opacity: 1 }}
                  exit={{ rotate: -90, opacity: 0 }} transition={{ duration: 0.18 }}>
                  <Menu size={21} strokeWidth={2} />
                </motion.span>
              )}
            </AnimatePresence>
          </button>

        </div>
      </header>

      {/* ────── Mobile drawer ────── */}
      <AnimatePresence>
        {mobileOpen && (
          <>
            {/* Scrim */}
            <motion.div
              className={styles.scrim}
              aria-hidden="true"
              initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              transition={{ duration: 0.25 }}
              onClick={closeDrawer}
            />

            {/* Drawer panel */}
            <motion.nav
              ref={drawerRef as any}
              tabIndex={-1}
              id="mobile-menu"
              className={styles.drawer}
              role="dialog"
              aria-label="Mobile navigation"
              aria-modal="true"
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ type: 'tween', duration: 0.28, ease: [0.32, 0, 0.67, 0] }}
            >
              {/* Drawer header */}
              <div className={styles.drawerHead}>
                <Link href="/#hero" className={styles.logo} onClick={closeDrawer}>
                  <Image src="/logo.png" alt="Vyankatesh Engineering Logo" width={45} height={45} style={{ height: '36px', width: 'auto', objectFit: 'contain' }} />
                  <div className={styles.logoWords}>
                    <span className={styles.logoName} style={{ fontSize: '15px' }}>Vyankatesh</span>
                    <span className={styles.logoSub} style={{ fontSize: '8px' }}>Engineering</span>
                  </div>
                </Link>
                <button className={styles.hamburger} onClick={closeDrawer} aria-label="Close menu">
                  <X size={21} strokeWidth={2} />
                </button>
              </div>

              {/* Links */}
              <ul className={styles.drawerLinks} role="list">
                {NAV_DROPDOWNS.map((group, idx) => {
                  const groupActive = isGroupActive(group);
                  const isExpanded = mobileDropdown === group.key;
                  return (
                    <motion.li
                      key={group.key}
                      initial={{ opacity: 0, x: 24 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: 0.05 + idx * 0.04, duration: 0.28 }}
                    >
                      <button
                        type="button"
                        className={styles.drawerLink}
                        style={{
                          width: '100%',
                          background: 'none',
                          border: 'none',
                          cursor: 'pointer',
                          justifyContent: 'space-between',
                          fontWeight: groupActive ? 600 : 500,
                          color: groupActive ? 'var(--primary-600)' : 'var(--neutral-700)',
                        }}
                        aria-expanded={isExpanded}
                        onClick={() => setMobileDropdown(isExpanded ? null : group.key)}
                      >
                        <span style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                          {groupActive && <span className={styles.drawerDot} aria-hidden="true" />}
                          {group.label}
                        </span>
                        <ChevronDown
                          size={16}
                          style={{
                            transition: 'transform 200ms',
                            transform: isExpanded ? 'rotate(180deg)' : 'rotate(0deg)',
                            flexShrink: 0,
                          }}
                          aria-hidden="true"
                        />
                      </button>

                      <AnimatePresence>
                        {isExpanded && (
                          <motion.ul
                            initial={{ height: 0, opacity: 0 }}
                            animate={{ height: 'auto', opacity: 1 }}
                            exit={{ height: 0, opacity: 0 }}
                            transition={{ duration: 0.22 }}
                            style={{ overflow: 'hidden', listStyle: 'none', padding: 0 }}
                          >
                            {group.items.map(({ id, label, href }) => {
                              const itemActive = isLinkActive(href);
                              return (
                                <li key={id}>
                                  <Link
                                    href={href}
                                    className={`${styles.drawerLink} ${itemActive ? styles.drawerActive : ''}`}
                                    onClick={closeDrawer}
                                    style={{ paddingLeft: 'calc(var(--space-6) + 20px)', fontSize: '14px' }}
                                  >
                                    {itemActive && <span className={styles.drawerDot} aria-hidden="true" />}
                                    {label}
                                  </Link>
                                </li>
                              );
                            })}
                          </motion.ul>
                        )}
                      </AnimatePresence>
                    </motion.li>
                  );
                })}

                <motion.li
                  initial={{ opacity: 0, x: 24 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.17, duration: 0.28 }}
                >
                  <Link
                    href="/knowledge"
                    className={`${styles.drawerLink} ${isKnowledgeActive ? styles.drawerActive : ''}`}
                    onClick={closeDrawer}
                  >
                    {isKnowledgeActive && <span className={styles.drawerDot} aria-hidden="true" />}
                    Knowledge Hub
                  </Link>
                </motion.li>
              </ul>

              {/* Drawer footer */}
              <div className={styles.drawerFoot}>
                <Link href="/#contact" className="btn btn-primary w-full" onClick={closeDrawer}>
                  Get a Quote
                </Link>
                <a href={`mailto:${settings.contactEmail}`} className={styles.drawerPhone}>
                  <Mail size={14} />
                  {settings.contactEmail}
                </a>
              </div>
            </motion.nav>
          </>
        )}
      </AnimatePresence>
    </>
  );
}
