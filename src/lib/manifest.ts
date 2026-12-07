type Media = { slug: string; src: string; poster: string };

/**
 * On Vercel every reel must point at hosted media. Local /media paths come from
 * `upload.mjs --local` and would deploy a feed of black reels.
 */
export function assertHosted(reels: Media[], env: Record<string, string | undefined> = process.env): void {
  if (!env.VERCEL) return;
  const local = reels.filter((r) => !r.src.startsWith('https://') || !r.poster.startsWith('https://'));
  if (local.length)
    throw new Error(`content/reels.json has local media for ${local.map((r) => r.slug).join(', ')}. Run scripts/upload.mjs without --local and commit the result.`);
}
