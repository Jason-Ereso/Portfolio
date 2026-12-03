import manifest from '../../content/reels.json';

export type Category = 'ads' | 'ugc' | 'ai' | 'travel' | 'talking-head';
export interface Reel {
  slug: string; brand: string; title: string; category: Category;
  caption: string; pinned: string; src: string; poster: string;
  width: number; height: number; duration: number;
}

export const CATEGORIES: { id: Category; label: string }[] = [
  { id: 'ads', label: 'Ads' },
  { id: 'ugc', label: 'UGC' },
  { id: 'travel', label: 'Travel & Property' },
  { id: 'talking-head', label: 'Talking Head' },
  { id: 'ai', label: 'AI-Made' },
];

const reels = manifest as Reel[];
const bySlug = new Map(reels.map((r) => [r.slug, r]));

export const getReels = (): Reel[] => reels;
export const getReel = (slug: string): Reel | undefined => bySlug.get(slug);
