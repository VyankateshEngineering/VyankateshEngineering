/**
 * Applies Watermark Option 2 directly into uploaded Product and Gallery images
 * inside the browser canvas before sending to Supabase Storage, so newly added
 * images carry baked-in pixel watermarks even inside serverless Cloudflare Workers.
 */
export async function applyOption2WatermarkToFile(file: File): Promise<File> {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return file;
  }

  // Keep animated GIFs intact (covered by runtime ImageWatermark overlay)
  if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
    return file;
  }

  let objectUrl: string | null = null;
  try {
    objectUrl = URL.createObjectURL(file);
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('Image decode failed'));
      el.src = objectUrl!;
    });

    const maxDim = 1600;
    const srcW = img.naturalWidth || img.width;
    const srcH = img.naturalHeight || img.height;
    if (!srcW || !srcH) return file;

    const ratio = srcW > maxDim ? maxDim / srcW : 1;
    const w = Math.max(1, Math.round(srcW * ratio));
    const h = Math.max(1, Math.round(srcH * ratio));

    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');
    if (!ctx) return file;

    ctx.drawImage(img, 0, 0, w, h);

    // Load brand emblem cleanly (non-fatal if unavailable)
    let logoImg: HTMLImageElement | null = null;
    try {
      logoImg = await new Promise<HTMLImageElement>((resolve, reject) => {
        const l = new Image();
        l.onload = () => resolve(l);
        l.onerror = () => reject(new Error('Logo load failed'));
        l.src = '/logo.png';
      });
    } catch {
      logoImg = null;
    }

    // Build repeating rotated Option 2 watermark pattern matching sharp output
    const scale = Math.max(0.6, Math.min(1.3, w / 640));
    const tileCanvas = document.createElement('canvas');
    const tileW = Math.round(280 * scale);
    const tileH = Math.round(135 * scale);
    tileCanvas.width = tileW;
    tileCanvas.height = tileH;
    const tCtx = tileCanvas.getContext('2d');
    if (tCtx) {
      tCtx.save();
      tCtx.translate(tileW / 2, tileH / 2);
      tCtx.rotate((-24 * Math.PI) / 180);
      tCtx.translate(-tileW / 2, -tileH / 2);

      const fontSize = Math.max(9, Math.round(11.5 * scale));
      const logoSize = Math.max(12, Math.round(16 * scale));
      if (logoImg) {
        tCtx.globalAlpha = 0.22;
        tCtx.drawImage(logoImg, Math.round(14 * scale), Math.round(50 * scale), logoSize, logoSize);
      }

      tCtx.globalAlpha = 1;
      tCtx.font = `700 ${fontSize}px Arial, Helvetica, sans-serif`;
      tCtx.strokeStyle = 'rgba(255, 255, 255, 0.22)';
      tCtx.lineWidth = 1.2;
      tCtx.strokeText('VYANKATESH ENGINEERING', Math.round(35 * scale), Math.round(62 * scale));
      tCtx.fillStyle = 'rgba(15, 23, 42, 0.16)';
      tCtx.fillText('VYANKATESH ENGINEERING', Math.round(35 * scale), Math.round(62 * scale));
      tCtx.restore();

      const pattern = ctx.createPattern(tileCanvas, 'repeat');
      if (pattern) {
        ctx.fillStyle = pattern;
        ctx.fillRect(0, 0, w, h);
      }
    }

    const outMime = file.type === 'image/png' ? 'image/webp' : file.type;
    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, outMime, 0.86)
    );
    if (!blob || blob.size > 5 * 1024 * 1024) {
      return file;
    }

    const ext = outMime === 'image/webp' ? 'webp' : outMime === 'image/png' ? 'png' : 'jpg';
    const baseName = file.name.replace(/\.[^.]+$/, '');
    return new File([blob], `${baseName}.${ext}`, { type: outMime });
  } catch {
    return file;
  } finally {
    if (objectUrl) URL.revokeObjectURL(objectUrl);
  }
}
