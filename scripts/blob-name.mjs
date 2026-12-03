import { createHash } from 'node:crypto';

/** Blob path with a content hash: a changed file gets a new URL, so no CDN copy goes stale. */
export function blobPath(slug, ext, buf) {
  return `reels/${slug}-${createHash('sha256').update(buf).digest('hex').slice(0, 10)}.${ext}`;
}

/** True when an existing manifest URL already points at this exact file. */
export function isCurrent(url, path) {
  return typeof url === 'string' && url.startsWith('https://') && url.endsWith(`/${path}`);
}
