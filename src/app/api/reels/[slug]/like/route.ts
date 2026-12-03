import { NextRequest, NextResponse } from 'next/server';
import { recentLikeCount, toggleLike } from '@/lib/db';
import { getReel } from '@/lib/reels';
import { getVisitor, ipHash, setVisitorCookie } from '@/lib/visitor';

export async function POST(req: NextRequest, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  if (!getReel(slug)) return NextResponse.json({ error: 'not_found' }, { status: 404 });
  const visitor = getVisitor(req);
  try {
    const hash = ipHash(req);
    if ((await recentLikeCount(hash)) >= 60) return NextResponse.json({ error: 'rate_limited' }, { status: 429 });
    const res = NextResponse.json(await toggleLike(slug, visitor.id, hash));
    if (visitor.isNew) setVisitorCookie(res, visitor.id);
    return res;
  } catch {
    return NextResponse.json({ error: 'unavailable' }, { status: 503 });
  }
}
