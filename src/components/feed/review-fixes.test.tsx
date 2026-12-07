// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { CommentsSheet } from './CommentsSheet';
import { Feed } from './Feed';
import { ReelCard } from './ReelCard';
import { Sheet } from './Sheet';
import { siteUrl } from '@/lib/profile';

const reel = {
  slug: 'demo', brand: 'YumChi', title: 'Demo', category: 'ads' as const, caption: 'c', pinned: 'pinned note',
  src: '/media/demo.mp4', poster: '/media/demo.jpg', width: 1080, height: 1920, duration: 30,
};

beforeEach(() => {
  vi.stubGlobal('fetch', vi.fn(async () => new Response('[]', { status: 200, headers: { 'content-type': 'application/json' } })));
  vi.stubGlobal('IntersectionObserver', class { observe() {} disconnect() {} });
  Element.prototype.scrollIntoView = vi.fn();
});
afterEach(() => { cleanup(); vi.unstubAllGlobals(); vi.restoreAllMocks(); });

describe('C1: comments with site storage blocked', () => {
  it('opens and posts without crashing when localStorage throws', async () => {
    vi.spyOn(window, 'localStorage', 'get').mockImplementation(() => { throw new DOMException('blocked', 'SecurityError'); });
    const onPosted = vi.fn();
    vi.mocked(fetch).mockImplementation(async (_u, init) =>
      init?.method === 'POST'
        ? new Response(JSON.stringify({ id: 9, author: 'APlayfulCat', isAnon: true, body: 'hi', createdAt: new Date().toISOString() }), { status: 201 })
        : new Response('[]', { status: 200 }));
    render(<CommentsSheet reel={reel} photo={null} onClose={() => {}} onPosted={onPosted} />);
    expect(screen.getByText('pinned note')).toBeTruthy();
    fireEvent.change(screen.getByLabelText('Comment'), { target: { value: 'hi' } });
    fireEvent.click(screen.getByRole('button', { name: 'Post' }));
    await waitFor(() => expect(onPosted).toHaveBeenCalledOnce());
    expect(screen.queryByRole('alert')).toBeNull();
  });
});

describe('I2: autoplay refused', () => {
  const props = (over = {}) => ({
    index: 0, reel, photo: null, active: true, near: true, preload: true, muted: false,
    onToggleMute: vi.fn(), onForceMute: vi.fn(), volume: 1, onVolume: vi.fn(), stats: { likes: 0, comments: 0, liked: false }, onLike: vi.fn(), onOpen: vi.fn(), ...over,
  });
  it('falls back to muted playback when unmuted play is refused', async () => {
    const play = vi.spyOn(HTMLMediaElement.prototype, 'play').mockImplementation(function (this: HTMLMediaElement) {
      return this.muted ? Promise.resolve() : Promise.reject(new DOMException('no', 'NotAllowedError'));
    });
    const p = props();
    const { container } = render(<ReelCard {...p} />);
    await waitFor(() => expect(p.onForceMute).toHaveBeenCalled());
    expect(container.querySelector('video')!.muted).toBe(true);
    expect(play).toHaveBeenCalledTimes(2);
  });
  it('shows a Play button when even muted play is refused', async () => {
    vi.spyOn(HTMLMediaElement.prototype, 'play').mockRejectedValue(new DOMException('no', 'NotAllowedError'));
    render(<ReelCard {...props()} />);
    expect(await screen.findByRole('button', { name: 'Play' })).toBeTruthy();
  });
  it('applies unmute to the video synchronously on tap', () => {
    vi.spyOn(HTMLMediaElement.prototype, 'play').mockResolvedValue();
    const p = props({ muted: true });
    const { container } = render(<ReelCard {...p} />);
    fireEvent.click(container.querySelector('button[class*=tap]')!, { detail: 1 });
    expect(container.querySelector('video')!.muted).toBe(false);
    expect(p.onToggleMute).toHaveBeenCalledOnce();
  });
});

describe('I5: sheet focus', () => {
  it('keeps focus in the textarea when the parent re-renders with a new onClose', () => {
    const { rerender } = render(<Sheet title="T" onClose={() => {}}><textarea aria-label="t" /></Sheet>);
    const ta = screen.getByLabelText('t');
    ta.focus();
    rerender(<Sheet title="T" onClose={() => {}}><textarea aria-label="t" /></Sheet>);
    expect(document.activeElement).toBe(ta);
  });
});

describe('feed keyboard', () => {
  it('ignores browser shortcuts like Ctrl+L', async () => {
    vi.spyOn(HTMLMediaElement.prototype, 'play').mockResolvedValue();
    render(<Feed reels={[reel]} photo={null} />);
    await act(async () => {});
    vi.mocked(fetch).mockClear();
    fireEvent.keyDown(window, { key: 'l', ctrlKey: true });
    fireEvent.keyDown(window, { key: 'l', metaKey: true });
    expect(fetch).not.toHaveBeenCalled();
    fireEvent.keyDown(window, { key: 'l' });
    expect(fetch).toHaveBeenCalledWith('/api/reels/demo/like', expect.objectContaining({ method: 'POST' }));
  });
});

describe('site url', () => {
  it('prefers NEXT_PUBLIC_SITE_URL, then the Vercel production domain', () => {
    expect(siteUrl({ NEXT_PUBLIC_SITE_URL: 'https://a.dev' })).toBe('https://a.dev');
    expect(siteUrl({ VERCEL_PROJECT_PRODUCTION_URL: 'jason.vercel.app' })).toBe('https://jason.vercel.app');
    expect(siteUrl({})).toBe('http://localhost:3000');
  });
});
