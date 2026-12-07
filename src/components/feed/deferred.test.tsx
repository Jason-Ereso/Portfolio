// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { renderToString } from 'react-dom/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Feed } from './Feed';
import { ReelCard } from './ReelCard';
import { Sheet } from './Sheet';

const mk = (slug: string) => ({
  slug, brand: 'YumChi', title: slug, category: 'ads' as const, caption: 'c', pinned: 'p',
  src: `/media/${slug}.mp4`, poster: `/media/${slug}.jpg`, width: 1080, height: 1920, duration: 30,
});
const reel = mk('demo');
const json = (v: unknown) => new Response(JSON.stringify(v), { status: 200, headers: { 'content-type': 'application/json' } });

beforeEach(() => {
  vi.stubGlobal('fetch', vi.fn(async () => json({})));
  vi.stubGlobal('IntersectionObserver', class { observe() {} disconnect() {} });
  Element.prototype.scrollIntoView = vi.fn();
  vi.spyOn(HTMLMediaElement.prototype, 'play').mockResolvedValue();
  vi.spyOn(HTMLMediaElement.prototype, 'pause').mockImplementation(() => {});
});
afterEach(() => { cleanup(); vi.unstubAllGlobals(); vi.restoreAllMocks(); });

const props = (over = {}) => ({
  index: 0, reel, photo: null, active: true, near: true, preload: true, muted: true,
  onToggleMute: vi.fn(), onForceMute: vi.fn(), volume: 1, onVolume: vi.fn(), stats: { likes: 12, comments: 0, liked: false }, onLike: vi.fn(), onOpen: vi.fn(), ...over,
});

describe('reel controls for assistive tech and mouse users', () => {
  it('has exactly one sound control in the accessibility tree', () => {
    render(<ReelCard {...props()} />);
    expect(screen.getAllByRole('button', { name: 'Turn sound on' })).toHaveLength(1);
  });
  it('has a visible pause button', () => {
    vi.spyOn(HTMLMediaElement.prototype, 'paused', 'get').mockReturnValue(false); // jsdom never plays
    render(<ReelCard {...props()} />);
    fireEvent.click(screen.getByRole('button', { name: 'Pause video' }));
    expect(HTMLMediaElement.prototype.pause).toHaveBeenCalled();
  });
  it('reads the like count on the like button', () => {
    render(<ReelCard {...props()} />);
    const b = screen.getByRole('button', { name: 'Like, 12 likes' });
    expect(b.getAttribute('aria-pressed')).toBe('false');
  });
});

describe('sheet focus trap', () => {
  it('wraps Tab from the last control to the first and Shift+Tab back', () => {
    render(<Sheet title="T" onClose={() => {}}><button type="button">Last</button></Sheet>);
    const first = screen.getByRole('button', { name: 'Close' });
    const last = screen.getByRole('button', { name: 'Last' });
    last.focus();
    fireEvent.keyDown(last, { key: 'Tab' });
    expect(document.activeElement).toBe(first);
    fireEvent.keyDown(first, { key: 'Tab', shiftKey: true });
    expect(document.activeElement).toBe(last);
  });
});

describe('likes', () => {
  it('a slow earlier response does not overwrite a newer like state', async () => {
    const pending: ((r: Response) => void)[] = [];
    vi.mocked(fetch).mockImplementation(async (url) =>
      String(url).endsWith('/like') ? new Promise<Response>((res) => pending.push(res)) : json({ demo: { likes: 0, comments: 0, liked: false } }));
    render(<Feed reels={[reel]} photo={null} />);
    await act(async () => {});
    fireEvent.click(screen.getByRole('button', { name: /^Like,/ })); // like
    fireEvent.click(screen.getByRole('button', { name: /^Like,/ })); // unlike
    await act(async () => { pending[1](json({ liked: false, count: 0 })); });
    await act(async () => { pending[0](json({ liked: true, count: 1 })); });
    expect(screen.getByRole('button', { name: /^Like,/ }).getAttribute('aria-pressed')).toBe('false');
  });
});

describe('deep links', () => {
  it('hides the feed until it has jumped to the linked reel', () => {
    const reels = [mk('a'), mk('b')];
    expect(renderToString(<Feed reels={reels} startSlug="b" photo={null} />)).toContain('data-positioning="true"');
    expect(renderToString(<Feed reels={reels} photo={null} />)).not.toContain('data-positioning');
    const { container } = render(<Feed reels={reels} startSlug="b" photo={null} />);
    expect(Element.prototype.scrollIntoView).toHaveBeenCalled();
    expect(container.querySelector('[data-positioning]')).toBeNull();
  });
});
