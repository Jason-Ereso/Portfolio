import { createHash, randomUUID } from 'node:crypto';
import type { NextRequest, NextResponse } from 'next/server';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
const YEAR = 60 * 60 * 24 * 365;

export function getVisitor(req: NextRequest): { id: string; anonName?: string; isNew: boolean } {
  const vid = req.cookies.get('vid')?.value;
  const anonName = req.cookies.get('vanon')?.value;
  if (vid && UUID.test(vid)) return { id: vid, anonName, isNew: false };
  return { id: randomUUID(), anonName, isNew: true };
}

export function setVisitorCookie(res: NextResponse, id: string) {
  res.cookies.set('vid', id, { httpOnly: true, sameSite: 'lax', secure: process.env.NODE_ENV === 'production', maxAge: YEAR, path: '/' });
}

/**
 * The client IP, preferring the header Vercel sets itself. Vercel also overwrites x-forwarded-for,
 * but elsewhere that header is client-controlled, so it is the last resort.
 */
export function clientIp(req: NextRequest): string {
  return req.headers.get('x-vercel-forwarded-for')?.split(',')[0]?.trim()
    || req.headers.get('x-real-ip')?.trim()
    || req.headers.get('x-forwarded-for')?.split(',')[0]?.trim()
    || 'unknown';
}

export function ipHash(req: NextRequest): string {
  const ip = clientIp(req);
  return createHash('sha256').update(`${process.env.IP_SALT ?? ''}:${ip}`).digest('hex');
}
