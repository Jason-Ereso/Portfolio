import { beforeEach, describe, expect, it, vi } from 'vitest';
import { NextRequest } from 'next/server';

vi.mock('@/lib/reels', () => ({
  getReel: (slug: string) => (slug === 'known' ? { slug: 'known' } : undefined),
  getReels: () => [{ slug: 'known' }],
}));
const db = vi.hoisted(() => ({
  listComments: vi.fn(async () => []),
  addComment: vi.fn(async (c: { author: string; isAnon: boolean; body: string }) => ({ id: 1, author: c.author, isAnon: c.isAnon, body: c.body, createdAt: '2026-12-04T00:00:00Z' })),
  recentCommentCount: vi.fn(async () => 0),
  recentLikeCount: vi.fn(async () => 0),
  toggleLike: vi.fn(async () => ({ liked: true, count: 1 })),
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
  it('429 once 5 comments were posted in the window', async () => {
    db.recentCommentCount.mockResolvedValueOnce(5);
    const res = await comments.POST(post('/api/reels/known/comments', { body: 'nice' }), ctx('known'));
    expect(res.status).toBe(429);
    expect(db.recentCommentCount).toHaveBeenCalledWith(expect.any(String), 10);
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
    const req = new NextRequest('http://localhost/api/reels/known/comments', { method: 'POST', body: '{nope' });
    expect((await comments.POST(req, ctx('known'))).status).toBe(400);
  });
});

describe('POST like', () => {
  it('works without cookies and issues a visitor id', async () => {
    const res = await like.POST(post('/api/reels/known/like', {}), ctx('known'));
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ liked: true, count: 1 });
    expect(res.cookies.get('vid')?.value).toMatch(/^[0-9a-f-]{36}$/);
  });
  it('404 for unknown reel', async () => {
    expect((await like.POST(post('/api/reels/nope/like', {}), ctx('nope'))).status).toBe(404);
  });
  it('429 past 60 likes a minute', async () => {
    db.recentLikeCount.mockResolvedValueOnce(60);
    expect((await like.POST(post('/api/reels/known/like', {}), ctx('known'))).status).toBe(429);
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
