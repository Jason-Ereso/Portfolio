// Usage:
//   node scripts/upload.mjs --local          copy media-out/ to public/media and write content/reels.json (dev)
//   BLOB_READ_WRITE_TOKEN=... node scripts/upload.mjs   upload to Vercel Blob and write content/reels.json
//   Files are named by content hash, so only new or re-encoded videos are uploaded.
import { spawnSync } from 'node:child_process';
import { copyFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { blobPath, isCurrent } from './blob-name.mjs';

const local = process.argv.includes('--local');
const entries = JSON.parse(readFileSync('content/reels.source.json', 'utf8'));
const previous = existsSync('content/reels.json') ? JSON.parse(readFileSync('content/reels.json', 'utf8')) : [];
const prevBySlug = new Map(previous.map((r) => [r.slug, r]));

function probe(file) {
  const r = spawnSync('ffprobe', ['-v', 'error', '-select_streams', 'v:0', '-show_entries', 'stream=width,height:format=duration', '-of', 'json', file], { encoding: 'utf8' });
  const j = JSON.parse(r.stdout);
  return { width: j.streams[0].width, height: j.streams[0].height, duration: Math.round(Number(j.format.duration) * 10) / 10 };
}

let put;
if (!local) {
  if (!process.env.BLOB_READ_WRITE_TOKEN) { console.error('BLOB_READ_WRITE_TOKEN is not set (or pass --local)'); process.exit(1); }
  ({ put } = await import('@vercel/blob'));
} else {
  mkdirSync('public/media', { recursive: true });
}

const out = [];
for (const meta of entries) {
  const mp4 = `media-out/${meta.slug}.mp4`, jpg = `media-out/${meta.slug}.jpg`;
  if (!existsSync(mp4) || !existsSync(jpg)) { console.error(`not encoded yet: ${meta.slug}`); process.exitCode = 1; continue; }
  let src, poster;
  if (local) {
    copyFileSync(mp4, `public/media/${meta.slug}.mp4`);
    copyFileSync(jpg, `public/media/${meta.slug}.jpg`);
    src = `/media/${meta.slug}.mp4`; poster = `/media/${meta.slug}.jpg`;
  } else {
    const prev = prevBySlug.get(meta.slug);
    const opts = { access: 'public', addRandomSuffix: false, allowOverwrite: true };
    const upload = async (file, ext, contentType, current) => {
      const buf = readFileSync(file);
      const path = blobPath(meta.slug, ext, buf);
      if (isCurrent(current, path)) return current; // unchanged since the last upload
      return (await put(path, buf, { ...opts, contentType })).url;
    };
    src = await upload(mp4, 'mp4', 'video/mp4', prev?.src);
    poster = await upload(jpg, 'jpg', 'image/jpeg', prev?.poster);
  }
  out.push({ ...meta, src, poster, ...probe(mp4) });
  console.log(`ok ${meta.slug}`);
}
writeFileSync('content/reels.json', JSON.stringify(out, null, 2) + '\n');
console.log(`wrote content/reels.json (${out.length} reels)`);
