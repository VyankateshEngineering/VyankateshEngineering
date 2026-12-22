'use client';

import { useEffect, useRef, useState } from 'react';
import { usePathname } from 'next/navigation';
import InquiryPopupModal, { INQUIRY_SUBMITTED_EVENT } from './InquiryPopupModal';

const ACTIVE_THRESHOLD_MS = 120_000; // 2 minutes of active engagement
const IDLE_WINDOW_MS = 60_000; // Pause counting only if tab hidden or completely idle > 60s
const SESSION_DONE_KEY = 've_auto_inquiry_done';

export default function AutoInquiryPopup() {
  const pathname = usePathname() || '/';
  const [open, setOpen] = useState(false);
  const activeMsRef = useRef(0);
  const lastActivityRef = useRef(Date.now());
  const lastTickRef = useRef(Date.now());

  const isExcludedRoute =
    pathname.startsWith('/catalogue-print') ||
    pathname.startsWith('/ve-ops-') ||
    pathname.startsWith('/admin');

  useEffect(() => {
    if (isExcludedRoute || typeof window === 'undefined') return;
    if (window.sessionStorage.getItem(SESSION_DONE_KEY) === '1') return;

    const markDone = () => {
      try {
        window.sessionStorage.setItem(SESSION_DONE_KEY, '1');
      } catch {
        // Ignore storage errors in restricted browsing modes
      }
    };

    const onSubmitted = () => {
      markDone();
    };
    window.addEventListener(INQUIRY_SUBMITTED_EVENT, onSubmitted);

    let lastRecordedEvent = 0;
    const recordActivity = () => {
      const now = Date.now();
      if (now - lastRecordedEvent >= 1000) {
        lastRecordedEvent = now;
        lastActivityRef.current = now;
      }
    };

    const activityEvents: Array<keyof WindowEventMap> = [
      'pointerdown',
      'mousemove',
      'keydown',
      'scroll',
      'wheel',
      'touchstart',
      'focus',
    ];
    for (const evt of activityEvents) {
      window.addEventListener(evt, recordActivity, { passive: true });
    }

    const onVisibility = () => {
      lastTickRef.current = Date.now();
      if (document.visibilityState === 'visible') {
        lastActivityRef.current = Date.now();
      }
    };
    document.addEventListener('visibilitychange', onVisibility);

    const timer = window.setInterval(() => {
      if (window.sessionStorage.getItem(SESSION_DONE_KEY) === '1') {
        window.clearInterval(timer);
        return;
      }

      const now = Date.now();
      const delta = Math.min(now - lastTickRef.current, 2000);
      lastTickRef.current = now;

      const isVisible = document.visibilityState === 'visible';
      const isRecentlyActive = now - lastActivityRef.current <= IDLE_WINDOW_MS;

      if (isVisible && isRecentlyActive) {
        activeMsRef.current += delta;
      }

      if (activeMsRef.current >= ACTIVE_THRESHOLD_MS) {
        // Defer cleanly only if another blocking modal (catalogue gate, cookie modal, drawer, lightbox) is open
        if (!document.querySelector('[role="dialog"][aria-modal="true"]')) {
          markDone();
          setOpen(true);
          window.clearInterval(timer);
        }
      }
    }, 1000);

    return () => {
      window.clearInterval(timer);
      window.removeEventListener(INQUIRY_SUBMITTED_EVENT, onSubmitted);
      document.removeEventListener('visibilitychange', onVisibility);
      for (const evt of activityEvents) {
        window.removeEventListener(evt, recordActivity);
      }
    };
  }, [isExcludedRoute]);

  const handleClose = () => {
    try {
      window.sessionStorage.setItem(SESSION_DONE_KEY, '1');
    } catch {
      // Ignore storage error
    }
    setOpen(false);
  };

  if (isExcludedRoute) return null;

  return <InquiryPopupModal open={open} onClose={handleClose} mode="proactive" />;
}
