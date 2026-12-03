import { NextRequest, NextResponse } from 'next/server';
import { getStats } from '@/lib/db';
import { getVisitor, setVisitorCookie } from '@/lib/visitor';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  const visitor = getVisitor(req);
  const res = NextResponse.json(await getStats(visitor.id), { headers: { 'cache-control': 'no-store' } });
  if (visitor.isNew) setVisitorCookie(res, visitor.id);
  return res;
}
