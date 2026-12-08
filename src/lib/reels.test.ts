import parked from '../../content/reels.parked.json';
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { CATEGORIES, getReel, getReels } from './reels';

describe('reel manifest', () => {
  const reels = getReels();
  it('has reels with unique slugs', () => {
    expect(reels.length).toBeGreaterThan(30); // 16 more are parked in content/reels.parked.json
    expect(new Set(reels.map((r) => r.slug)).size).toBe(reels.length);
  });
  it('points every reel at hosted media', () => {
    for (const r of reels) {
      expect(r.src).toMatch(/^(https:\/\/|\/media\/).+\.mp4$/);
      expect(r.poster).toMatch(/^(https:\/\/|\/media\/).+\.jpg$/);
      expect(r.width).toBeGreaterThan(0);
      expect(r.duration).toBeGreaterThan(0);
    }
  });
  it('uses only known categories', () => {
    const ids = CATEGORIES.map((c) => c.id);
    for (const r of reels) expect(ids).toContain(r.category);
  });
  // Client folders are named after contact people ("CLIENT 14_ <name>"). The map lives only on
  // Jason's machine (content/sources.local.json), so this check runs there and is skipped elsewhere.
  const local = path.join(process.cwd(), 'content', 'sources.local.json');
  it.skipIf(!existsSync(local))('never shows a contact person name from the source folders', () => {
    const files: Record<string, string> = JSON.parse(readFileSync(local, 'utf8'));
    const people = new Set<string>();
    for (const f of Object.values(files)) {
      const m = f.match(/^CLIENT \d+_\s*([^/]+?)(?:-\d{8}T|\/)/);
      if (m) for (const w of m[1].split(/\s+/)) if (w.length > 3) people.add(w.toLowerCase());
    }
    // Folders named after a brand ("CLIENT 7_ Monneth") are fine; only words that aren't brand words count.
    const brandWords = new Set(reels.flatMap((r) => r.brand.toLowerCase().split(/[^a-z]+/)));
    for (const w of [...people]) if (brandWords.has(w) || brandWords.has(w.replace(/s$/, '')) || ['find', 'merch', 'videos', 'script'].includes(w)) people.delete(w);
    expect(people.size).toBeGreaterThan(10);
    for (const r of reels) {
      const text = `${r.brand} ${r.title} ${r.caption} ${r.pinned} ${r.slug}`.toLowerCase();
      for (const w of people) expect(text, `${r.slug} mentions "${w}"`).not.toMatch(new RegExp(`\\b${w}\\b`));
    }
  });
  // Jason's request: the highlight reel with his name always opens the feed. New reels go after it.
  it('opens the feed with the real estate highlights reel', () => expect(reels[0].slug).toBe('real-estate-highlights'));
  it('returns undefined for unknown slugs', () => expect(getReel('nope')).toBeUndefined());
});

describe('parked reels', () => {
  it('stay off the site but can be put back where they were', () => {
    const live = new Set(getReels().map((r) => r.slug));
    for (const p of parked.reels) {
      expect(live.has(p.source.slug)).toBe(false);
      expect(p.hosted.slug).toBe(p.source.slug);
      expect(p.hosted.src).toMatch(/^https:\/\/.+\.mp4$/);
      if (p.after) expect(live.has(p.after) || parked.reels.some((q) => q.source.slug === p.after)).toBe(true);
    }
  });
});
