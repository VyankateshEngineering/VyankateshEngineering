import { NextRequest, NextResponse } from 'next/server';
import {
  CATALOGUE_COOKIE_NAME,
  CATALOGUE_DOWNLOAD_API,
  verifyCatalogueUnlockToken,
} from '@/lib/security/catalogueGate';

export async function GET(req: NextRequest) {
  const token = req.cookies.get(CATALOGUE_COOKIE_NAME)?.value;
  const unlocked = await verifyCatalogueUnlockToken(token);
  return NextResponse.json(
    {
      unlocked,
      downloadUrl: unlocked ? CATALOGUE_DOWNLOAD_API : null,
    },
    {
      headers: {
        'Cache-Control': 'no-store, no-cache, must-revalidate, private',
        'X-Robots-Tag': 'noindex, nofollow',
      },
    }
  );
}
