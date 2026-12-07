# Hire card in the feed: short design

Approved by Jason on 2026-12-08.

## Intent

Turn people browsing the reels into people who contact Jason. Every few reels the feed shows a "Hire me?" card. It snaps into place like a reel, so it reads as part of the feed rather than a pop-up ad.

## Decisions (Jason's)

- The card offers three things at once: email Jason, ask about packages, and download the resume.
- **No prices.** Packages appear only as an "Ask about packages" email.

## Decisions (my calls, approved with the design)

- **Placement:** first after the 4th reel, then after every 8 more (after reel 4, 12, 20, ...). A card is never the last slide.
- **Buttons:**
  - Email me: `mailto:` with the subject "Project inquiry from your portfolio" (`hireHref`).
  - Ask about packages: `mailto:` with the subject "Asking about your editing packages".
  - Download resume: the public PDF (`RESUME_FILES.pdf`, no phone number).
- **Copy:** "Need edits like these?" over "Ads, UGC and Reels for brands, cut to convert.", with the photo, name and handle at the top and "Keep scrolling" at the bottom.
- **Behaviour:**
  - While the card is on screen, no reel is active, so every video is paused.
  - The page address doesn't change for the card.
  - The card isn't counted as a reel (the profile still says 54 reels).
  - Swipe, scroll and j/k/arrow keys move past it like a reel. The `l` (like) key does nothing on it.
  - Deep links still open on the linked reel.

## Approaches considered

- **A slide in the feed (chosen):** it uses the same scroll and snap as reels and never covers a video.
- **A timed pop-up over the video:** rejected, because it interrupts the edit and feels like an ad.

## Non-goals

Prices, booking or calendar tools, tracking or analytics, and a dismiss-forever setting.
