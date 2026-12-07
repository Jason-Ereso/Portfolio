// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Feed } from './Feed';
import { ReelCard } from './ReelCard';

const reel = {
  slug: 'demo', brand: 'YumChi', title: 'Demo', category: 'ads' as const, caption: 'c', pinned: 'p',
  src: '/media/demo.mp4', poster: '/media/demo.jpg', width: 1080, height: 1920, duration: 30,
};
const props = (over = {}) => ({
  index: 0, reel, photo: null, active: true, near: true, preload: true, muted: false, volume: 1,
  onToggleMute: vi.fn(), onForceMute: vi.fn(), onVolume: vi.fn(),
  stats: { likes: 0, comments: 0, liked: false }, onLike: vi.fn(), onOpen: vi.fn(), ...over,
});

beforeEach(() => {
  vi.stubGlobal('fetch', vi.fn(async () => new Response('{}', { status: 200 })));
  vi.stubGlobal('IntersectionObserver', class { observe() {} disconnect() {} });
  Element.prototype.scrollIntoView = vi.fn();
  vi.spyOn(HTMLMediaElement.prototype, 'play').mockResolvedValue();
  vi.spyOn(HTMLMediaElement.prototype, 'pause').mockImplementation(() => {});
});
afterEach(() => { cleanup(); vi.unstubAllGlobals(); vi.restoreAllMocks(); });

describe('volume', () => {
  it('applies the shared volume to the video', () => {
    const { container } = render(<ReelCard {...props({ volume: 0.5 })} />);
    expect(container.querySelector('video')!.volume).toBe(0.5);
  });
  it('the slider reports a new volume and unmutes the video inside the gesture', () => {
    const p = props({ muted: true });
    const { container } = render(<ReelCard {...p} />);
    fireEvent.change(screen.getByRole('slider', { name: 'Volume' }), { target: { value: '0.4' } });
    expect(p.onVolume).toHaveBeenCalledWith(0.4);
    expect(container.querySelector('video')!.muted).toBe(false);
  });
  it('the slider shows 0 while muted', () => {
    render(<ReelCard {...props({ muted: true, volume: 0.8 })} />);
    expect((screen.getByRole('slider', { name: 'Volume' }) as HTMLInputElement).value).toBe('0');
  });
});

describe('seek', () => {
  it('jumps the video to the chosen time and reads it out', () => {
    const { container } = render(<ReelCard {...props()} />);
    const seek = screen.getByRole('slider', { name: 'Seek' });
    fireEvent.change(seek, { target: { value: '12' } });
    expect(container.querySelector('video')!.currentTime).toBe(12);
    expect(seek.getAttribute('aria-valuetext')).toBe('0:12 of 0:30');
  });
});

describe('feed sound state', () => {
  it('volume 0 mutes every reel and raising it unmutes', async () => {
    render(<Feed reels={[reel]} photo={null} />);
    await act(async () => {});
    const volume = screen.getByRole('slider', { name: 'Volume' });
    fireEvent.change(volume, { target: { value: '0.6' } });
    expect(screen.getByRole('button', { name: 'Turn sound off' })).toBeTruthy();
    fireEvent.change(volume, { target: { value: '0' } });
    expect(screen.getByRole('button', { name: 'Turn sound on' })).toBeTruthy();
  });
});
