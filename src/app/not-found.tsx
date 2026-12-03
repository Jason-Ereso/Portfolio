import Link from 'next/link';

export default function NotFound() {
  return (
    <main style={{ minHeight: '80dvh', display: 'grid', placeContent: 'center', textAlign: 'center', padding: 24 }}>
      <h1 style={{ fontFamily: 'var(--font-display)', fontWeight: 900, fontSize: 96, lineHeight: 0.85, margin: 0 }}>Cut.</h1>
      <p style={{ color: 'var(--lilac)', margin: '14px 0 22px' }}>That reel isn’t in the feed. It may have been renamed or removed.</p>
      <Link href="/" style={{ color: 'var(--marigold)', fontWeight: 600 }}>Back to the reels</Link>
    </main>
  );
}
