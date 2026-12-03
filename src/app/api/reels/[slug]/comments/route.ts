import { NextRequest, NextResponse } from 'next/server';
import { addComment, listComments, recentCommentCount } from '@/lib/db';
import { checkBody, checkName } from '@/lib/moderation';
import { anonName, isAnonName } from '@/lib/names';
import { getReel } from '@/lib/reels';
import { getVisitor, ipHash } from '@/lib/visitor';

type Ctx = { params: Promise<{ slug: string }> };
const MAX_PER_WINDOW = 5;
const WINDOW_MINUTES = 10;

export async function GET(req: NextRequest, { params }: Ctx) {
  const { slug } = await params;
  if (!getReel(slug)) return NextResponse.json({ error: 'not_found' }, { status: 404 });
  const before = Number(req.nextUrl.searchParams.get('before')) || undefined;
  try {
    return NextResponse.json(await listComments(slug, before));
  } catch {
    return NextResponse.json({ error: 'unavailable' }, { status: 503 });
  }
}

export async function POST(req: NextRequest, { params }: Ctx) {
  const { slug } = await params;
  if (!getReel(slug)) return NextResponse.json({ error: 'not_found' }, { status: 404 });

  let input: { name?: unknown; body?: unknown };
  try { input = await req.json(); } catch { return NextResponse.json({ error: 'bad_request' }, { status: 400 }); }

  const body = checkBody(typeof input.body === 'string' ? input.body : '');
  if (!body.ok) return NextResponse.json({ error: body.reason }, { status: 400 });

  const visitor = getVisitor(req);
  const typed = typeof input.name === 'string' ? input.name.trim() : '';
  let author: string;
  let isAnon = false;
  if (typed) {
    const name = checkName(typed);
    if (!name.ok) return NextResponse.json({ error: `name_${name.reason}` }, { status: 400 });
    author = name.value;
  } else {
    author = visitor.anonName && isAnonName(visitor.anonName) ? visitor.anonName : anonName();
    isAnon = true;
  }

  try {
    const hash = ipHash(req);
    if ((await recentCommentCount(hash, WINDOW_MINUTES)) >= MAX_PER_WINDOW)
      return NextResponse.json({ error: 'rate_limited' }, { status: 429 });
    const row = await addComment({ slug, author, isAnon, body: body.value, ipHash: hash });
    const res = NextResponse.json(row, { status: 201 });
    if (isAnon) res.cookies.set('vanon', author, { sameSite: 'lax', maxAge: 60 * 60 * 24 * 365, path: '/' });
    return res;
  } catch {
    return NextResponse.json({ error: 'unavailable' }, { status: 503 });
  }
}
