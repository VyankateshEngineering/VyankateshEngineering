import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';

const PUBLIC_DIR = path.join(process.cwd(), 'public');
const OPT_DIR = path.join(PUBLIC_DIR, '_opt');
const MANIFEST_PATH = path.join(process.cwd(), 'lib', 'cf-opt-manifest.json');
const LOGO_PATH = path.join(PUBLIC_DIR, 'logo.png');

const SKIP_EXACT = new Set([
  '/icon.png',
  '/apple-icon.png',
  '/og-image.jpg',
  '/favicon.ico',
]);

const TIERS = [
  { name: 'sm', maxWidth: 400, quality: 78 },
  { name: 'md', maxWidth: 640, quality: 80 },
  { name: 'lg', maxWidth: 1280, quality: 82 },
];

/**
 * Watermark Option 2 applies ONLY to `/products/` and `/gallery/` images.
 * Facilities, Hero, Customers, Company, Logos, and Catalogue scans remain clean.
 */
function shouldBakeWatermark(relFromPublic) {
  return relFromPublic.startsWith('/products/') || relFromPublic.startsWith('/gallery/');
}

function buildWatermarkTileSvg(width, height, logoDataUri) {
  const safeW = Math.max(1, Math.floor(width));
  const safeH = Math.max(1, Math.floor(height));
  // Scale tile proportionally to image width so density looks uniform across sm/md/lg
  const scale = Math.max(0.55, Math.min(1.25, safeW / 640));
  const tileW = Math.round(280 * scale);
  const tileH = Math.round(135 * scale);
  const fontSize = Math.max(9, Math.round(11.5 * scale));
  const logoSize = Math.max(12, Math.round(16 * scale));
  const iconX = Math.round(14 * scale);
  const iconY = Math.round(50 * scale);
  const textX = Math.round(35 * scale);
  const textY = Math.round(62 * scale);

  return Buffer.from(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${safeW}" height="${safeH}" viewBox="0 0 ${safeW} ${safeH}">
  <defs>
    <pattern id="veWm" width="${tileW}" height="${tileH}" patternUnits="userSpaceOnUse" patternTransform="rotate(-24)">
      ${logoDataUri ? `<image href="${logoDataUri}" x="${iconX}" y="${iconY}" width="${logoSize}" height="${logoSize}" opacity="0.22" />` : ''}
      <text x="${textX}" y="${textY}" font-family="Arial, Helvetica, sans-serif" font-size="${fontSize}" font-weight="700" letter-spacing="1.2" fill="rgba(15,23,42,0.16)" stroke="rgba(255,255,255,0.22)" stroke-width="0.6" paint-order="stroke">VYANKATESH ENGINEERING</text>
    </pattern>
  </defs>
  <rect width="${safeW}" height="${safeH}" fill="url(#veWm)" />
</svg>`,
    'utf8'
  );
}

function walk(dir) {
  const out = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.name === '_opt') continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      out.push(...walk(full));
    } else if (/\.(png|jpe?g|jfif|webp)$/i.test(entry.name)) {
      out.push(full);
    }
  }
  return out;
}

async function main() {
  fs.rmSync(OPT_DIR, { recursive: true, force: true });
  const files = walk(PUBLIC_DIR);
  const manifest = [];
  let sourceBytes = 0;
  let webpBytes = 0;
  let watermarkedCount = 0;

  let logoDataUri = '';
  if (fs.existsSync(LOGO_PATH)) {
    const logoPng = await sharp(LOGO_PATH)
      .resize(28, 28, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } })
      .png()
      .toBuffer();
    logoDataUri = `data:image/png;base64,${logoPng.toString('base64')}`;
  }

  for (const srcPath of files) {
    const relFromPublic = '/' + path.relative(PUBLIC_DIR, srcPath).replace(/\\/g, '/');
    if (SKIP_EXACT.has(relFromPublic)) continue;

    const srcStat = fs.statSync(srcPath);
    sourceBytes += srcStat.size;

    const parsed = path.posix.parse(relFromPublic);
    const webpRelNoExt = parsed.dir === '/'
      ? parsed.name
      : `${parsed.dir.slice(1)}/${parsed.name}`;

    const bakeWatermark = shouldBakeWatermark(relFromPublic);
    if (bakeWatermark) watermarkedCount += 1;

    for (const tier of TIERS) {
      const outPath = path.join(OPT_DIR, tier.name, `${webpRelNoExt}.webp`);
      fs.mkdirSync(path.dirname(outPath), { recursive: true });

      const resizedBuf = await sharp(srcPath)
        .rotate()
        .resize({
          width: tier.maxWidth,
          withoutEnlargement: true,
        })
        .toBuffer({ resolveWithObject: true });

      let pipeline = sharp(resizedBuf.data);
      if (bakeWatermark) {
        const wmSvg = buildWatermarkTileSvg(
          resizedBuf.info.width,
          resizedBuf.info.height,
          logoDataUri
        );
        pipeline = pipeline.composite([{ input: wmSvg, blend: 'over' }]);
      }

      await pipeline
        .webp({ quality: tier.quality, effort: 6 })
        .toFile(outPath);

      webpBytes += fs.statSync(outPath).size;
    }

    manifest.push(relFromPublic);
  }

  manifest.sort();
  fs.writeFileSync(MANIFEST_PATH, JSON.stringify(manifest, null, 2) + '\n');

  console.log(
    JSON.stringify(
      {
        processedImages: manifest.length,
        watermarkedProductAndGalleryImages: watermarkedCount,
        generatedWebpFiles: manifest.length * TIERS.length,
        originalMB: Number((sourceBytes / (1024 * 1024)).toFixed(2)),
        allThreeWebpTiersMB: Number((webpBytes / (1024 * 1024)).toFixed(2)),
      },
      null,
      2
    )
  );
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
