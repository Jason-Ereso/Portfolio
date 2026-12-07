// @vitest-environment jsdom
import { Activity } from 'react';
import { cleanup, render } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ReelCard } from './ReelCard';

const reel = {
  slug: 'demo', brand: 'YumChi', title: 'Demo', category: 'ads' as const, caption: 'c', pinned: 'p',
  src: '/media/demo.mp4', poster: '/media/demo.jpg', width: 1080, height: 1920, duration: 30,
};
const props = {
  index: 0, reel, photo: null, active: true, near: true, preload: true, muted: false,
  onToggleMute: vi.fn(), onForceMute: vi.fn(), volume: 1, onVolume: vi.fn(), stats: { likes: 0, comments: 0, liked: false }, onLike: vi.fn(), onOpen: vi.fn(),
};

beforeEach(() => {
  vi.spyOn(HTMLMediaElement.prototype, 'play').mockResolvedValue();
  vi.spyOn(HTMLMediaElement.prototype, 'pause').mockImplementation(() => {});
});
afterEach(() => { cleanup(); vi.restoreAllMocks(); });

// Next keeps the page you left mounted but hidden (React <Activity>), so a playing reel must stop itself.
describe('leaving the feed', () => {
  it('pauses the playing reel when its page is hidden by navigation', () => {
    const { rerender } = render(<Activity mode="visible"><ReelCard {...props} /></Activity>);
    vi.mocked(HTMLMediaElement.prototype.pause).mockClear();
    rerender(<Activity mode="hidden"><ReelCard {...props} /></Activity>);
    expect(HTMLMediaElement.prototype.pause).toHaveBeenCalled();
  });
  it('pauses when the feed unmounts', () => {
    const { unmount } = render(<ReelCard {...props} />);
    vi.mocked(HTMLMediaElement.prototype.pause).mockClear();
    unmount();
    expect(HTMLMediaElement.prototype.pause).toHaveBeenCalled();
  });
  it('plays again when the page is shown again', () => {
    const { rerender } = render(<Activity mode="hidden"><ReelCard {...props} /></Activity>);
    vi.mocked(HTMLMediaElement.prototype.play).mockClear();
    rerender(<Activity mode="visible"><ReelCard {...props} /></Activity>);
    expect(HTMLMediaElement.prototype.play).toHaveBeenCalled();
  });
});
