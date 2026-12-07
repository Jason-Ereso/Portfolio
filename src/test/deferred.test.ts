import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { NextRequest } from 'next/server';

const db = vi.hoisted(() => ({
  listComments: vi.fn(async () => []),
  addComment: vi.fn(async () => ({ id: 1 })),
  recentLikeCount: vi.fn(async () => 0),
  setLike: vi.fn(async () => ({ liked: true, count: 1 })),
  getStats: vi.fn(async () => ({})),
  listAllComments: vi.fn(async () => []),
  setHidden: vi.fn(async () => {}),
  deleteComment: vi.fn(async () => {}),
}));
vi.mock('@/lib/db', () => db);
vi.mock('@/lib/reels', () => ({
  getReel: (slug: string) => (slug === 'known' ? { slug: 'known' } : undefined),
  getReels: () => [{ slug: 'known' }],
}));

import { proxy } from '@/proxy';
import { assertHosted } from '@/lib/manifest';
import { ipHash } from '@/lib/visitor';
import * as admin from '@/app/api/admin/comments/route';
import * as like from '@/app/api/reels/[slug]/like/route';

beforeEach(() => {
  vi.clearAllMocks();
  process.env.ADMIN_TOKEN = 'secret';
  process.env.IP_SALT = 'salt';
});
afterEach(() => vi.unstubAllEnvs());

describe('proxy', () => {
  it('treats a malformed percent-encoded reel link as not found instead of throwing', () => {
    const res = proxy(new NextRequest('http://localhost/reel/%E0%A4%A'));
    expect(res?.headers.get('x-middleware-rewrite')).toContain('/reel-not-found');
  });
});

describe('admin bad input', () => {
  const req = (method: string, body: string) =>
    new NextRequest('http://localhost/api/admin/comments', { method, body, headers: { authorization: 'Bearer secret', 'content-type': 'application/json' } });
  it('400 on malformed JSON for PATCH and DELETE', async () => {
    expect((await admin.PATCH(req('PATCH', '{nope'))).status).toBe(400);
    expect((await admin.DELETE(req('DELETE', '{nope'))).status).toBe(400);
  });
  it('400 when id is not a whole number', async () => {
    expect((await admin.PATCH(req('PATCH', JSON.stringify({ id: 'x', hidden: true })))).status).toBe(400);
    expect((await admin.DELETE(req('DELETE', JSON.stringify({})))).status).toBe(400);
    expect(db.setHidden).not.toHaveBeenCalled();
    expect(db.deleteComment).not.toHaveBeenCalled();
  });
});

describe('IP_SALT and client IP', () => {
  const likeReq = () => new NextRequest('http://localhost/api/reels/known/like', {
    method: 'POST', body: JSON.stringify({ liked: true }),
    headers: { 'content-type': 'application/json', cookie: 'vid=33333333-3333-4333-8333-333333333333' },
  });
  const ctx = { params: Promise.resolve({ slug: 'known' }) };
  it('refuses writes in production when IP_SALT is missing', async () => {
    vi.stubEnv('NODE_ENV', 'production');
    delete process.env.IP_SALT;
    const res = await like.POST(likeReq(), ctx);
    expect(res.status).toBe(503);
    expect(db.setLike).not.toHaveBeenCalled();
  });
  it("prefers the platform's client IP header over a client-supplied x-forwarded-for", () => {
    const a = new NextRequest('http://localhost/', { headers: { 'x-vercel-forwarded-for': '1.1.1.1', 'x-forwarded-for': '9.9.9.9' } });
    const b = new NextRequest('http://localhost/', { headers: { 'x-vercel-forwarded-for': '1.1.1.1', 'x-forwarded-for': '8.8.8.8' } });
    expect(ipHash(a)).toBe(ipHash(b));
  });
});

describe('manifest guard', () => {
  const r = (src: string) => ({ slug: 's', src, poster: src.replace('.mp4', '.jpg') });
  it('rejects local /media paths on Vercel and allows them locally', () => {
    expect(() => assertHosted([r('/media/s.mp4')], { VERCEL: '1' })).toThrow(/upload\.mjs/);
    expect(() => assertHosted([r('/media/s.mp4')], {})).not.toThrow();
    expect(() => assertHosted([r('https://x.public.blob.vercel-storage.com/s.mp4')], { VERCEL: '1' })).not.toThrow();
  });
});
