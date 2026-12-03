// Usage: node scripts/encode.mjs "<source video folder>"
// Encodes every entry in content/reels.source.json to media-out/<slug>.mp4 + .jpg
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, statSync } from 'node:fs';
import path from 'node:path';

const srcDir = process.argv[2];
if (!srcDir) { console.error('usage: node scripts/encode.mjs <sourceDir>'); process.exit(1); }
const entries = JSON.parse(readFileSync('content/reels.source.json', 'utf8'));
// slug -> source file path. Kept out of git: the client folder names include private individuals' names.
const files = JSON.parse(readFileSync('content/sources.local.json', 'utf8'));
mkdirSync('media-out', { recursive: true });

const run = (args) => {
  const r = spawnSync('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', ...args], { stdio: 'inherit' });
  if (r.status !== 0) throw new Error(`ffmpeg failed: ${args.join(' ')}`);
};
const fresh = (out, src) => existsSync(out) && statSync(out).mtimeMs > statSync(src).mtimeMs;

let total = 0;
for (const e of entries) {
  const src = path.join(srcDir, files[e.slug] ?? '');
  if (!existsSync(src)) { console.error(`MISSING ${e.slug}: ${src}`); process.exitCode = 1; continue; }
  const mp4 = `media-out/${e.slug}.mp4`;
  const jpg = `media-out/${e.slug}.jpg`;
  // long side <= 1280, even dimensions, never upscale
  const scale = "scale='if(gte(iw,ih),min(1280,iw),-2)':'if(gte(iw,ih),-2,min(1280,ih))'";
  if (!fresh(mp4, src)) {
    run(['-i', src, '-vf', scale, '-fpsmax', '30', '-c:v', 'libx264', '-preset', 'slow', '-crf', '26',
      '-maxrate', '2500k', '-bufsize', '5000k', '-pix_fmt', 'yuv420p', '-profile:v', 'high',
      '-c:a', 'aac', '-b:a', '128k', '-ac', '2', '-movflags', '+faststart', mp4]);
  }
  if (!fresh(jpg, src)) {
    run(['-ss', '1', '-i', src, '-frames:v', '1', '-vf', "scale='min(720,iw)':-2", '-q:v', '4', jpg]);
  }
  const mb = statSync(mp4).size / 1048576;
  total += mb;
  console.log(`${e.slug.padEnd(30)} ${mb.toFixed(1)} MB`);
}
console.log(`TOTAL ${total.toFixed(0)} MB across ${entries.length} reels`);
