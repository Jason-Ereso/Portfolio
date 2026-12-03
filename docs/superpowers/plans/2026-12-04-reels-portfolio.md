# Reels Portfolio Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A Reels-style video portfolio for Jason Ereso (feed, likes, comments, share, profile, resume) deployed on Vercel, plus a separate creative-role resume (PDF/DOCX).

**Architecture:** Next.js App Router app. Videos are pre-encoded locally with ffmpeg and uploaded to Vercel Blob; a generated `content/reels.json` manifest drives every page. Likes and comments live in Neon Postgres behind route handlers; pure logic (names, filter, rate limits) sits in `lib/` with unit tests.

**Tech Stack:** Next.js 16, React 19, TypeScript, CSS Modules, `@neondatabase/serverless`, `@vercel/blob`, `obscenity`, Vitest, ffmpeg, Python + pywin32 (resume build, existing approach).

**Spec:** `docs/superpowers/specs/2026-12-04-reels-portfolio-design.md`

## Global Constraints

- Display name "Jason Ereso", handle `@jasonereso`; avatar = "JE" monogram until `public/avatar.jpg` exists.
- Brand names only — never the individual contact names from source folder names.
- No Instagram name/logo; no Inter, Roboto, Space Grotesk; no emoji-as-icons; custom SVG icons.
- Clean (no-watermark) source used when both versions exist.
- Encode: H.264, long side ≤ 1280, CRF ~26, `+faststart`, AAC 128k; target 5–10 MB/reel.
- Comments: body 1–500 chars, names ≤ 24 chars, links rejected, profanity (EN + Filipino) rejected, 5 comments / 10 min per ip_hash; 60 like toggles / min.
- Resume: "Video Editor · Part-time / Freelance · 2022 – Present"; no invented months or metrics.
- Raw videos never enter the repo (`.gitignore` `media-out/`, `*.mp4`).

## Review Focus

1. Autoplay on iOS Safari: videos need `muted playsInline`; a tap must unmute without restarting — test in Task 5 via `playsInline`/`muted` attribute assertions.
2. Filter evasion: spaced/leet profanity ("p u t a", "sh1t") and Filipino words inside names — tested in Task 3.
3. Visitor with cookies blocked: like/comment must still work for the request (server issues a fresh id) and never 500 — tested in Task 4.
4. DB unreachable / missing `DATABASE_URL` locally: feed still renders with zero counts — tested in Task 4 (`getStats` returns `{}` on error).
5. Deep link to an unknown slug `/reel/does-not-exist` → 404, not a crashed feed — tested in Task 5.

---

### Task 1: Scaffold repo

**Files:** Create `reels-portfolio/` via `create-next-app` (TS, App Router, no Tailwind, `src/` dir, ESLint), `.gitignore` additions, `vitest.config.ts`, move spec into `docs/superpowers/specs/`.

- [ ] `npx create-next-app@latest reels-portfolio --ts --app --src-dir --eslint --no-tailwind --import-alias "@/*" --use-npm` (run in `F:\Projects\Portfolio`, then copy this plan back in).
- [ ] Install: `npm i @neondatabase/serverless @vercel/blob obscenity` and `npm i -D vitest`. Add `"test": "vitest run"`.
- [ ] `git init`, `.gitignore` += `media-out/`, `*.mp4`, `.env*.local`.
- [ ] Run `npm run build` → succeeds. Commit `chore: scaffold next app`.

### Task 2: Media pipeline + manifest

**Files:** Create `content/reels.source.json`, `scripts/encode.mjs`, `scripts/upload.mjs`, `src/lib/reels.ts`, `src/lib/reels.test.ts`.

**Interfaces — Produces:**
```ts
export type Category = 'ecom' | 'ugc' | 'ai' | 'travel' | 'talking-head';
export interface Reel { slug: string; brand: string; title: string; category: Category;
  caption: string; pinned: string; tools: string[]; src: string; poster: string;
  width: number; height: number; duration: number; }
export function getReels(): Reel[];            // manifest order
export function getReel(slug: string): Reel | undefined;
export const CATEGORIES: { id: Category; label: string }[];
```
`reels.source.json` entries: `{ slug, file (path relative to the source folder), brand, title, category, caption, pinned, tools }`. The pinned comment is drafted from the file name (brief + format + tools) for Jason to edit.

- [ ] Test: `getReels()` returns unique slugs; every reel has `src`/`poster` starting `https://`; `getReel('nope')` is `undefined`.
- [ ] `encode.mjs <sourceDir>`: for each entry → `media-out/<slug>.mp4` (constraints above) + `media-out/<slug>.jpg` (frame at 1s, ≤ 720 wide). Skip if output newer than source. Prints MB per file and total.
- [ ] `upload.mjs`: needs `BLOB_READ_WRITE_TOKEN`; `put('reels/<slug>.mp4', …, { access: 'public', addRandomSuffix: false, allowOverwrite: true })`; ffprobe width/height/duration; writes `content/reels.json`. Before the token exists, `--local` writes the manifest with `/media/<slug>.mp4` paths served from `public/media` (gitignored) so dev works.
- [ ] Run encode on all ~45 → total ≤ 450 MB. Tests pass. Commit `feat: media pipeline and manifest`.

### Task 3: Comment rules (pure logic)

**Files:** Create `src/lib/names.ts`, `src/lib/moderation.ts`, `src/lib/words-fil.ts`, tests beside each.

**Interfaces — Produces:**
```ts
export function anonName(rand?: () => number): string;   // "APlayfulCat" / "AnElegantOtter"
export type Verdict = { ok: true; value: string } | { ok: false; reason: 'empty' | 'too_long' | 'link' | 'profanity' };
export function checkBody(input: string): Verdict;        // trims, 1–500
export function checkName(input: string): Verdict;        // trims, ≤ 24, empty → {ok:false,'empty'}
```
- [ ] Tests: `anonName` matches `/^An?[A-Z][a-z]+[A-Z][a-z]+$/` and uses "An" before vowels; `checkBody('nice cut!')` ok; `checkBody('x'.repeat(501))` too_long; `checkBody('see www.spam.com')` and `'http://x.co'` → link; `'fuck'`, `'sh1t'`, `'putang ina'`, `'p u t a'`, `'gago'`, `'tangina mo'` → profanity; `'Scunthorpe'`, `'class assignment'`, `'pakyu'`→profanity but `'pakyaw'` ok; `checkName('Gago')` → profanity.
- [ ] Implement with `obscenity` English dataset + recommended transformers, plus a Filipino pattern list in `words-fil.ts` matched after collapsing spaces/punctuation and mapping leet (`1→i, 0→o, 3→e, 4→a, @→a, $→s`).
- [ ] Tests pass. Commit `feat: anonymous names and comment moderation`.

### Task 4: Database + API

**Files:** Create `db/schema.sql` (exact SQL from the spec), `scripts/migrate.mjs`, `src/lib/db.ts`, `src/lib/visitor.ts`, `src/app/api/reels/[slug]/comments/route.ts`, `src/app/api/reels/[slug]/like/route.ts`, `src/app/api/stats/route.ts`, `src/app/api/admin/comments/route.ts`, tests for route handlers with `db.ts` mocked.

**Interfaces — Produces:**
```ts
// db.ts
export interface CommentRow { id: number; author: string; isAnon: boolean; body: string; createdAt: string; }
export function listComments(slug: string, before?: number): Promise<CommentRow[]>; // 20, newest first, not hidden
export function addComment(c: { slug; author; isAnon; body; ipHash }): Promise<CommentRow>;
export function recentCommentCount(ipHash: string, minutes: number): Promise<number>;
export function toggleLike(slug: string, visitorId: string): Promise<{ liked: boolean; count: number }>;
export function getStats(visitorId?: string): Promise<Record<string, { likes: number; comments: number; liked: boolean }>>; // {} on any error
// visitor.ts
export function getVisitor(req): { id: string; name?: string; isNew: boolean }; // cookies vid, vname
export function ipHash(req): string; // sha256(IP_SALT + x-forwarded-for first hop)
```
HTTP: `POST comments {name?: string, body}` → 201 `CommentRow` | 400 `{error: reason}` | 429. Empty name → reuse `vname` cookie if it is an anon name, else `anonName()`; set `vname`. `POST like` → `{liked, count}`. Unknown slug → 404 on all. Admin: `Authorization: Bearer ${ADMIN_TOKEN}`; `GET` all incl. hidden, `PATCH {id, hidden}`, `DELETE {id}`; wrong token → 401.

- [ ] Tests: 400 profanity, 400 link, 429 at 6th comment, 404 unknown slug, anon name assigned and cookie set, no-cookie like request still 200 with new `vid`, admin 401 without token, `getStats` returns `{}` when query throws.
- [ ] Implement; `migrate.mjs` runs `schema.sql` against `DATABASE_URL`.
- [ ] Tests pass. Commit `feat: comments, likes, admin api`.

### Task 5: Feed UI

Load the frontend-design skill first; pick fonts/colors per spec "Visual direction".

**Files:** Create `src/app/layout.tsx` (fonts via `next/font`), `src/app/globals.css` (tokens), `src/app/page.tsx`, `src/app/reel/[slug]/page.tsx` (`notFound()` on unknown slug, `generateMetadata` with poster OG image), `src/components/feed/{Feed,ReelCard,ActionRail,CommentsSheet,ShareMenu,DetailsSheet,HeartBurst}.tsx` + CSS modules, `src/components/icons.tsx`, `src/components/SideNav.tsx`, `src/components/Avatar.tsx`.

**Interfaces — Consumes:** `getReels`, `getReel`, API routes from Task 4. **Produces:** `<Feed reels={Reel[]} startSlug?: string />`.

- [ ] Behavior: scroll-snap; IntersectionObserver threshold 0.6 plays one reel; `muted playsInline loop`, `preload` = `auto` for current + next else `none`; global mute toggle; tap = pause/play, double-tap = like + burst; progress bar; letterbox non-9:16 over blurred poster; URL updates to `/reel/<slug>` via `history.replaceState`; ArrowUp/ArrowDown keys move between reels; comments sheet (pinned OP first with "Author" badge, load more, composer with optional name, shows server error reasons as friendly text); share via `navigator.share` else menu (copy link, email, Messenger, WhatsApp, X).
- [ ] Test (Vitest + Testing Library on `ReelCard`): video has `muted` and `playsInline`; Like click calls `/api/reels/<slug>/like`. `/reel/does-not-exist` returns 404 (`npm run build && npm start`, curl → 404).
- [ ] Commit `feat: reels feed`.

### Task 6: Profile + resume page + creative resume files

**Files:** Create `src/app/profile/page.tsx`, `src/app/resume/page.tsx`, `src/components/profile/*`, `content/resume.creative.json`, `resume-build/build_resume.py` (copy of the existing script, parameterized: `python build_resume.py <json> <outBase>`), outputs `public/resume/Jason_Ereso_Video_Editor_Resume.{pdf,docx}`.

- [ ] `resume.creative.json` uses the existing schema (`name, contact, links, summary, skills, experience, projects, education, certifications`). Experience: "Video Editor & Social Media Creative — Freelance / Part-time — 2022 – Present" (bullets: short-form ads 1:1/9:16, UGC, hook/variant scripts e.g. 3-variant strategy, Meta ad creatives, AI-assisted production, brands list) + current software role (condensed from existing resume). Skills groups: Video Editing & Motion; Design & Photo; AI Production; Social & Marketing; Formats. Education from existing resume.
- [ ] Profile: avatar, name, handle, bio, stats (reels count from manifest, brand count, "4+ yrs"), Hire me (mailto) + Resume buttons, category highlights filtering a 3-col poster grid linking `/reel/<slug>`, Skills & Tools block.
- [ ] `/resume` renders the JSON with print CSS and download links.
- [ ] Build resume files; open PDF, check it fits 1–2 pages. Commit `feat: profile and creative resume`.

### Task 7: Verify, admin page, ship prep

**Files:** Create `src/app/admin/page.tsx` (token entered client-side, kept in sessionStorage), `README.md` (setup: Neon via Vercel Marketplace, Blob store, env vars `DATABASE_URL`, `BLOB_READ_WRITE_TOKEN`, `ADMIN_TOKEN`, `IP_SALT`; encode/upload/migrate commands).

- [ ] `npm test`, `npm run lint`, `npm run build` all pass.
- [ ] Browser check (mobile 375×812 + desktop): autoplay switches on scroll, unmute, like persists on reload, comment posts / rejected profanity shows message, share link opens right reel, profile grid filters, resume downloads.
- [ ] Commit `feat: admin moderation and readme`. Then push to GitHub (needs Jason's GitHub account/CLI) and Jason runs `/send-to-project` to create the Claude Project with this repo attached.
