import { timingSafeEqual } from 'node:crypto';
import { NextRequest, NextResponse } from 'next/server';
import { deleteComment, listAllComments, setHidden } from '@/lib/db';
import { readJson } from '@/lib/request';

function authorized(req: NextRequest): boolean {
  const token = process.env.ADMIN_TOKEN;
  const given = req.headers.get('authorization')?.replace(/^Bearer /, '') ?? '';
  if (!token || !given) return false;
  const a = Buffer.from(token), b = Buffer.from(given);
  return a.length === b.length && timingSafeEqual(a, b);
}
const deny = () => NextResponse.json({ error: 'unauthorized' }, { status: 401 });
const bad = () => NextResponse.json({ error: 'bad_request' }, { status: 400 });

/** The comment id from a JSON body, or null when the body or id is unusable. */
async function readId(req: NextRequest): Promise<{ id: number; body: Record<string, unknown> } | null> {
  const body = await readJson(req);
  const id = Number(body?.id);
  return body && Number.isSafeInteger(id) && id > 0 ? { id, body } : null;
}

export async function GET(req: NextRequest) {
  if (!authorized(req)) return deny();
  return NextResponse.json(await listAllComments());
}

export async function PATCH(req: NextRequest) {
  if (!authorized(req)) return deny();
  const input = await readId(req);
  if (!input || typeof input.body.hidden !== 'boolean') return bad();
  await setHidden(input.id, input.body.hidden);
  return NextResponse.json({ ok: true });
}

export async function DELETE(req: NextRequest) {
  if (!authorized(req)) return deny();
  const input = await readId(req);
  if (!input) return bad();
  await deleteComment(input.id);
  return NextResponse.json({ ok: true });
}
