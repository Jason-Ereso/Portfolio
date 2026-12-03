import { NextResponse, type NextRequest } from 'next/server';
import manifest from '../content/reels.json';

// Unknown reel links must answer 404 before the page shell streams with a 200.
const SLUGS = new Set((manifest as { slug: string }[]).map((r) => r.slug));

export const config = { matcher: '/reel/:slug' };

export function proxy(request: NextRequest) {
  const slug = decodeURIComponent(request.nextUrl.pathname.split('/')[2] ?? '');
  if (!SLUGS.has(slug)) return NextResponse.rewrite(new URL('/reel-not-found', request.url));
}
