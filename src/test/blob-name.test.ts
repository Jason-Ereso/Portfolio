import { describe, expect, it } from 'vitest';
import { blobPath, isCurrent } from '../../scripts/blob-name.mjs';

describe('blob naming', () => {
  it('puts a content hash in the path so a re-encoded video gets a new URL', () => {
    const a = blobPath('yumchi', 'mp4', Buffer.from('one'));
    const b = blobPath('yumchi', 'mp4', Buffer.from('two'));
    expect(a).toMatch(/^reels\/yumchi-[0-9a-f]{10}\.mp4$/);
    expect(a).not.toBe(b);
  });
  it('treats an uploaded URL as current only when its hash matches the file', () => {
    const path = blobPath('yumchi', 'mp4', Buffer.from('one'));
    expect(isCurrent(`https://x.public.blob.vercel-storage.com/${path}`, path)).toBe(true);
    expect(isCurrent(`https://x.public.blob.vercel-storage.com/${blobPath('yumchi', 'mp4', Buffer.from('two'))}`, path)).toBe(false);
    expect(isCurrent('/media/yumchi.mp4', path)).toBe(false);
    expect(isCurrent(undefined, path)).toBe(false);
  });
});
