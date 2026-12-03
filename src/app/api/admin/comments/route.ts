import { timingSafeEqual } from 'node:crypto';
import { NextRequest, NextResponse } from 'next/server';
import { deleteComment, listAllComments, setHidden } from '@/lib/db';

function authorized(req: NextRequest): boolean {
  const token = process.env.ADMIN_TOKEN;
  const given = req.headers.get('authorization')?.replace(/^Bearer /, '') ?? '';
  if (!token || !given) return false;
  const a = Buffer.from(token), b = Buffer.from(given);
  return a.length === b.length && timingSafeEqual(a, b);
}
const deny = () => NextResponse.json({ error: 'unauthorized' }, { status: 401 });

export async function GET(req: NextRequest) {
  if (!authorized(req)) return deny();
  return NextResponse.json(await listAllComments());
}

export async function PATCH(req: NextRequest) {
  if (!authorized(req)) return deny();
  const { id, hidden } = await req.json();
  await setHidden(Number(id), Boolean(hidden));
  return NextResponse.json({ ok: true });
}

export async function DELETE(req: NextRequest) {
  if (!authorized(req)) return deny();
  const { id } = await req.json();
  await deleteComment(Number(id));
  return NextResponse.json({ ok: true });
}
