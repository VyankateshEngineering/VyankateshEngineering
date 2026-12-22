'use client';

import { useEffect, useRef, useState } from 'react';
import { usePathname } from 'next/navigation';

/**
 * Prevents casual right-click saving, drag-and-drop copying, image selection,
 * and Ctrl/Cmd+S page archiving on public pages while keeping form inputs,
 * text selection, keyboard accessibility, and `/catalogue-print` usable.
 */
export default function ImageProtection() {
  const pathname = usePathname();
  const [notice, setNotice] = useState(false);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const showNotice = () => {
    setNotice(true);
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => setNotice(false), 2400);
  };

  useEffect(() => {
    if (pathname?.startsWith('/catalogue-print')) return;

    const markAllImagesNonDraggable = () => {
      document.querySelectorAll<HTMLImageElement>('.ve-public-shell img').forEach((img) => {
        if (img.draggable !== false) img.draggable = false;
        if (img.getAttribute('draggable') !== 'false') {
          img.setAttribute('draggable', 'false');
        }
      });
    };

    markAllImagesNonDraggable();
    const observer = new MutationObserver(() => markAllImagesNonDraggable());
    observer.observe(document.body, { childList: true, subtree: true });

    const isProtectedPoint = (x: number, y: number, target: EventTarget | null): boolean => {
      if (target instanceof Element) {
        const tag = target.tagName.toUpperCase();
        if (tag === 'IMG' || tag === 'PICTURE') return true;
        if (target.closest('[data-protected-image="true"]')) return true;
      }

      // Note: CSS `pointer-events: none` on `<img>` causes `elementsFromPoint` to skip `<img>`
      // by design, so we also test visible image bounding boxes directly under (x, y).
      if (x > 0 || y > 0) {
        const mediaNodes = document.querySelectorAll<HTMLElement>('.ve-public-shell img, .ve-public-shell picture');
        for (const el of mediaNodes) {
          const rect = el.getBoundingClientRect();
          if (
            rect.width > 0 &&
            rect.height > 0 &&
            x >= rect.left &&
            x <= rect.right &&
            y >= rect.top &&
            y <= rect.bottom
          ) {
            return true;
          }
        }
      }
      return false;
    };

    const handleContextMenu = (e: MouseEvent) => {
      if (isProtectedPoint(e.clientX, e.clientY, e.target)) {
        e.preventDefault();
        showNotice();
      }
    };

    const handleDragStart = (e: DragEvent) => {
      const target = e.target;
      if (
        target instanceof HTMLElement &&
        (target.tagName === 'IMG' ||
          target.tagName === 'PICTURE' ||
          Boolean(target.closest('[data-protected-image="true"]')) ||
          isProtectedPoint(e.clientX, e.clientY, target))
      ) {
        e.preventDefault();
      }
    };

    const handleCopy = (e: ClipboardEvent) => {
      const target = e.target;
      if (target instanceof HTMLInputElement || target instanceof HTMLTextAreaElement) return;
      try {
        const sel = window.getSelection();
        if (!sel || sel.rangeCount === 0) return;
        const range = sel.getRangeAt(0);
        const fragment = range.cloneContents();
        if (fragment.querySelector('img, picture')) {
          e.preventDefault();
          showNotice();
        }
      } catch {
        // Ignore selection errors in constrained mobile WebViews
      }
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      const mod = e.ctrlKey || e.metaKey;
      const key = e.key.toLowerCase();
      if (mod && key === 's') {
        e.preventDefault();
        showNotice();
      }
    };

    document.addEventListener('contextmenu', handleContextMenu, true);
    document.addEventListener('dragstart', handleDragStart, true);
    document.addEventListener('copy', handleCopy, true);
    document.addEventListener('keydown', handleKeyDown, true);

    return () => {
      observer.disconnect();
      document.removeEventListener('contextmenu', handleContextMenu, true);
      document.removeEventListener('dragstart', handleDragStart, true);
      document.removeEventListener('copy', handleCopy, true);
      document.removeEventListener('keydown', handleKeyDown, true);
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, [pathname]);

  if (!notice) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      style={{
        position: 'fixed',
        bottom: '22px',
        left: '50%',
        transform: 'translateX(-50%)',
        zIndex: 99999,
        background: 'rgba(11, 15, 25, 0.94)',
        color: '#f8fafc',
        border: '1px solid rgba(245, 138, 0, 0.45)',
        borderRadius: '10px',
        padding: '10px 16px',
        fontSize: '0.82rem',
        fontWeight: 600,
        boxShadow: '0 12px 30px rgba(0,0,0,0.35)',
        pointerEvents: 'none',
        maxWidth: '90vw',
        textAlign: 'center',
      }}
    >
      Product &amp; facility images are protected by Vyankatesh Engineering.
    </div>
  );
}
