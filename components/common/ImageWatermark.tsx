'use client';

interface ImageWatermarkProps {
  /** 'card' for white/light product & gallery surfaces; 'lightbox' for dark modal overlays */
  variant?: 'card' | 'lightbox';
}

const LIGHT_TILE_SVG = encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" width="260" height="125" viewBox="0 0 260 125">
    <g transform="rotate(-24 130 62)">
      <path d="M18 52 C22 44, 30 48, 28 58 C24 62, 18 59, 18 52 Z" fill="rgba(225,29,72,0.18)"/>
      <path d="M27 57 C30 45, 38 42, 41 48 C37 51, 35 58, 29 64 Z" fill="rgba(37,99,235,0.18)"/>
      <text x="46" y="61" font-family="Arial, Helvetica, sans-serif" font-size="11" font-weight="700" letter-spacing="1.1" fill="rgba(15,23,42,0.13)" stroke="rgba(255,255,255,0.2)" stroke-width="0.6" paint-order="stroke">VYANKATESH ENGINEERING</text>
    </g>
  </svg>`
);

const DARK_TILE_SVG = encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" width="280" height="135" viewBox="0 0 280 135">
    <g transform="rotate(-24 140 67)">
      <path d="M18 57 C22 49, 30 53, 28 63 C24 67, 18 64, 18 57 Z" fill="rgba(244,63,94,0.22)"/>
      <path d="M27 62 C30 50, 38 47, 41 53 C37 56, 35 63, 29 69 Z" fill="rgba(59,130,246,0.22)"/>
      <text x="46" y="66" font-family="Arial, Helvetica, sans-serif" font-size="11.5" font-weight="700" letter-spacing="1.2" fill="rgba(255,255,255,0.16)" stroke="rgba(15,23,42,0.28)" stroke-width="0.6" paint-order="stroke">VYANKATESH ENGINEERING</text>
    </g>
  </svg>`
);

/**
 * Permanent Option 2 screenshot watermark overlay applied exclusively across
 * Products and Gallery images (works automatically for dynamic/DB/unlisted->relisted items).
 */
export default function ImageWatermark({ variant = 'card' }: ImageWatermarkProps) {
  const isDark = variant === 'lightbox';
  const tileUri = `url("data:image/svg+xml,${isDark ? DARK_TILE_SVG : LIGHT_TILE_SVG}")`;

  return (
    <div
      aria-hidden="true"
      data-ve-watermark="option2"
      style={{
        position: 'absolute',
        inset: 0,
        zIndex: 1,
        pointerEvents: 'none',
        userSelect: 'none',
        WebkitUserSelect: 'none',
        backgroundImage: tileUri,
        backgroundRepeat: 'repeat',
        backgroundSize: isDark ? '280px 135px' : '260px 125px',
      }}
    />
  );
}
