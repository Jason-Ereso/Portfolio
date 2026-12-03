import { NextRequest, NextResponse } from 'next/server';
import { addComment, listComments } from '@/lib/db';
import { checkBody, checkName } from '@/lib/moderation';
import { anonName, isAnonName } from '@/lib/names';
import { getReel } from '@/lib/reels';
import { guardWrite, readJson } from '@/lib/request';
import { getVisitor, ipHash } from '@/lib/visitor';

type Ctx = { params: Promise<{ slug: string }> };
const MAX_PER_WINDOW = 5;
const WINDOW_MINUTES = 10;

export async function GET(req: NextRequest, { params }: Ctx) {
  const { slug } = await params;
  if (!getReel(slug)) return NextResponse.json({ error: 'not_found' }, { status: 404 });
  const raw = req.nextUrl.searchParams.get('before');
  const before = raw === null ? undefined : Number(raw);
  if (before !== undefined && !(Number.isSafeInteger(before) && before > 0))
    return NextResponse.json({ error: 'bad_request' }, { status: 400 });
  try {
    return NextResponse.json(await listComments(slug, before));
  } catch {
    return NextResponse.json({ error: 'unavailable' }, { status: 503 });
  }
}

export async function POST(req: NextRequest, { params }: Ctx) {
  const { slug } = await params;
  if (!getReel(slug)) return NextResponse.json({ error: 'not_found' }, { status: 404 });
  const blocked = guardWrite(req);
  if (blocked) return blocked;

  const input = await readJson(req);
  if (!input) return NextResponse.json({ error: 'bad_request' }, { status: 400 });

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
    const row = await addComment({
      slug, author, isAnon, body: body.value, ipHash: ipHash(req), limit: MAX_PER_WINDOW, windowMinutes: WINDOW_MINUTES,
    });
    if (!row) return NextResponse.json({ error: 'rate_limited' }, { status: 429 });
    const res = NextResponse.json(row, { status: 201 });
    if (isAnon) {
      res.cookies.set('vanon', author, {
        sameSite: 'lax', secure: process.env.NODE_ENV === 'production', maxAge: 60 * 60 * 24 * 365, path: '/',
      });
    }
    return res;
  } catch {
    return NextResponse.json({ error: 'unavailable' }, { status: 503 });
  }
}
