import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';

const PUBLIC_DIR = path.join(process.cwd(), 'public');
const OPT_DIR = path.join(PUBLIC_DIR, '_opt');
const MANIFEST_PATH = path.join(process.cwd(), 'lib', 'cf-opt-manifest.json');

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

  for (const srcPath of files) {
    const relFromPublic = '/' + path.relative(PUBLIC_DIR, srcPath).replace(/\\/g, '/');
    if (SKIP_EXACT.has(relFromPublic)) continue;

    const srcStat = fs.statSync(srcPath);
    sourceBytes += srcStat.size;

    const parsed = path.posix.parse(relFromPublic);
    const webpRelNoExt = parsed.dir === '/'
      ? parsed.name
      : `${parsed.dir.slice(1)}/${parsed.name}`;

    for (const tier of TIERS) {
      const outPath = path.join(OPT_DIR, tier.name, `${webpRelNoExt}.webp`);
      fs.mkdirSync(path.dirname(outPath), { recursive: true });
      await sharp(srcPath)
        .rotate()
        .resize({
          width: tier.maxWidth,
          withoutEnlargement: true,
        })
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
