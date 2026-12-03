import { describe, expect, it } from 'vitest';
import { anonName } from './names';

describe('anonName', () => {
  it('builds Article+Adjective+Animal in PascalCase', () => {
    for (let i = 0; i < 200; i++) expect(anonName()).toMatch(/^An?[A-Z][a-z]+[A-Z][a-z]+$/);
  });
  it('uses "An" before a vowel and "A" before a consonant', () => {
    for (let i = 0; i < 300; i++) {
      const [, art, adj] = anonName().match(/^(An?)([A-Z][a-z]+)[A-Z][a-z]+$/)!;
      expect(art).toBe(/^[AEIOU]/.test(adj) ? 'An' : 'A');
    }
  });
  it('is deterministic for an injected random source', () => {
    expect(anonName(() => 0)).toBe(anonName(() => 0));
  });
  it('can produce APlayfulCat', () => {
    const seen = new Set(Array.from({ length: 50000 }, () => anonName()));
    expect(seen.has('APlayfulCat')).toBe(true);
  });
});
