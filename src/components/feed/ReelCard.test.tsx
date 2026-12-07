// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ReelCard } from './ReelCard';
import { aspectLabel, compact, timeAgo } from './types';

const reel = {
  slug: 'demo', brand: 'YumChi', title: 'Demo', category: 'ads' as const, caption: 'c', pinned: 'p',
  src: '/media/demo.mp4', poster: '/media/demo.jpg', width: 1080, height: 1920, duration: 30,
};
const props = (over = {}) => ({
  index: 0, reel, photo: null, active: false, near: true, preload: true, muted: true,
  onToggleMute: vi.fn(), onForceMute: vi.fn(), volume: 1, onVolume: vi.fn(), stats: { likes: 3, comments: 1, liked: false }, onLike: vi.fn(), onOpen: vi.fn(), ...over,
});

afterEach(cleanup);

describe('ReelCard', () => {
  it('renders an iOS-autoplay-safe video', () => {
    const { container } = render(<ReelCard {...props()} />);
    const v = container.querySelector('video')!;
    expect(v.muted).toBe(true);
    expect(v.hasAttribute('playsinline')).toBe(true);
    expect(v.getAttribute('src')).toBe('/media/demo.mp4');
  });
  it('does not load far-away reels', () => {
    const { container } = render(<ReelCard {...props({ near: false })} />);
    expect(container.querySelector('video')!.hasAttribute('src')).toBe(false);
  });
  it('like button calls onLike and reflects state', () => {
    const p = props();
    render(<ReelCard {...p} />);
    fireEvent.click(screen.getByRole('button', { name: 'Like, 3 likes' }));
    expect(p.onLike).toHaveBeenCalledOnce();
  });
  it('counts the pinned comment', () => {
    render(<ReelCard {...props()} />);
    expect(screen.getByRole('button', { name: 'Comments, 2' })).toBeTruthy();
  });
});

describe('formatters', () => {
  it('compact', () => { expect(compact(999)).toBe('999'); expect(compact(1200)).toBe('1.2K'); expect(compact(25000)).toBe('25K'); });
  it('aspectLabel', () => { expect(aspectLabel(1080, 1920)).toBe('9:16 vertical'); expect(aspectLabel(1440, 1440)).toBe('1:1 square'); });
  it('timeAgo', () => { expect(timeAgo('2026-12-04T00:00:00Z', Date.parse('2026-12-04T03:00:00Z'))).toBe('3h'); });
});
