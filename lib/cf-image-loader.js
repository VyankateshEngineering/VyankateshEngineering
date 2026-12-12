import optManifest from './cf-opt-manifest.json';

const OPTIMIZED_PATHS = new Set(optManifest);

export default function cloudflareImageLoader({ src, width }) {
  if (!src) return src;

  if (/^(https?:|data:|blob:)/i.test(src)) {
    return src;
  }

  const normalized = src.startsWith('/') ? src : `/${src}`;
  const cleanPath = normalized.split('?')[0];

  if (!OPTIMIZED_PATHS.has(cleanPath)) {
    return src;
  }

  const lastDot = cleanPath.lastIndexOf('.');
  const withoutExt = lastDot > 0 ? cleanPath.slice(0, lastDot) : cleanPath;
  const tier = width <= 400 ? 'sm' : width <= 640 ? 'md' : 'lg';

  return `/_opt/${tier}${withoutExt}.webp`;
}
