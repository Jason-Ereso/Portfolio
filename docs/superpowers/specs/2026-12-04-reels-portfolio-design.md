# Reels Portfolio + Creative Resume — Design

Date: 2026-12-04 · Owner: Jason Ereso

## Intent

Get hired as a video editor / social media manager / marketing creative. Instead of a
traditional portfolio page, the site *is* a short-form feed: every edit Jason made is a
full-screen reel posted by him, with like, comment and share — the format the work was
made for, so a recruiter experiences the edits the way an audience would.

A separate resume targets the same roles (the existing resume in `resume/` is for
developer/QA roles and stays untouched).

## Goals

- Vertical, snap-scrolling reel feed; one reel per screen; autoplay the visible reel.
- Like, comment, share on every reel; likes and comments persist for all visitors.
- Anyone can comment: with a typed name, or anonymously under a generated
  catchy name (e.g. `APlayfulCat`). Offensive/unethical words are blocked.
- Jason is the OP on every reel, with a pinned comment per reel acting as a mini case
  study (client, brief, what he did, tools).
- A profile page (bio, stats, skills/tools, category highlights, grid of all reels) and a
  contact path ("Hire me").
- A creative-role resume: web page on the site + downloadable PDF/DOCX.
- Hosted on Vercel; no credit card required anywhere.

## Non-goals

- User accounts / sign-in, DMs, following, notifications, uploading by visitors.
- Real-time comment push (refresh-on-open is enough).
- Analytics dashboards (Vercel Analytics toggle at most).

## Anti-goals (failure even if it works)

- Fabricated visitor comments or testimonials presented as real. Seeded content is only
  Jason's own pinned comments, plus real quotes he supplies with attribution.
- Generic "AI template" look: Inter/Roboto/Space Grotesk, purple gradients, glassy
  card grids, emoji-as-icons.
- Impersonating Instagram: no Instagram name, logo or glyph-for-glyph icon set. The
  *interaction pattern* is Reels-like; branding is Jason's own wordmark.
- Slow feed: a recruiter on mobile data waiting on a 100 MB file.

## Constraints

- Source: 63 MP4s, 3.2 GB, in `video-photo editor portoflio/` — ~45 unique after
  dropping watermark/clean pairs and duplicated copies. Mix of 9:16, 1:1, a few 16:9.
- Vercel Blob free (Hobby) tier: limited storage and monthly transfer (exact current
  numbers verified at setup). Compressed library must fit comfortably.
- Videos are client work; some folder names are private individuals.

## Approaches considered

1. Next.js + Neon + Cloudflare R2 for video — no bandwidth ceiling, but R2 needs a card.
2. **Next.js + Neon + Vercel Blob for video — chosen by Jason.** One Vercel account, no
   card. Transfer cap (~1,500–2,000 full views/month) is acceptable for a portfolio;
   video URLs live in one manifest so moving to R2 later is a data change, not a rewrite.
3. Supabase for DB + storage — realtime comments, but 5 GB egress is too small for video.

## Design

### Stack

Next.js (App Router, TypeScript) on Vercel · Neon Postgres via Vercel Marketplace
(`DATABASE_URL`) · Vercel Blob for videos + posters · plain CSS modules / CSS variables
(no UI kit) · `motion` only if a gesture needs it.

### Media pipeline (`scripts/`)

- `reels.source.json` (hand-curated): which source files to publish, slug, client/brand
  display name, category, caption, pinned comment, tools, order.
- `scripts/encode.mjs`: ffmpeg → H.264 MP4, long side ≤ 1280 (720p class), CRF ~26,
  `+faststart`, AAC 128k; plus a poster JPG (frame ~1s) and a tiny blurred placeholder.
  Target ≈ 5–10 MB per reel, ≈ 300–400 MB total.
- `scripts/upload.mjs`: `@vercel/blob` `put()` each output; writes `content/reels.json`
  with public URLs, width, height, duration. Idempotent (skip unchanged by hash).
- Clean (no-watermark) versions are used where both exist.

### Pages

- `/` — **Feed.** CSS scroll-snap vertical list. IntersectionObserver plays only the reel
  ≥ 60 % visible, pauses others; `preload="none"` except the current and next reel.
  Starts muted (browser autoplay rule); one tap toggles sound globally. Double-tap = like
  with heart burst. Progress bar along the bottom.
  - Mobile: full-bleed reel, action rail bottom-right overlay, caption bottom-left.
  - Desktop: centered 9:16 stage, action rail outside the stage on the right, slim
    left nav (Feed · Profile · Resume · Hire me). 1:1 and 16:9 reels are letterboxed
    inside the 9:16 stage over a blurred, darkened enlargement of their own poster.
  - Overlay per reel: OP avatar + handle + "Hire me" pill (in place of Follow), caption
    with "more" expand, audio-ticker line ("Original audio · <brand>"), category chip.
  - Rail: Like (count), Comment (count), Share, Details (sheet with brief, role,
    tools, format/aspect, duration).
- `/reel/[slug]` — same feed, scrolled to that reel; per-reel OG tags (poster image)
  so shared links preview properly.
- `/profile` — avatar, display name, handle, bio, stats (reels, clients, years),
  "Hire me" + "Resume" buttons, highlight circles = categories (E-com Ads, UGC,
  AI-Generated, Real Estate & Travel, Talking Head) that filter the grid, Skills & Tools
  section, 3-column poster grid → opens the feed at that reel.
- `/resume` — web resume, print-styled, with PDF/DOCX download links.
- `/admin` — comment moderation list (hide/unhide/delete), gated by `ADMIN_TOKEN` env.

### Comments & likes

Sheet slides up from bottom (mobile) / panel beside the stage (desktop). Pinned OP
comment first (verified badge, "Author" label), then newest-first visitor comments,
paginated 20 at a time.

Schema (Neon):

```sql
create table comments (
  id          bigserial primary key,
  reel_slug   text not null,
  author_name text not null,
  is_anon     boolean not null default false,
  body        text not null check (char_length(body) between 1 and 500),
  ip_hash     text not null,
  hidden      boolean not null default false,
  created_at  timestamptz not null default now()
);
create index on comments (reel_slug, created_at desc) where not hidden;

create table likes (
  reel_slug  text not null,
  visitor_id uuid not null,
  created_at timestamptz not null default now(),
  primary key (reel_slug, visitor_id)
);
```

- **Identity:** an httpOnly cookie `vid` (random UUID) per browser for likes; like is a
  toggle (insert/delete). A second cookie remembers the visitor's chosen or generated
  name so it stays stable.
- **Anonymous names:** `A`/`An` + Adjective + Animal from curated lists
  (~150 × ~120), e.g. `APlayfulCat`, `AnElegantOtter`; generated server-side.
- **Filtering** (server-side, on both name and body): `obscenity` library (English,
  catches leetspeak/spacing tricks) + a custom Filipino/Taglish list (common profanity
  and slurs). Matches are **rejected** with a friendly message, not masked. Links are
  rejected (spam vector). Max 500 chars.
- **Rate limit:** per `ip_hash` (salted SHA-256 of IP), max 5 comments / 10 min and
  60 like toggles / min, enforced with a DB count query.
- **API:** Route handlers — `GET/POST /api/reels/[slug]/comments`,
  `POST /api/reels/[slug]/like`, `GET /api/stats` (counts for all reels in one call).

### Share

Web Share API where available (mobile), otherwise a small menu: Copy link, Email,
Messenger, WhatsApp, X — all pointing at `/reel/[slug]`.

### Visual direction

Dark, cinematic, editor's-timeline feel rather than social-app chrome: near-black base,
one warm accent color, a distinctive display face for the wordmark and handles paired
with a clean, legible text face (neither from the "default" list above), custom SVG
icons drawn for the rail. Final picks made with the frontend-design skill at build time.

### Resume

New `resume/creative/resume.json` + reuse the existing `build_resume.py` approach to
produce `Jason_Ereso_Video_Editor_Resume.pdf` and `.docx`; the same JSON renders `/resume`.
Sections: summary (editor / SMM / marketing), skills grouped as
Editing & Motion (Premiere Pro, After Effects, CapCut), Design (Photoshop, Canva, …),
AI Production (Higgsfield, HeyGen, ElevenLabs, Google Flow), Marketing (Meta Ads,
ad creative strategy, hooks/variants testing, social content planning),
experience, selected clients, education.

## Left to the builder

Exact fonts/colors, icon drawing, animation timing, word-list contents, folder/component
layout, test setup, encode settings tuning to hit size targets.

## Decisions from Jason (2026-12-04)

- **Experience:** part-time / freelance video editing alongside full-time software
  engineering, 2022 – 2026, intermittent. Resume shows year ranges only
  ("2022 – Present · Part-time, Freelance") — no invented months, durations or metrics
  (builder's call: honest ranges read as normal for freelance; fabricated dates would
  fail a reference check).
- **Clients:** show brand names only, never the individual's name from folder names
  (e.g. "Camaya Coast", not the contact person). Brand map lives in `reels.source.json`.
- **Handle:** full name — display "Jason Ereso", handle `@jasonereso`. Profile photo comes
  later: ship a "JE" monogram avatar, swap by dropping `public/avatar.jpg`.
- **Project:** a standalone git repository at `F:\Projects\Portfolio\reels-portfolio`
  (source, scripts, content manifest, resume source), ready to push to GitHub and import
  into Vercel. Raw videos stay outside the repo.
