'use client';

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { CommentsSheet } from './CommentsSheet';
import { DetailsSheet } from './DetailsSheet';
import { ReelCard } from './ReelCard';
import { ShareSheet } from './ShareSheet';
import { EMPTY_STATS, type Reel, type StatsMap } from './types';
import styles from './Feed.module.css';

type Panel = { kind: 'comments' | 'details' | 'share'; reel: Reel } | null;

export function Feed({ reels, startSlug, photo }: { reels: Reel[]; startSlug?: string; photo: string | null }) {
  const scroller = useRef<HTMLDivElement>(null);
  const startIndex = Math.max(0, reels.findIndex((r) => r.slug === startSlug));
  const [active, setActive] = useState(startIndex);
  const [muted, setMuted] = useState(true);
  const [volume, setVolume] = useState(1);
  const [stats, setStats] = useState<StatsMap>({});
  const [panel, setPanel] = useState<Panel>(null);
  const moved = useRef(false);
  // A deep link renders hidden until it has scrolled to its reel, so the first reel never flashes.
  const [positioning, setPositioning] = useState(startIndex > 0);
  const likeSeq = useRef<Record<string, number>>({});

  useEffect(() => {
    fetch('/api/stats').then((r) => (r.ok ? r.json() : {})).then(setStats).catch(() => {});
  }, []);

  // Jump to a deep-linked reel before the browser paints, then reveal the feed.
  useLayoutEffect(() => {
    if (startIndex === 0) return;
    (scroller.current?.children[startIndex] as HTMLElement | undefined)?.scrollIntoView({ block: 'start' });
    // Revealing after the jump is the point of a layout effect: it lands before the browser paints.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setPositioning(false);
  }, [startIndex]);

  // Play whichever reel is mostly on screen.
  useEffect(() => {
    const root = scroller.current;
    if (!root) return;
    const io = new IntersectionObserver(
      (entries) => {
        // Zero-height targets (before CSS lands) report as intersecting; only trust real, mostly-visible slides.
        const best = entries
          .filter((e) => e.isIntersecting && e.boundingClientRect.height > 0 && e.intersectionRatio >= 0.6)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];
        if (best) setActive(Number((best.target as HTMLElement).dataset.index));
      },
      { root, threshold: 0.6 },
    );
    for (const child of Array.from(root.children)) io.observe(child);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    if (active !== startIndex) moved.current = true;
    if (moved.current) window.history.replaceState(null, '', `/reel/${reels[active].slug}`);
  }, [active, reels, startIndex]);

  // Unmuting at volume 0 would stay silent, so it brings the volume back up.
  const toggleMute = useCallback(() => {
    if (muted && volume === 0) setVolume(1);
    setMuted((m) => !m);
  }, [muted, volume]);

  const goTo = useCallback((i: number) => {
    const el = scroller.current?.children[Math.min(reels.length - 1, Math.max(0, i))] as HTMLElement | undefined;
    el?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }, [reels.length]);

  const toggleLike = useCallback(async (slug: string, only?: 'like') => {
    const prev = stats[slug] ?? EMPTY_STATS;
    const want = only === 'like' ? true : !prev.liked;
    if (want === prev.liked) return;
    // Only the newest request for a reel may write its result; a slower earlier one is ignored.
    const seq = (likeSeq.current[slug] ?? 0) + 1;
    likeSeq.current[slug] = seq;
    const latest = () => likeSeq.current[slug] === seq;
    setStats((s) => ({ ...s, [slug]: { ...prev, liked: want, likes: Math.max(0, prev.likes + (want ? 1 : -1)) } }));
    const send = () => fetch(`/api/reels/${slug}/like`, {
      method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ liked: want }),
    }).then((r) => (r.ok ? r.json() : Promise.reject(new Error(String(r.status)))));
    try {
      let data = await send();
      if (data.needsCookie) data = await send(); // first request just issued the visitor cookie
      if (data.needsCookie) throw new Error('cookies blocked');
      if (latest()) setStats((s) => ({ ...s, [slug]: { ...(s[slug] ?? EMPTY_STATS), liked: data.liked, likes: data.count } }));
    } catch {
      if (latest()) setStats((s) => ({ ...s, [slug]: prev }));
    }
  }, [stats]);

  const bumpComments = useCallback((slug: string) => {
    setStats((s) => {
      const cur = s[slug] ?? EMPTY_STATS;
      return { ...s, [slug]: { ...cur, comments: cur.comments + 1 } };
    });
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (panel || e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.target instanceof Element && e.target.closest('input, textarea, select, [contenteditable]')) return;
      if (e.key === 'ArrowDown' || e.key === 'j') { e.preventDefault(); goTo(active + 1); }
      else if (e.key === 'ArrowUp' || e.key === 'k') { e.preventDefault(); goTo(active - 1); }
      else if (e.key === 'm') toggleMute();
      else if (e.key === 'l') toggleLike(reels[active].slug);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [active, goTo, panel, reels, toggleLike, toggleMute]);

  return (
    <main className={styles.main}>
      <h1 className="sr-only">Reels by Jason Ereso</h1>
      <div ref={scroller} className={styles.scroller} data-positioning={positioning || undefined}>
        {reels.map((reel, i) => (
          <ReelCard
            key={reel.slug}
            index={i}
            reel={reel}
            photo={photo}
            active={i === active}
            near={Math.abs(i - active) <= 2}
            preload={i === active || i === active + 1}
            muted={muted}
            volume={volume}
            onVolume={(v) => { setVolume(v); setMuted(v === 0); }}
            onToggleMute={toggleMute}
            onForceMute={() => setMuted(true)}
            stats={stats[reel.slug] ?? EMPTY_STATS}
            onLike={(only) => toggleLike(reel.slug, only)}
            onOpen={(kind) => setPanel({ kind, reel })}
          />
        ))}
      </div>
      {panel?.kind === 'comments' && (
        <CommentsSheet reel={panel.reel} photo={photo} onClose={() => setPanel(null)} onPosted={() => bumpComments(panel.reel.slug)} />
      )}
      {panel?.kind === 'details' && <DetailsSheet reel={panel.reel} onClose={() => setPanel(null)} />}
      {panel?.kind === 'share' && <ShareSheet reel={panel.reel} onClose={() => setPanel(null)} />}
    </main>
  );
}
