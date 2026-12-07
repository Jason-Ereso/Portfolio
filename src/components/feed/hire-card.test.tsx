// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { hireHref } from '@/lib/profile';
import { RESUME_FILES } from '@/lib/resume';
import { Feed } from './Feed';
import { feedSlides } from './slides';

const mk = (i: number) => ({
  slug: `r${i}`, brand: 'YumChi', title: `Reel ${i}`, category: 'ads' as const, caption: 'c', pinned: 'p',
  src: `/media/r${i}.mp4`, poster: `/media/r${i}.jpg`, width: 1080, height: 1920, duration: 30,
});
const reels = (n: number) => Array.from({ length: n }, (_, i) => mk(i));

let observe: (entries: Partial<IntersectionObserverEntry>[]) => void = () => {};
beforeEach(() => {
  vi.stubGlobal('fetch', vi.fn(async () => new Response('{}', { status: 200 })));
  vi.stubGlobal('IntersectionObserver', class {
    constructor(cb: (e: Partial<IntersectionObserverEntry>[]) => void) { observe = cb; }
    observe() {} disconnect() {}
  });
  Element.prototype.scrollIntoView = vi.fn();
  vi.spyOn(HTMLMediaElement.prototype, 'play').mockResolvedValue();
  vi.spyOn(HTMLMediaElement.prototype, 'pause').mockImplementation(() => {});
});
afterEach(() => { cleanup(); vi.unstubAllGlobals(); vi.restoreAllMocks(); });

const show = (el: Element) => act(() => observe([{ isIntersecting: true, intersectionRatio: 1, boundingClientRect: { height: 800 } as DOMRect, target: el }]));

describe('feedSlides', () => {
  it('puts a hire card after reel 4, then after every 8 more, never last', () => {
    const slides = feedSlides(reels(54));
    const after = slides.flatMap((s, i) => (s.kind === 'hire' ? [Number((slides[i - 1] as { reel: { slug: string } }).reel.slug.slice(1))] : []));
    expect(after).toEqual([3, 11, 19, 27, 35, 43, 51]);
    expect(slides.at(-1)!.kind).toBe('reel');
    expect(slides).toHaveLength(54 + 7);
  });
  it('adds no card when it would be the last slide', () => {
    expect(feedSlides(reels(4)).some((s) => s.kind === 'hire')).toBe(false);
  });
});

describe('hire card', () => {
  it('offers email, packages and the resume, with no prices', () => {
    render(<Feed reels={reels(6)} photo={null} />);
    const card = screen.getByRole('region', { name: 'Hire me' });
    expect(within(card).getByRole('link', { name: 'Email me' }).getAttribute('href')).toBe(hireHref);
    const pk = within(card).getByRole('link', { name: 'Ask about packages' }).getAttribute('href')!;
    expect(pk).toMatch(/^mailto:/);
    expect(decodeURIComponent(pk)).toContain('Asking about your editing packages');
    const cv = within(card).getByRole('link', { name: 'Download resume' });
    expect(cv.getAttribute('href')).toBe(RESUME_FILES.pdf);
    expect(cv.hasAttribute('download')).toBe(true);
    expect(card.textContent).not.toMatch(/₱|\$|PHP/);
  });
  it('on screen, it pauses every reel, keeps the URL and ignores the like key', async () => {
    const replace = vi.spyOn(window.history, 'replaceState');
    const { container } = render(<Feed reels={reels(6)} photo={null} />);
    await act(async () => {});
    show(container.querySelector('[data-index="2"]')!);
    expect(replace).toHaveBeenLastCalledWith(null, '', '/reel/r2');
    vi.mocked(HTMLMediaElement.prototype.play).mockClear();
    vi.mocked(fetch).mockClear();
    show(screen.getByRole('region', { name: 'Hire me' }));
    expect(HTMLMediaElement.prototype.play).not.toHaveBeenCalled();
    expect(replace).toHaveBeenLastCalledWith(null, '', '/reel/r2');
    fireEvent.keyDown(window, { key: 'l' });
    expect(fetch).not.toHaveBeenCalled();
  });
});

describe('deep links past a card', () => {
  it('opens on the linked reel, not one slide off', () => {
    render(<Feed reels={reels(6)} startSlug="r4" photo={null} />);
    const target = vi.mocked(Element.prototype.scrollIntoView).mock.contexts[0] as Element;
    expect(target.getAttribute('aria-label')).toBe('Reel 4 for YumChi');
  });
});
