@AGENTS.md

# Jason Ereso: Reels Portfolio

Jason's video-editing portfolio, built as an Instagram Reels-style feed. Each reel is one of his edits, posted by him (@jasonereso). Visitors can like, comment and share. The site also has a profile page, a web resume, and an admin page for moderating comments.

Jason is a software engineer who edits video part-time (2022 to present). The site and resume are for video editor, social media manager and marketing roles.

- Live: https://www.jasonereso.xyz (Vercel project `jason-9254/portfolio`)
- Repo: https://github.com/Jason-Ereso/Portfolio (branch `main`; every push to `main` deploys to production)
- Design spec: `docs/superpowers/specs/2026-12-04-reels-portfolio-design.md`
- Build plan: `docs/superpowers/plans/2026-12-04-reels-portfolio.md`
- Hire card spec and plan: `docs/superpowers/specs/2026-12-08-hire-card-design.md`, `docs/superpowers/plans/2026-12-08-hire-card.md`
- What's done and what's next: `docs/HANDOFF.md`

## Stack

- Next.js 16.5 App Router with Turbopack and `cacheComponents: true`. Read `node_modules/next/dist/docs/` before changing routing or caching; see the gotchas below.
- React 19, TypeScript, CSS Modules. No Tailwind and no UI kit.
- Fonts via `next/font`: Big Shoulders (display, the vertical name "spine") and Schibsted Grotesk (body).
- Neon Postgres via `@neondatabase/serverless` for comments and likes. The schema is `db/schema.sql`.
- Vercel Blob (a **public** store) for videos and posters.
- `obscenity` plus a custom Filipino word list for the comment filter.
- Vitest, Testing Library, and PGlite, which runs the real SQL in tests.

## Commands

```bash
npm run dev        # local dev; without DATABASE_URL, likes and comments show as offline
npm test           # unit, API, components, Postgres via PGlite
npm run lint
npm run build
node --env-file=.env.local scripts/migrate.mjs     # apply db/schema.sql to Neon
node scripts/encode.mjs "../video-photo editor portoflio"   # source videos -> media-out/
node --env-file=.env.local scripts/upload.mjs      # media-out/ -> Blob, rewrites content/reels.json
node scripts/upload.mjs --local                    # media-out/ -> public/media for offline dev
python resume-build/build_resume.py content/resume.creative.json public/resume/Jason_Ereso_Video_Editor_Resume --public
```

Run `npm test`, `npm run lint` and `npm run build` before any commit. Fixing a bug starts with a failing test.

## Where things live

- `content/reels.source.json`: the list of live reels (36), in display order (slug, brand, title, category, caption, pinned comment). Edit it, then run `upload.mjs` again to regenerate `content/reels.json`, which is generated. Don't hand-edit `reels.json`. Reordering only changes `reels.json`'s order: blobs are named by content hash, so nothing is re-uploaded.
- `content/reels.parked.json`: 16 reels hidden from the site for now. Each entry has `after` (the reel it followed), `source` (its `reels.source.json` entry) and `hosted` (its `reels.json` entry, with Blob URLs). How to restore one is in the file's `note` and in HANDOFF. A test in `src/lib/reels.test.ts` checks that parked reels stay off the site and can be put back.
- `content/resume.creative.json`: resume data, used by both `/resume` and the PDF/DOCX builder.
- `src/lib/profile.ts`: name, handle, bio, email, LinkedIn, and the `mailto:` links for hiring (`hireHref`) and packages (`packagesHref`).
- `src/lib/moderation.ts` and `src/lib/words-fil.ts`: the comment filter.
- `src/lib/db.ts`: all SQL.
- `src/lib/visitor.ts`: visitor cookies (`vid` for likes, `vanon` for the generated anonymous name) and the IP hash.
- `src/lib/request.ts`: `guardWrite` (JSON only, same origin only).
- `src/proxy.ts`: returns a 404 for unknown `/reel/<slug>`. A streamed page has already sent its 200 before `notFound()` runs, so the check has to happen here.
- `src/components/feed/`: the feed, the reel card, and the comment, share and details sheets.
  - `ReelCard.tsx`: the volume slider (slides out of the sound button on hover, mouse devices only; one volume shared across reels, 0 mutes) and the seek bar (click or drag, arrow keys when focused).
  - `slides.ts` and `HireCard.tsx`: the "Need edits like these?" card, placed after reel 4 and then after every 8 more, never last. It has Email me, Ask about packages (no prices) and Download resume. While it's on screen no reel plays and the URL doesn't change.
- `src/app/admin`: comment moderation, protected by `ADMIN_TOKEN`.
- `public/avatar.jpg`: the profile photo, a 640 px square crop of Jason's headshot. Deleting it brings back the "JE" monogram.
- `.claude/agents/`: project subagents for Claude Code (code-reviewer, planner, test-writer, security-auditor, docs-writer).
- On Jason's PC the repo is `F:\Projects\Portfolio\reels-portfolio`. The source videos are in the sibling folder `F:\Projects\Portfolio\video-photo editor portoflio` (the misspelling is the real folder name). `content/sources.local.json` maps each slug to its source file there.

## Rules Jason set, and decisions made with him

- **Brand names only.** Never show client contact-person names. The source folders are named after people ("CLIENT 14_ <name>"). That's why `content/sources.local.json` is gitignored, and a test checks that no such name appears in any reel text.
- **Private files never get committed:** `content/sources.local.json`, `content/resume.private.json` (phone number), `.env*`, `tokens.txt`, `media-out/`, `public/media/`, and video files. These were scrubbed from git history once already. Don't bring them back.
- **Don't invent anything on the resume.** The editing experience is "2022 – Present, part-time" with no months and no made-up metrics. Jason said dates can be filled in later.
- **No fake visitor comments.** Each reel has one pinned comment from Jason instead, a short case study. These are drafts and Jason edits them.
- **Comments:** anyone can comment under a name they choose, or anonymously under a generated name like "APlayfulCat" (An/A + Adjective + Animal). Links, English and Filipino profanity (including spaced and leetspeak spellings), and the names "Jason Ereso" and "@jasonereso" are rejected. The limits are 5 comments per 10 minutes per IP hash and 60 likes per minute. Ordinary phrases like "Hayop sa galing" and "leche flan" must still get through, and there are tests for that.
- **Feed order:** the real estate reels lead the feed, in this order: `real-estate-highlights`, `modern-home-walkthrough`, `property-tour`, `rc-north-pad-villas`. This is at Jason's request, to target real estate editing roles. `real-estate-highlights` (the reel that opens on Jason's name) always comes first, and a test in `src/lib/reels.test.ts` enforces this. Add new reels after it, and keep the real estate group first unless he says otherwise.
- **Parked reels:** 16 reels are hidden for now in `content/reels.parked.json` (see HANDOFF). Remind Jason to bring them back; don't delete their Blob files.
- **Reel gestures:** tap toggles sound (as on Instagram), double-tap likes, and press-and-hold pauses.
- **Design:** dark plum and paper with a marigold accent (`#17141f`, `#221d2c`, `#2e2839`, `#f3eee6`, `#9c93a8`, `#f5b82e`). Jason asked for no AI-slop UI or fonts, so keep that direction and don't add generic gradients, card grids or default fonts.
- **Resume skills** must match the tools he uses: Premiere Pro, After Effects, CapCut, Photoshop, Canva, Meta Ads, Higgsfield, HeyGen, ElevenLabs and Google Flow.

## Environment

These are set in Vercel (`Settings → Environment Variables`):

- `DATABASE_URL`: Neon, from the `neon-aquamarine-flame` integration.
- `BLOB_READ_WRITE_TOKEN` and `BLOB_STORE_ID`: the public Blob store.
- `ADMIN_TOKEN`: the password for `/admin`. It's marked Sensitive, so it can't be read back. Jason keeps it in his password manager. To change it, edit it in Vercel and redeploy.
- `IP_SALT`: the salt for visitor IP hashes.
- `NEXT_PUBLIC_SITE_URL` is optional. Without it, the site falls back to `VERCEL_PROJECT_PRODUCTION_URL`.

For local scripts, `npx vercel env pull .env.local` does **not** fetch Sensitive values. Copy `DATABASE_URL` and `BLOB_READ_WRITE_TOKEN` into `.env.local` by hand from the store pages in Vercel's Storage tab.

## Gotchas we hit

- Cache Components: the segment configs `dynamic` and `dynamicParams` aren't supported, reading `params` needs a `<Suspense>` boundary, and `new Date()` can't run during prerender. That's why the profile says "editing since 2022" instead of computing years.
- `@vercel/blob` prefers a linked project's OIDC token over `BLOB_READ_WRITE_TOKEN`, and that token fails for the development environment. `upload.mjs` passes `token` explicitly; keep it that way.
- The Blob store must be **public**. A private store can't serve video to visitors, and a store's access setting can't be changed after it's created.
- The `IntersectionObserver` in `Feed.tsx` ignores entries with zero height. Without that, it picks the last reel on load.
- Git on this PC: the global `credential.helper` is set to the old `manager-core`. Push with `git -c credential.helper= -c credential.helper=manager push`, or have Jason fix it with `git config --global credential.helper manager`.
- `next dev` writes `AGENTS.md` again on its own. Commit it as it is.
- Claude can't push to GitHub from a claude.ai/Cowork session: the shell on Jason's PC may clone and fetch but not push, and the Claude GitHub App isn't installed on this repo. Commit locally, then Jason pushes from his own terminal with the command above.
- `node_modules` is installed on Windows, so `npm test` fails in the Linux shell Cowork runs on Jason's PC (missing rolldown binding). Run tests in Jason's own terminal; don't reinstall `node_modules` from the Linux shell.
- That Linux shell has no global git identity. Commit with `git -c user.name="Jason Ereso" -c user.email="jason.ga.ereso@gmail.com" commit ...`, and request delete permission first, because git removes its own `.lock` files.
- Graphify (code graph MCP) indexes this repo as `Jason-Ereso/Portfolio` in workspace `jason-s-workspace-9dd3f8`. On the Free plan it indexes code and `README.md` only, not `docs/` or `CLAUDE.md`.
