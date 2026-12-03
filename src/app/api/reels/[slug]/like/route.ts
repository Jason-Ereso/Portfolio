import { NextRequest, NextResponse } from 'next/server';
import { recentLikeCount, setLike } from '@/lib/db';
import { getReel } from '@/lib/reels';
import { guardWrite, readJson } from '@/lib/request';
import { getVisitor, ipHash, setVisitorCookie } from '@/lib/visitor';

/** Body: { liked: boolean }. Idempotent, so a double-tap can never unlike. */
export async function POST(req: NextRequest, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  if (!getReel(slug)) return NextResponse.json({ error: 'not_found' }, { status: 404 });
  const blocked = guardWrite(req);
  if (blocked) return blocked;

  const visitor = getVisitor(req);
  if (visitor.isNew) {
    // No visitor cookie yet (or cookies blocked): don't count a like we could never undo.
    const res = NextResponse.json({ liked: false, count: null, needsCookie: true });
    setVisitorCookie(res, visitor.id);
    return res;
  }
  const input = await readJson(req);
  if (typeof input?.liked !== 'boolean') return NextResponse.json({ error: 'bad_request' }, { status: 400 });

  try {
    const hash = ipHash(req);
    if (input.liked && (await recentLikeCount(hash)) >= 60) return NextResponse.json({ error: 'rate_limited' }, { status: 429 });
    return NextResponse.json(await setLike(slug, visitor.id, input.liked, hash));
  } catch {
    return NextResponse.json({ error: 'unavailable' }, { status: 503 });
  }
}
