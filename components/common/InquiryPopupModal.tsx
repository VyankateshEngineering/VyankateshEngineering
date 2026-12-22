'use client';

import { useEffect, useId, useState } from 'react';
import { createPortal } from 'react-dom';
import Link from 'next/link';
import { CheckCircle2, Download, Loader2, Lock, MessageSquare, Send, X } from 'lucide-react';
import { getRecaptchaToken, loadRecaptchaScript } from '@/lib/client/recaptcha';
import styles from './CatalogueGateModal.module.css';

export const INQUIRY_SUBMITTED_EVENT = 've:inquiry-submitted';

export interface InquiryPopupModalProps {
  open: boolean;
  onClose: () => void;
  mode: 'catalogue' | 'proactive';
  defaultRequirement?: string;
}

function openCataloguePdf(): void {
  if (typeof window === 'undefined') return;
  window.open('/api/catalogue/download', '_blank', 'noopener,noreferrer');
}

export default function InquiryPopupModal({
  open,
  onClose,
  mode,
  defaultRequirement = '',
}: InquiryPopupModalProps) {
  const [mounted, setMounted] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const uid = useId();
  const siteKey = process.env.NEXT_PUBLIC_RECAPTCHA_SITE_KEY;

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!open) {
      setSubmitted(false);
      setErrorMsg(null);
      return;
    }

    loadRecaptchaScript(siteKey);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);

    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [open, onClose, siteKey]);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setSubmitting(true);
    setErrorMsg(null);

    const form = e.currentTarget;
    const fd = new FormData(form);

    try {
      const token = await getRecaptchaToken(siteKey, 'submit_inquiry');
      if (!token) {
        setErrorMsg(
          'Security verification (Google reCAPTCHA) could not load. Please disable any script blocker or try again.'
        );
        setSubmitting(false);
        return;
      }
      fd.set('captchaToken', token);

      const res = await fetch('/api/inquiries', {
        method: 'POST',
        body: fd,
      });

      if (res.ok) {
        setSubmitted(true);
        form.reset();
        window.dispatchEvent(new CustomEvent(INQUIRY_SUBMITTED_EVENT));
        if (mode === 'catalogue') {
          openCataloguePdf();
        }
      } else {
        const data = await res.json().catch(() => null);
        if (data?.details && typeof data.details === 'object') {
          const msgs = Object.entries(data.details)
            .filter(([k]) => k !== '_errors')
            .map(([k, v]) => (typeof v === 'string' ? `${k}: ${v}` : null))
            .filter(Boolean)
            .join(' | ');
          setErrorMsg(msgs || data.error || 'Please check the form fields.');
        } else {
          setErrorMsg(data?.error || 'Could not submit inquiry. Please try again.');
        }
      }
    } catch {
      setErrorMsg('Network error. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  if (!mounted || !open) return null;

  const isCatalogue = mode === 'catalogue';
  const titleId = `${uid}-title`;
  const websiteId = `${uid}-website`;
  const nameId = `${uid}-name`;
  const companyId = `${uid}-company`;
  const emailId = `${uid}-email`;
  const reqId = `${uid}-req`;
  const msgId = `${uid}-msg`;

  return createPortal(
    <div
      className={styles.backdrop}
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby={titleId}
    >
      <div className={styles.modal} onClick={(e) => e.stopPropagation()}>
        <div className={styles.modalHeader}>
          <div className={styles.headerText}>
            <div className={styles.badge}>
              {isCatalogue ? (
                <>
                  <Lock size={11} aria-hidden="true" /> Inquiry Required for PDF Download
                </>
              ) : (
                <>
                  <MessageSquare size={11} aria-hidden="true" /> Request Technical Quote
                </>
              )}
            </div>
            <h2 id={titleId} className={styles.title}>
              {isCatalogue ? 'Request & Download Product Catalogue' : 'Send Your Tooling Requirement'}
            </h2>
            <p className={styles.subtitle}>
              {isCatalogue
                ? 'Enter your requirement details below to unlock and view the Vyankatesh Engineering Tooling Catalogue PDF.'
                : 'Share your part drawing or die casting requirement with our engineering team for a fast quote.'}
            </p>
          </div>
          <button
            type="button"
            className={styles.closeBtn}
            onClick={onClose}
            aria-label={isCatalogue ? 'Close catalogue request dialog' : 'Exit inquiry dialog'}
          >
            <X size={18} />
          </button>
        </div>

        <div className={styles.body}>
          {submitted ? (
            <div className={styles.successBox}>
              <CheckCircle2 size={44} className={styles.successIcon} />
              <h3 className={styles.successTitle}>
                {isCatalogue ? 'Inquiry Sent — Catalogue Unlocked!' : 'Inquiry Sent Successfully!'}
              </h3>
              <p className={styles.successDesc}>
                {isCatalogue
                  ? 'Thank you! Our team has received your inquiry. Use the button below to open or save the Vyankatesh Engineering Catalogue PDF directly.'
                  : 'Thank you for reaching out. Our engineering team will review your requirement and respond promptly.'}
              </p>
              {isCatalogue ? (
                <>
                  <a
                    href="/api/catalogue/download"
                    target="_blank"
                    rel="noopener noreferrer"
                    className={`btn btn-primary ${styles.submitBtn}`}
                  >
                    <Download size={18} /> Open Catalogue PDF Now
                  </a>
                  <a
                    href="/api/catalogue/download?download=1"
                    download="Vyankatesh-Engineering-Catalogue-v1.0.pdf"
                    className={styles.saveCopyLink}
                  >
                    Or save a copy to your device (.pdf)
                  </a>
                </>
              ) : (
                <button type="button" onClick={onClose} className={`btn btn-primary ${styles.submitBtn}`}>
                  Close Window
                </button>
              )}
            </div>
          ) : (
            <form className={styles.form} onSubmit={handleSubmit}>
              {errorMsg && (
                <div role="alert" className={styles.error}>
                  {errorMsg}
                </div>
              )}

              {/* Honeypot field */}
              <div
                style={{
                  position: 'absolute',
                  left: '-9999px',
                  width: '1px',
                  height: '1px',
                  overflow: 'hidden',
                }}
                aria-hidden="true"
              >
                <label htmlFor={websiteId}>Website</label>
                <input type="text" id={websiteId} name="website" tabIndex={-1} autoComplete="off" />
              </div>

              <div className={styles.row}>
                <div className={styles.field}>
                  <label htmlFor={nameId}>Full Name *</label>
                  <input
                    id={nameId}
                    name="name"
                    type="text"
                    required
                    minLength={2}
                    placeholder="Rajesh Kulkarni"
                    className={styles.control}
                    disabled={submitting}
                  />
                </div>
                <div className={styles.field}>
                  <label htmlFor={companyId}>Company Name</label>
                  <input
                    id={companyId}
                    name="companyName"
                    type="text"
                    placeholder="Auto Castings Pvt. Ltd."
                    className={styles.control}
                    disabled={submitting}
                  />
                </div>
              </div>

              <div className={styles.row}>
                <div className={styles.field}>
                  <label htmlFor={emailId}>Business Email *</label>
                  <input
                    id={emailId}
                    name="email"
                    type="email"
                    required
                    placeholder="engineering@company.com"
                    className={styles.control}
                    disabled={submitting}
                  />
                </div>
                <div className={styles.field}>
                  <label htmlFor={reqId}>Product Requirement *</label>
                  <select
                    id={reqId}
                    name="requirement"
                    required
                    defaultValue={defaultRequirement}
                    className={`${styles.control} ${styles.selectControl}`}
                    disabled={submitting}
                  >
                    <option value="">Select category</option>
                    <option value="core-pins">Core Pins &amp; Jet Cool Pins</option>
                    <option value="gdc-inserts">Profile &amp; GDC Inserts</option>
                    <option value="lpdc-inserts">HPDC / LPDC Dies &amp; Inserts</option>
                    <option value="sprue-bush">Shot Sleeves &amp; Sprue Bushes</option>
                    <option value="other">Complete Tooling / Cooling Systems</option>
                  </select>
                </div>
              </div>

              <div className={styles.field}>
                <label htmlFor={msgId}>Requirements / Tooling Application *</label>
                <textarea
                  id={msgId}
                  name="message"
                  rows={2}
                  required
                  minLength={10}
                  placeholder="Specify core pin / insert dimensions, steel grade (DIN 1.2344 / H-13), quantity, or application details..."
                  className={`${styles.control} ${styles.textareaControl}`}
                  disabled={submitting}
                />
              </div>

              <label className={styles.consent}>
                <input
                  type="checkbox"
                  name="privacyConsent"
                  required
                  disabled={submitting}
                  className={styles.checkbox}
                />
                <span>
                  I agree to the <Link href="/privacy-policy">Privacy Policy</Link> and{' '}
                  <Link href="/terms-of-service">Terms of Service</Link> to receive support. *
                </span>
              </label>

              <div className={styles.footerActions}>
                <div className={styles.actionRow}>
                  <button type="submit" disabled={submitting} className={`btn btn-primary ${styles.submitBtn}`}>
                    {submitting ? (
                      <>
                        <Loader2 className="animate-spin" size={18} />
                        <span>{isCatalogue ? 'Submitting & Unlocking...' : 'Sending Inquiry...'}</span>
                      </>
                    ) : isCatalogue ? (
                      <>
                        <Download size={18} />
                        <span>Submit Inquiry &amp; Download Catalogue</span>
                      </>
                    ) : (
                      <>
                        <Send size={17} />
                        <span>Submit Inquiry</span>
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={onClose}
                    disabled={submitting}
                    className={styles.exitBtn}
                  >
                    Exit
                  </button>
                </div>
                <p className={styles.legalNote}>
                  Protected by Google reCAPTCHA —{' '}
                  <a href="https://policies.google.com/privacy" target="_blank" rel="noopener noreferrer">
                    Privacy
                  </a>{' '}
                  &amp;{' '}
                  <a href="https://policies.google.com/terms" target="_blank" rel="noopener noreferrer">
                    Terms
                  </a>{' '}
                  apply.
                </p>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>,
    document.body
  );
}
