import type { Reel } from '@/lib/reels';
export type { Reel };
export type ReelStats = { likes: number; comments: number; liked: boolean };
export type StatsMap = Record<string, ReelStats>;
export const EMPTY_STATS: ReelStats = { likes: 0, comments: 0, liked: false };

export function compact(n: number): string {
  if (n < 1000) return String(n);
  if (n < 1_000_000) return `${(n / 1000).toFixed(n < 10_000 ? 1 : 0).replace(/\.0$/, '')}K`;
  return `${(n / 1_000_000).toFixed(1).replace(/\.0$/, '')}M`;
}

export function aspectLabel(w: number, h: number): string {
  const r = w / h;
  if (Math.abs(r - 9 / 16) < 0.03) return '9:16 vertical';
  if (Math.abs(r - 1) < 0.03) return '1:1 square';
  if (Math.abs(r - 16 / 9) < 0.03) return '16:9 widescreen';
  if (Math.abs(r - 4 / 5) < 0.03) return '4:5 portrait';
  return `${w}×${h}`;
}

export function duration(sec: number): string {
  const s = Math.round(sec);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

export function timeAgo(iso: string, now = Date.now()): string {
  const s = Math.max(0, (now - new Date(iso).getTime()) / 1000);
  if (s < 60) return 'now';
  if (s < 3600) return `${Math.floor(s / 60)}m`;
  if (s < 86400) return `${Math.floor(s / 3600)}h`;
  if (s < 86400 * 7) return `${Math.floor(s / 86400)}d`;
  return `${Math.floor(s / (86400 * 7))}w`;
}
