'use client';

import { openCookiePreferences } from '@/components/common/CookieConsent';

export default function FooterCookieTrigger({ className }: { className?: string }) {
  return (
    <button
      type="button"
      onClick={openCookiePreferences}
      className={className}
      style={{
        background: 'none',
        border: 'none',
        padding: 0,
        cursor: 'pointer',
        fontSize: 'var(--text-xs)',
        fontFamily: 'inherit',
      }}
    >
      Cookie Settings
    </button>
  );
}
