import { NextRequest, NextResponse } from 'next/server';
import { getCloudflareContext } from '@opennextjs/cloudflare';
import {
  CATALOGUE_COOKIE_NAME,
  CATALOGUE_PDF_PATH,
  verifyCatalogueUnlockToken,
} from '@/lib/security/catalogueGate';

export async function GET(req: NextRequest) {
  const token = req.cookies.get(CATALOGUE_COOKIE_NAME)?.value;
  const unlocked = await verifyCatalogueUnlockToken(token);

  if (!unlocked) {
    const accept = req.headers.get('accept') || '';
    if (accept.includes('application/json')) {
      return NextResponse.json(
        { error: 'Please submit an inquiry first to download the product catalogue.' },
        { status: 403, headers: { 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex, nofollow' } }
      );
    }
    const gateUrl = new URL('/catalogue?unlock=1#unlock-catalogue', req.url);
    return NextResponse.redirect(gateUrl, 302);
  }

  const forceAttachment = req.nextUrl.searchParams.get('download') === '1';
  const disposition = `${forceAttachment ? 'attachment' : 'inline'}; filename="Vyankatesh-Engineering-Catalogue-v1.0.pdf"`;

  try {
    // 1. Cloudflare Workers runtime: read directly from ASSETS static binding
    try {
      const ctx = await getCloudflareContext({ async: true });
      if (ctx?.env?.ASSETS) {
        const assetUrl = new URL(CATALOGUE_PDF_PATH, req.url);
        const assetRes = await ctx.env.ASSETS.fetch(new Request(assetUrl));
        if (assetRes.ok && assetRes.body) {
          return new NextResponse(assetRes.body, {
            status: 200,
            headers: {
              'Content-Type': 'application/pdf',
              'Content-Disposition': disposition,
              'Cache-Control': 'no-store, no-cache, must-revalidate, private',
              'X-Robots-Tag': 'noindex, nofollow',
            },
          });
        }
      }
    } catch {
      // Not running inside Cloudflare runtime (local Node dev/start) -> use filesystem below
    }

    // 2. Local Node dev/start fallback: read from public/Vyankatesh-Engineering-Catalogue-v1.0.pdf
    const fs = await import('node:fs/promises');
    const path = await import('node:path');
    const pdfPath = path.join(process.cwd(), 'public', 'Vyankatesh-Engineering-Catalogue-v1.0.pdf');
    const fileBuf = await fs.readFile(pdfPath);

    return new NextResponse(new Uint8Array(fileBuf), {
      status: 200,
      headers: {
        'Content-Type': 'application/pdf',
        'Content-Disposition': disposition,
        'Content-Length': String(fileBuf.byteLength),
        'Cache-Control': 'no-store, no-cache, must-revalidate, private',
        'X-Robots-Tag': 'noindex, nofollow',
      },
    });
  } catch (err) {
    console.error('[CatalogueDownload] Error serving gated PDF:', err);
    return NextResponse.json(
      { error: 'Unable to load catalogue PDF right now.' },
      { status: 500, headers: { 'Cache-Control': 'no-store' } }
    );
  }
}
