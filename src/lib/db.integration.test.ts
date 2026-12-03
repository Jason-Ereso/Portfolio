import { readFileSync } from 'node:fs';
import { PGlite } from '@electric-sql/pglite';
import { beforeAll, describe, expect, it, vi } from 'vitest';

// Run the real SQL in src/lib/db.ts against an in-process Postgres.
const pg = new PGlite();
const toText = (strings: TemplateStringsArray) =>
  strings.reduce((sql, s, i) => sql + '$' + String(i) + s);
vi.mock('@neondatabase/serverless', () => ({
  neon: () => (strings: TemplateStringsArray, ...values: unknown[]) =>
    pg.query(toText(strings), values).then((r) => r.rows),
}));

process.env.DATABASE_URL = 'pglite://memory';
const db = await import('./db');
const A = '11111111-1111-4111-8111-111111111111';
const B = '22222222-2222-4222-8222-222222222222';

beforeAll(async () => {
  await pg.exec(readFileSync('db/schema.sql', 'utf8'));
});

describe('db against Postgres', () => {
  it('adds and lists comments newest first, paginating with before', async () => {
    for (let i = 1; i <= 25; i++) await db.addComment({ slug: 'r1', author: `U${i}`, isAnon: false, body: `c${i}`, ipHash: `h${i}`, limit: 5, windowMinutes: 10 });
    const first = await db.listComments('r1');
    expect(first).toHaveLength(20);
    expect(first[0].body).toBe('c25');
    const older = await db.listComments('r1', first[19].id);
    expect(older.map((c) => c.body)).toEqual(['c5', 'c4', 'c3', 'c2', 'c1']);
  });
  it('I4: refuses the 6th comment from one ip inside the window, in the same statement', async () => {
    const results = await Promise.all(Array.from({ length: 8 }, (_, i) =>
      db.addComment({ slug: 'r2', author: 'x', isAnon: false, body: `s${i}`, ipHash: 'spam', limit: 5, windowMinutes: 10 })));
    expect(results.filter(Boolean)).toHaveLength(5);
  });
  it('sets likes idempotently per visitor and counts them', async () => {
    expect(await db.setLike('r1', A, true, 'h1')).toEqual({ liked: true, count: 1 });
    expect(await db.setLike('r1', A, true, 'h1')).toEqual({ liked: true, count: 1 });
    expect(await db.setLike('r1', B, true, 'h2')).toEqual({ liked: true, count: 2 });
    expect(await db.setLike('r1', A, false, 'h1')).toEqual({ liked: false, count: 1 });
    expect(await db.recentLikeCount('h2')).toBe(1);
  });
  it('hidden comments drop out of lists and stats', async () => {
    const [top] = await db.listComments('r1');
    await db.setHidden(top.id, true);
    expect((await db.listComments('r1'))[0].id).not.toBe(top.id);
    const stats = await db.getStats(B);
    expect(stats.r1).toEqual({ likes: 1, comments: 24, liked: true });
    expect((await db.getStats()).r1.liked).toBe(false);
    await db.deleteComment(top.id);
    expect((await db.listAllComments()).some((c) => c.id === top.id)).toBe(false);
  });
  it('rejects bodies over 500 characters at the database too', async () => {
    await expect(db.addComment({ slug: 'r1', author: 'x', isAnon: false, body: 'x'.repeat(501), ipHash: 'h', limit: 5, windowMinutes: 10 })).rejects.toThrow();
  });
});
