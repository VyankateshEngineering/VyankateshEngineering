'use client';

import { useState, type CSSProperties } from 'react';
import { FileDown } from 'lucide-react';
import InquiryPopupModal from './InquiryPopupModal';

interface CatalogueDownloadButtonProps {
  label?: string;
  className?: string;
  style?: CSSProperties;
  iconSize?: number;
  variant?: 'primary' | 'outline' | 'white' | 'outlineWhite' | 'footerLink';
  size?: 'sm' | 'md' | 'lg' | 'xl';
  defaultRequirement?: string;
}

function getButtonClasses(
  variant: CatalogueDownloadButtonProps['variant'],
  size: CatalogueDownloadButtonProps['size'],
  extraClass?: string
): string {
  if (variant === 'footerLink') {
    return extraClass || '';
  }
  const vClass =
    variant === 'white'
      ? 'btn-white'
      : variant === 'outline' || variant === 'outlineWhite'
      ? 'btn-outline'
      : 'btn-primary';
  const sClass = size ? `btn-${size}` : 'btn-lg';
  const outlineWhiteClass =
    variant === 'outlineWhite' ? 'border-white text-white hover:bg-white/10' : '';
  return ['btn', vClass, sClass, outlineWhiteClass, extraClass].filter(Boolean).join(' ');
}

export default function CatalogueDownloadButton({
  label = 'Download Catalogue',
  className = '',
  style,
  iconSize = 18,
  variant = 'outlineWhite',
  size = 'lg',
  defaultRequirement = '',
}: CatalogueDownloadButtonProps) {
  const [modalOpen, setModalOpen] = useState(false);
  const classes = getButtonClasses(variant, size, className);

  return (
    <>
      <button
        type="button"
        onClick={() => setModalOpen(true)}
        className={classes}
        style={
          variant === 'footerLink'
            ? { background: 'none', border: 'none', padding: 0, cursor: 'pointer', ...style }
            : { display: 'inline-flex', alignItems: 'center', gap: '8px', cursor: 'pointer', ...style }
        }
        data-catalogue-gate="locked"
      >
        <FileDown size={iconSize} aria-hidden="true" />
        <span>{label}</span>
      </button>

      <InquiryPopupModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        mode="catalogue"
        defaultRequirement={defaultRequirement}
      />
    </>
  );
}
