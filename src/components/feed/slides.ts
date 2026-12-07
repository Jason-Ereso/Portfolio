import type { Reel } from './types';

export type Slide = { kind: 'reel'; reel: Reel } | { kind: 'hire'; key: string };

const FIRST_AFTER = 4; // the first card follows the 4th reel
const EVERY = 8; // then one after every 8 more reels

/** Reels with a "Hire me?" card after reel 4, 12, 20, ... A card is never the last slide. */
export function feedSlides(reels: Reel[]): Slide[] {
  const slides: Slide[] = [];
  reels.forEach((reel, i) => {
    slides.push({ kind: 'reel', reel });
    const n = i + 1;
    if (n >= FIRST_AFTER && (n - FIRST_AFTER) % EVERY === 0 && n < reels.length) slides.push({ kind: 'hire', key: `hire-${n}` });
  });
  return slides;
}
