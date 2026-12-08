# Handoff: where the Reels Portfolio stands

Last updated 2026-12-07. This note is for Jason and for any new Claude session, whether in Claude Code or the claude.ai Portfolio project. Read `CLAUDE.md` first for how the project works.

## What was asked for

1. A portfolio site in the spirit of engelbert-video-editor.netlify.app, but shaped like Instagram Reels. Every reel is one of Jason's edits, posted by him as the original poster, with like, comment and share buttons.
2. A separate resume for video editor, social media manager and marketing roles, with skills matching the tools he uses.
3. Hosting on Vercel, with a database for comments. Anyone can comment under their own name or a catchy generated name like "APlayfulCat", and offensive words are filtered.
4. No AI-slop UI or fonts.

## What's done

- **Live site:** https://www.jasonereso.xyz
  - All 52 edits are in the feed, compressed from 3.2 GB to 426 MB (H.264, 1280 px max on the long side, up to 30 fps) and served from a public Vercel Blob store.
  - Pages: the feed `/`, single reels `/reel/<slug>`, the profile `/profile` (stats, category filter, grid, skills), the resume `/resume` with PDF and DOCX downloads, and moderation at `/admin`.
  - The database is Neon Postgres. The tables are created, and comments and likes work end to end.
- **Code:** https://github.com/Jason-Ereso/Portfolio, branch `main`. All 80 tests pass, and lint and the build are clean.
- **Resume:**
  - The public copy (no phone number) is at `public/resume/`.
  - The private copy, with his phone number, is at `F:\Projects\Portfolio\resume\creative\`. It's on Jason's PC only.
- **Checks on the live site:** the pages load, a made-up reel link returns 404, videos play, liking works against the real database, and the filter rejects "p u t a".
- **Process:** design spec, then plan, then building with tests first, then a whole-project review by a separate reviewer, and one round of fixes.
  - The review found two serious bugs, both fixed: opening comments crashed the page when the browser blocked site storage, and "Gago!" got past the filter.
  - It also flagged four more problems, all fixed: an autoplay freeze on iOS, likes that could be inflated, a race in the rate limit, and private data in the git history (scrubbed).

## Decisions made without Jason

He should check these.

- Tap toggles sound (as on Instagram) instead of pausing. Hold pauses, and double-tap likes.
- The ad category is called "Ads" rather than "E-com Ads".
- The Monneth V1 and V2 reels use the watermarked exports, because no clean versions exist.
- No tool names appear in the pinned comments, because it's unknown which tool was used for which edit.
- The pinned comments are drafts, written from file names and video frames. Unverifiable claims were removed.
- Brands were identified from video frames: script-5 and script-9 are an aesthetic clinic, property-tour is a real estate agent, and Kuya Pabili is a delivery service in Bicol. The reel `christina-promo` was renamed `property-tour` because the old name was a person's name.
- The phone number appears only on the private resume.
- The profile says "editing since 2022" rather than a computed number of years.
- The resume lists editing as "2022 – Present, part-time" with no months or metrics. Jason said real dates can come later.

## Small issues fixed on 2026-12-07

These were left over from the final review and are now fixed, each with a test that failed first:

- A garbled `/reel/%E0...` link now gives a 404 instead of a 500.
- A slow like request that finishes late can no longer overwrite a newer like or unlike.
- `/admin` returns a 400 instead of a 500 for malformed JSON or a bad comment id.
- In production, commenting and liking return a 503 when `IP_SALT` is missing, instead of storing unsalted IP hashes. The client IP now comes from Vercel's own `x-vercel-forwarded-for` header first.
- Accessibility:
  - There's a visible pause/play button next to the sound button.
  - Screen readers now hear only one "Turn sound on" control, because the gesture surface is hidden from them.
  - The like button reads its count, for example "Like, 12 likes".
  - Tab stays inside open sheets.
- A Vercel build now fails if `content/reels.json` still has local `/media` paths (`src/lib/manifest.ts`).
- Shared reel links stay hidden until they've jumped to the right reel, so the first reel no longer flashes.

## Changes on 2026-12-07 (claude.ai session)

- **Real estate reels now lead the feed** (commit `77b2d17`, pushed by Jason): `property-tour`, `real-estate-montage`, `rc-north-pad-villas`, `cinematic-real-estate`, then the other 48 in their old order. Order only; no reel entry changed and no video was re-uploaded.
- **Source folder audit.** `video-photo editor portoflio` has 63 MP4s; 52 are on the site, and all 52 sources still exist. The 11 not used:
  - Watermarked copies of reels whose clean version is used: Easecox Platino, R&C North Pad, FiberHealth Plus, Pomes Foodhub, Monneth V3 REVISED A Carousel and B Lookbook.
  - Older version: Client 16 `SCRIPT 5 VIDEO` (the REVISE cut is used).
  - Identical copies: the Casa De Viajero and Ylocos files inside the Hernando folder, and `Performing Ecommerce Ads/Sample 1`, which is the same file as `AI generated/Sample 1` (used as `ai-sample-1`).
  - Not used and not a copy: Monneth `V3 Product Showcase (watermark center)`. Probably superseded by the REVISED cuts; Jason to confirm.
  - The 9 zips are the Drive downloads of the same folders. The Drive zip lists an empty `CLIENT 22_ Jennalyn` folder, so no Client 22 video was ever downloaded.
- **Graphify** is connected to this repo for code questions (see `CLAUDE.md`).

## Parked reels (bring back later)

On 2026-12-08 Jason hid 16 reels "for now" and asked to be reminded to bring them back: `madlocal-test`, `ai-sample-1` to `-3`, `ecom-sample-2`, `-3`, `-4`, `-7`, `-8`, `talking-head-1` to `-4`, `-6`, `-7` and `talking-head-short-5`. They are saved with their original positions in `content/reels.parked.json`; the videos are still in Blob, so restoring is a JSON move and a push. The AI-Made and Talking Head highlights disappear from the profile while they are parked and come back with them.

## Open questions for Jason

1. ~~Confirm the credit for `cinematic-real-estate`.~~ Removed from the site on 2026-12-08 at Jason's request, together with `real-estate-montage` (52 reels now). Their Blob files were left in place.
2. Is Monneth `V3 Product Showcase` a separate edit worth adding as reel 53?
3. Did Client 22 have edits? If so, download them from Drive.
4. Should `ai-sample-1` also be labelled as a performing e-commerce ad?
5. `rc-north-pad-villas` was counted as real estate (a villa walkthrough). Keep it in the lead group?

## Next steps

1. For real estate applications, link straight to a reel (for example `/reel/property-tour`) rather than the home feed.
2. Consider splitting a "Real Estate" category out of "Travel & Property" (`CATEGORIES` in `src/lib/reels.ts`), so the profile filter shows only property work.
3. Rewrite the real estate captions and pinned comments with what Jason actually did on each (pacing, sound, handling the agent's footage). They're one-line drafts now.
4. Post a real comment on the live site, then hide or delete it at `/admin`. This is the one flow not yet tested live.
5. Done: the custom domain https://www.jasonereso.xyz is live, and the resume links to it.
6. Done: the profile photo is in `public/avatar.jpg`, a 640 px square crop of `resume/profile_picture.jpg` (outside the repo).
7. Review and edit the pinned comments and captions in `content/reels.source.json`. Then run `node --env-file=.env.local scripts/upload.mjs` to regenerate `reels.json`, and commit and push.
8. Fill in real dates and results on the resume (`content/resume.creative.json`), rebuild the PDF and DOCX, and push.
9. Delete the unused private Blob store `portfolio-blob` if it still exists.
10. Back up `content/sources.local.json` and `content/resume.private.json`. They are only on Jason's PC, and re-encoding the videos needs the first one.

## Using this from the claude.ai Portfolio project

`/send-to-project` doesn't work for this account, so connect the repo from the project instead. In the project's knowledge panel, choose **+ → GitHub → Jason-Ereso/Portfolio**, and tick `CLAUDE.md`, `README.md`, `docs/`, `content/` and `src/`. After each push, press sync so the project sees the latest version.

The full Claude Code conversation can be reopened from the desktop app sidebar, or with `claude --resume` run in `F:\Projects\Portfolio`.
