'use client';

import { useEffect, useState } from 'react';
import { GoogleAnalytics } from '@next/third-parties/google';
import Script from 'next/script';
import {
  CONSENT_UPDATED_EVENT,
  readStoredConsent,
  type CookiePreferences,
} from './CookieConsent';

interface Props {
  gaId?: string;
  clarityId?: string;
}

export default function ConsentAwareAnalytics({ gaId, clarityId }: Props) {
  const [allowed, setAllowed] = useState(false);

  useEffect(() => {
    const stored = readStoredConsent();
    if (stored?.analytics) {
      setAllowed(true);
    }

    const onChange = (e: Event) => {
      const detail = (e as CustomEvent<CookiePreferences>).detail;
      setAllowed(Boolean(detail?.analytics));
    };

    window.addEventListener(CONSENT_UPDATED_EVENT, onChange);
    return () => window.removeEventListener(CONSENT_UPDATED_EVENT, onChange);
  }, []);

  if (!allowed) return null;

  const safeGaId = (gaId || '').replace(/[^a-zA-Z0-9_-]/g, '');
  const safeClarityId = (clarityId || '').replace(/[^a-zA-Z0-9_-]/g, '');

  return (
    <>
      {safeGaId && <GoogleAnalytics gaId={safeGaId} />}
      {safeClarityId && (
        <Script
          id="ms-clarity"
          strategy="afterInteractive"
          dangerouslySetInnerHTML={{
            __html: `(function(c,l,a,r,i,t,y){c[a]=c[a]||function(){(c[a].q=c[a].q||[]).push(arguments)};t=l.createElement(r);t.async=1;t.src="https://www.clarity.ms/tag/"+i;y=l.getElementsByTagName(r)[0];y.parentNode.insertBefore(t,y);})(window, document, "clarity", "script", "${safeClarityId}");`,
          }}
        />
      )}
    </>
  );
}
