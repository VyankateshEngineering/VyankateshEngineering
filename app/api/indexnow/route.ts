import { NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/security/adminAuth';
import { notifyIndexNow, INDEXNOW_HOST, INDEXNOW_KEY_LOCATION } from '@/lib/indexnow';
import sitemap from '@/app/sitemap';

export async function POST(req: Request) {
  try {
    await requireAdmin();
  } catch {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    let customUrls: string[] | null = null;
    try {
      const body = await req.json();
      if (Array.isArray(body?.urls)) {
        customUrls = body.urls.filter((u: unknown): u is string => typeof u === 'string');
      }
    } catch {
      // Optional JSON body; fall back to full sitemap URLs
    }

    const urls =
      customUrls && customUrls.length > 0
        ? customUrls
        : (await sitemap()).map((entry) => entry.url);

    const result = await notifyIndexNow(urls, { force: true });
    return NextResponse.json(
      {
        host: INDEXNOW_HOST,
        keyLocation: INDEXNOW_KEY_LOCATION,
        ...result,
      },
      { status: result.submitted ? 200 : 502 }
    );
  } catch (err: unknown) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'IndexNow submission failed' },
      { status: 500 }
    );
  }
}
