import { NextResponse } from "next/server";

function notFoundResponse() {
  return new NextResponse(null, {
    status: 404,
    headers: {
      "X-Robots-Tag": "noindex, nofollow, noarchive",
      "Cache-Control": "no-store, no-cache, must-revalidate, private",
    },
  });
}

// Portal authentication runs exclusively via Next.js Server Actions using in-process Auth().
// Exposing HTTP /api/auth/* endpoints publicly would leak the disguised portal path on redirects
// (/api/auth/signin, /api/auth/error) and allow direct credential probing outside the portal.
export const GET = notFoundResponse;
export const POST = notFoundResponse;
