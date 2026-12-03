import { describe, expect, it, vi } from 'vitest';

vi.mock('@neondatabase/serverless', () => ({
  neon: () => () => Promise.reject(new Error('connection refused')),
}));

describe('getStats', () => {
  it('returns {} when the database is unreachable', async () => {
    process.env.DATABASE_URL = 'postgres://x';
    const { getStats } = await import('./db');
    await expect(getStats('00000000-0000-0000-0000-000000000000')).resolves.toEqual({});
  });
  it('returns {} when DATABASE_URL is missing', async () => {
    vi.resetModules();
    delete process.env.DATABASE_URL;
    const { getStats } = await import('./db');
    await expect(getStats()).resolves.toEqual({});
  });
});
