# Jason Ereso: Reels Portfolio

A video-editing portfolio that works like a Reels feed. Each edit is a full-screen reel with like, comment and share. Includes a profile page, a web resume, and a comment moderation page.

Next.js 16 (App Router) · Neon Postgres (comments and likes) · Vercel Blob (videos) · deployed on Vercel.

## Run it locally

```bash
npm install
node scripts/encode.mjs "../video-photo editor portoflio"   # compress videos into media-out/
node scripts/upload.mjs --local                             # copy to public/media and write content/reels.json
npm run dev
```

Without `DATABASE_URL` the feed still works; likes and comments show as offline.

## Deploy to Vercel

1. Push this repo to GitHub and import it in Vercel.
2. In the Vercel project, open **Storage**:
   - Create a **Neon** Postgres database. This sets `DATABASE_URL`.
   - Create a **Blob** store. This sets `BLOB_READ_WRITE_TOKEN`.
3. Add environment variables:
   - `ADMIN_TOKEN`: a long random string. You type it on `/admin` to moderate comments.
   - `IP_SALT`: another long random string. Used to hash visitor IPs for rate limiting.
   - `NEXT_PUBLIC_SITE_URL`: your site URL, e.g. `https://jasonereso.vercel.app`.
4. Pull the variables locally and set up the database and videos:

   ```bash
   npx vercel env pull .env.local
   node --env-file=.env.local scripts/migrate.mjs
   node --env-file=.env.local scripts/upload.mjs        # uploads media-out/ to Blob, rewrites content/reels.json
   ```
5. Commit `content/reels.json` (now pointing at Blob URLs) and push. Vercel redeploys.

## Local-only files (never committed)

- `content/sources.local.json`: maps each reel slug to its source video path. The client folders are named after contact people, so this stays off GitHub. `encode.mjs` needs it.
- `content/resume.private.json`: `{"extraContact": ["<phone>"]}`. It's added to the resume only when you build without `--public`.

Back both up somewhere private. A fresh clone can't re-encode videos without the first one.

## Editing content

- **Reels:** `content/reels.source.json`. Order, brand name, title, caption, category and the pinned comment for each reel. After editing, run `upload.mjs` again (with `--local` for dev).
- **Profile photo:** drop a square `public/avatar.jpg`. It replaces the "JE" monogram everywhere.
- **Bio and contact:** `src/lib/profile.ts`.
- **Resume:** `content/resume.creative.json`, then rebuild the files (needs Microsoft Word on Windows):

  ```bash
  python resume-build/build_resume.py content/resume.creative.json public/resume/Jason_Ereso_Video_Editor_Resume --public
  ```
  `--public` leaves out the phone number for the copy on the website.

## Comments

- Anyone can comment. A blank name posts as a generated animal name such as `APlayfulCat`, kept per browser.
- English and Filipino profanity (including spaced and leetspeak spellings) and links are rejected: `src/lib/moderation.ts`, word list in `src/lib/words-fil.ts`.
- 5 comments per 10 minutes and 60 likes per minute per visitor.
- Moderate at `/admin` with `ADMIN_TOKEN`.

## Tests

```bash
npm test        # unit, API and Postgres (PGlite) tests
npm run lint
npm run build
```
