import { beforeEach, describe, expect, it, vi } from 'vitest';
import { NextRequest } from 'next/server';

vi.mock('@/lib/reels', () => ({
  getReel: (slug: string) => (slug === 'known' ? { slug: 'known' } : undefined),
  getReels: () => [{ slug: 'known' }],
}));
const db = vi.hoisted(() => ({
  listComments: vi.fn(async () => []),
  addComment: vi.fn(async (c: { author: string; isAnon: boolean; body: string }): Promise<unknown> => ({ id: 1, author: c.author, isAnon: c.isAnon, body: c.body, createdAt: '2026-12-04T00:00:00Z' })),
  recentLikeCount: vi.fn(async () => 0),
  setLike: vi.fn(async (_s: string, _v: string, liked: boolean) => ({ liked, count: liked ? 1 : 0 })),
  getStats: vi.fn(async () => ({})),
  listAllComments: vi.fn(async () => []),
  setHidden: vi.fn(async () => {}),
  deleteComment: vi.fn(async () => {}),
}));
vi.mock('@/lib/db', () => db);

import * as comments from '@/app/api/reels/[slug]/comments/route';
import * as like from '@/app/api/reels/[slug]/like/route';
import * as admin from '@/app/api/admin/comments/route';

const ctx = (slug: string) => ({ params: Promise.resolve({ slug }) });
const VID = 'vid=33333333-3333-4333-8333-333333333333';
const post = (url: string, body: unknown, headers: Record<string, string> = {}) =>
  new NextRequest(`http://localhost${url}`, { method: 'POST', body: JSON.stringify(body), headers: { 'content-type': 'application/json', ...headers } });

beforeEach(() => {
  vi.clearAllMocks();
  process.env.IP_SALT = 'test-salt';
  process.env.ADMIN_TOKEN = 'secret';
});

describe('POST comments', () => {
  it('404 for unknown reel', async () => {
    const res = await comments.POST(post('/api/reels/nope/comments', { body: 'hi' }), ctx('nope'));
    expect(res.status).toBe(404);
  });
  it('400 profanity', async () => {
    const res = await comments.POST(post('/api/reels/known/comments', { body: 'gago ka' }), ctx('known'));
    expect(res.status).toBe(400);
    expect(await res.json()).toEqual({ error: 'profanity' });
  });
  it('400 link', async () => {
    const res = await comments.POST(post('/api/reels/known/comments', { body: 'visit www.spam.com' }), ctx('known'));
    expect(await res.json()).toEqual({ error: 'link' });
  });
  it('400 profane name', async () => {
    const res = await comments.POST(post('/api/reels/known/comments', { name: 'Gago', body: 'nice' }), ctx('known'));
    expect(res.status).toBe(400);
  });
  it('429 when the atomic insert refuses (5 in 10 minutes)', async () => {
    db.addComment.mockResolvedValueOnce(null);
    const res = await comments.POST(post('/api/reels/known/comments', { body: 'nice' }), ctx('known'));
    expect(res.status).toBe(429);
    expect(db.addComment).toHaveBeenCalledWith(expect.objectContaining({ limit: 5, windowMinutes: 10 }));
  });
  it('I4: 415 for non-JSON bodies (cross-site form posts)', async () => {
    const req = new NextRequest('http://localhost/api/reels/known/comments', { method: 'POST', body: JSON.stringify({ body: 'hi' }), headers: { 'content-type': 'text/plain' } });
    expect((await comments.POST(req, ctx('known'))).status).toBe(415);
  });
  it('I4: 403 for a foreign Origin', async () => {
    const res = await comments.POST(post('/api/reels/known/comments', { body: 'hi' }, { origin: 'https://evil.example' }), ctx('known'));
    expect(res.status).toBe(403);
  });
  it('allows same-origin requests', async () => {
    const res = await comments.POST(post('/api/reels/known/comments', { body: 'hi' }, { origin: 'http://localhost' }), ctx('known'));
    expect(res.status).toBe(201);
  });
  it('400 reserved name', async () => {
    const res = await comments.POST(post('/api/reels/known/comments', { name: 'jasonereso', body: 'hi' }), ctx('known'));
    expect(await res.json()).toEqual({ error: 'name_reserved' });
  });
  it('400 for a non-integer before cursor', async () => {
    const res = await comments.GET(new NextRequest('http://localhost/api/reels/known/comments?before=1.5'), ctx('known'));
    expect(res.status).toBe(400);
  });
  it('assigns an anonymous name and remembers it in a cookie', async () => {
    const res = await comments.POST(post('/api/reels/known/comments', { body: 'clean edit' }), ctx('known'));
    expect(res.status).toBe(201);
    const row = await res.json();
    expect(row.isAnon).toBe(true);
    expect(row.author).toMatch(/^An?[A-Z][a-z]+[A-Z][a-z]+$/);
    expect(res.cookies.get('vanon')?.value).toBe(row.author);
  });
  it('reuses the anonymous name from the cookie', async () => {
    const res = await comments.POST(post('/api/reels/known/comments', { body: 'again' }, { cookie: 'vanon=APlayfulCat' }), ctx('known'));
    expect((await res.json()).author).toBe('APlayfulCat');
  });
  it('uses a typed name', async () => {
    const res = await comments.POST(post('/api/reels/known/comments', { name: ' Maria ', body: 'love it' }), ctx('known'));
    expect(await res.json()).toMatchObject({ author: 'Maria', isAnon: false });
  });
  it('400 on malformed JSON', async () => {
    const req = new NextRequest('http://localhost/api/reels/known/comments', { method: 'POST', body: '{nope', headers: { 'content-type': 'application/json' } });
    expect((await comments.POST(req, ctx('known'))).status).toBe(400);
  });
});

describe('POST like', () => {
  it('I3: without a visitor cookie it does not write, issues a cookie, and never 500s', async () => {
    const res = await like.POST(post('/api/reels/known/like', { liked: true }), ctx('known'));
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ liked: false, count: null, needsCookie: true });
    expect(db.setLike).not.toHaveBeenCalled();
    expect(res.cookies.get('vid')?.value).toMatch(/^[0-9a-f-]{36}$/);
  });
  it('I3: sets the requested state idempotently', async () => {
    const res = await like.POST(post('/api/reels/known/like', { liked: true }, { cookie: VID }), ctx('known'));
    expect(await res.json()).toEqual({ liked: true, count: 1 });
    expect(db.setLike).toHaveBeenCalledWith('known', '33333333-3333-4333-8333-333333333333', true, expect.any(String));
  });
  it('400 when liked is not a boolean', async () => {
    expect((await like.POST(post('/api/reels/known/like', {}, { cookie: VID }), ctx('known'))).status).toBe(400);
  });
  it('404 for unknown reel', async () => {
    expect((await like.POST(post('/api/reels/nope/like', { liked: true }, { cookie: VID }), ctx('nope'))).status).toBe(404);
  });
  it('429 past 60 likes a minute', async () => {
    db.recentLikeCount.mockResolvedValueOnce(60);
    expect((await like.POST(post('/api/reels/known/like', { liked: true }, { cookie: VID }), ctx('known'))).status).toBe(429);
  });
  it('403 for a foreign Origin', async () => {
    expect((await like.POST(post('/api/reels/known/like', { liked: true }, { cookie: VID, origin: 'https://evil.example' }), ctx('known'))).status).toBe(403);
  });
});

describe('admin', () => {
  it('401 without the token', async () => {
    expect((await admin.GET(new NextRequest('http://localhost/api/admin/comments'))).status).toBe(401);
  });
  it('401 when ADMIN_TOKEN is not configured', async () => {
    delete process.env.ADMIN_TOKEN;
    const req = new NextRequest('http://localhost/api/admin/comments', { headers: { authorization: 'Bearer ' } });
    expect((await admin.GET(req)).status).toBe(401);
  });
  it('hides a comment with the token', async () => {
    const req = new NextRequest('http://localhost/api/admin/comments', { method: 'PATCH', body: JSON.stringify({ id: 3, hidden: true }), headers: { authorization: 'Bearer secret' } });
    expect((await admin.PATCH(req)).status).toBe(200);
    expect(db.setHidden).toHaveBeenCalledWith(3, true);
  });
});
