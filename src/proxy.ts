import { NextResponse, type NextRequest } from 'next/server';
import manifest from '../content/reels.json';

// Unknown reel links must answer 404 before the page shell streams with a 200.
const SLUGS = new Set((manifest as { slug: string }[]).map((r) => r.slug));

export const config = { matcher: '/reel/:slug' };

function slugOf(pathname: string): string | null {
  try {
    return decodeURIComponent(pathname.split('/')[2] ?? '');
  } catch {
    return null; // malformed percent-encoding, e.g. /reel/%E0%A4%A
  }
}

export function proxy(request: NextRequest) {
  const slug = slugOf(request.nextUrl.pathname);
  if (slug === null || !SLUGS.has(slug)) return NextResponse.rewrite(new URL('/reel-not-found', request.url));
}
