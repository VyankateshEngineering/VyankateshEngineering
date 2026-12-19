'use client';

import { openCookiePreferences } from '@/components/common/CookieConsent';
import { SlidersHorizontal } from 'lucide-react';

export default function CookiePreferencesButton() {
  return (
    <button
      type="button"
      onClick={openCookiePreferences}
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: '8px',
        background: 'var(--primary-500)',
        color: '#ffffff',
        border: 'none',
        borderRadius: '8px',
        padding: '10px 18px',
        fontSize: '0.9rem',
        fontWeight: 600,
        cursor: 'pointer',
      }}
    >
      <SlidersHorizontal size={16} />
      Manage Cookie Preferences
    </button>
  );
}
