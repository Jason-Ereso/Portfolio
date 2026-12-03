'use client';

import { useEffect, useRef, useState } from 'react';
import { AvatarView } from '@/components/Avatar';
import { CommentIcon, HeartIcon, MoreIcon, PlayIcon, SendIcon, SoundOffIcon, SoundOnIcon } from '@/components/icons';
import { PROFILE, hireHref } from '@/lib/profile';
import { compact, type Reel, type ReelStats } from './types';
import styles from './ReelCard.module.css';

type Props = {
  index: number;
  reel: Reel;
  photo: string | null;
  active: boolean;
  near: boolean;
  preload: boolean;
  muted: boolean;
  onToggleMute: () => void;
  stats: ReelStats;
  onLike: (only?: 'like') => void;
  onOpen: (kind: 'comments' | 'details' | 'share') => void;
};

const DOUBLE_TAP_MS = 280;
const HOLD_MS = 220;

export function ReelCard({ index, reel, photo, active, near, preload, muted, onToggleMute, stats, onLike, onOpen }: Props) {
  const video = useRef<HTMLVideoElement>(null);
  const [progress, setProgress] = useState(0);
  const [paused, setPaused] = useState(false);
  const [bursts, setBursts] = useState<{ id: number; x: number; y: number }[]>([]);
  const [expanded, setExpanded] = useState(false);
  const [flash, setFlash] = useState(false);
  const tapTimer = useRef<number | undefined>(undefined);
  const holdTimer = useRef<number | undefined>(undefined);
  const held = useRef(false);

  useEffect(() => {
    const v = video.current;
    if (!v) return;
    if (active) {
      v.play().catch(() => {});
    } else {
      v.pause();
      v.currentTime = 0;
    }
  }, [active]);

  useEffect(() => {
    if (video.current) video.current.muted = muted;
  }, [muted]);

  const togglePause = () => {
    const v = video.current;
    if (!v) return;
    if (v.paused) v.play().catch(() => {}); else v.pause();
  };

  const onPointerDown = () => {
    held.current = false;
    holdTimer.current = window.setTimeout(() => {
      held.current = true;
      video.current?.pause();
    }, HOLD_MS);
  };
  const onPointerUp = () => {
    window.clearTimeout(holdTimer.current);
    if (held.current) video.current?.play().catch(() => {});
  };

  const onTap = (e: React.MouseEvent<HTMLButtonElement>) => {
    if (held.current) { held.current = false; return; }
    if (tapTimer.current) {
      window.clearTimeout(tapTimer.current);
      tapTimer.current = undefined;
      const box = e.currentTarget.getBoundingClientRect();
      const id = Date.now();
      setBursts((b) => [...b, { id, x: e.clientX - box.left, y: e.clientY - box.top }]);
      window.setTimeout(() => setBursts((b) => b.filter((x) => x.id !== id)), 900);
      onLike('like');
      return;
    }
    tapTimer.current = window.setTimeout(() => {
      tapTimer.current = undefined;
      if (e.detail === 0) return; // keyboard activation handled in onKeyDown
      onToggleMute();
      setFlash(true);
      window.setTimeout(() => setFlash(false), 600);
    }, DOUBLE_TAP_MS);
  };

  const share = async () => {
    const url = `${window.location.origin}/reel/${reel.slug}`;
    if (navigator.share && window.matchMedia('(pointer: coarse)').matches) {
      try { await navigator.share({ title: `${reel.title} · ${reel.brand}`, url }); } catch { /* dismissed */ }
    } else {
      onOpen('share');
    }
  };

  const ratio = reel.width / reel.height;
  return (
    <section className={styles.slide} data-index={index} aria-label={`${reel.title} for ${reel.brand}`}>
      <div className={styles.stage} style={{ '--ratio': ratio } as React.CSSProperties}>
        {near && <div className={styles.backdrop} style={{ backgroundImage: `url(${reel.poster})` }} aria-hidden />}
        <video
          ref={video}
          className={`${styles.video} ${ratio < 0.6 ? styles.fill : ''}`}
          src={near ? reel.src : undefined}
          poster={near ? reel.poster : undefined}
          preload={preload ? 'auto' : 'none'}
          muted
          playsInline
          loop
          onPlay={() => setPaused(false)}
          onPause={(e) => setPaused(!held.current && e.currentTarget.currentTime > 0)}
          onTimeUpdate={(e) => setProgress(e.currentTarget.currentTime / (e.currentTarget.duration || reel.duration))}
        />
        <button
          type="button"
          className={styles.tap}
          aria-label={muted ? 'Turn sound on' : 'Turn sound off'}
          onClick={onTap}
          onKeyDown={(e) => {
            if (e.key === 'Enter') { e.preventDefault(); onToggleMute(); }
            if (e.key === ' ') { e.preventDefault(); togglePause(); }
          }}
          onPointerDown={onPointerDown}
          onPointerUp={onPointerUp}
          onPointerCancel={onPointerUp}
          onPointerLeave={onPointerUp}
          onContextMenu={(e) => e.preventDefault()}
        />
        {flash && (
          <span className={styles.flash} aria-hidden>{muted ? <SoundOffIcon size={30} /> : <SoundOnIcon size={30} />}</span>
        )}
        {paused && active && (
          <button type="button" className={styles.play} onClick={togglePause} aria-label="Play">
            <PlayIcon size={34} />
          </button>
        )}
        {bursts.map((b) => (
          <span key={b.id} className={styles.burst} style={{ left: b.x, top: b.y }} aria-hidden><HeartIcon filled size={96} /></span>
        ))}
        <button type="button" className={styles.mute} onClick={onToggleMute} aria-label={muted ? 'Turn sound on' : 'Turn sound off'} aria-pressed={!muted}>
          {muted ? <SoundOffIcon size={18} /> : <SoundOnIcon size={18} />}
        </button>

        <div className={styles.overlay}>
          <div className={styles.byline}>
            <AvatarView photo={photo} size={32} />
            <span className={styles.handle}>{PROFILE.handle}</span>
            <a className={styles.hire} href={hireHref}>Hire me</a>
          </div>
          <p className={`${styles.caption} ${expanded ? styles.open : ''}`}>
            <strong>{/[.!?]$/.test(reel.title) ? reel.title : `${reel.title}.`}</strong> {reel.caption}
          </p>
          {!expanded && (
            <button type="button" className={styles.more} onClick={() => setExpanded(true)}>more</button>
          )}
          <p className={styles.audio}>{reel.brand} original audio</p>
        </div>
        <div className={styles.progress} aria-hidden><span style={{ transform: `scaleX(${progress})` }} /></div>
      </div>

      <div className={styles.rail}>
        <button type="button" className={`${styles.action} ${stats.liked ? styles.liked : ''}`} onClick={() => onLike()} aria-pressed={stats.liked} aria-label={stats.liked ? 'Unlike' : 'Like'}>
          <HeartIcon filled={stats.liked} />
          <span>{compact(stats.likes)}</span>
        </button>
        <button type="button" className={styles.action} onClick={() => onOpen('comments')} aria-label={`Comments, ${stats.comments + 1}`}>
          <CommentIcon />
          <span>{compact(stats.comments + 1)}</span>
        </button>
        <button type="button" className={styles.action} onClick={share} aria-label="Share">
          <SendIcon />
          <span>Share</span>
        </button>
        <button type="button" className={styles.action} onClick={() => onOpen('details')} aria-label="Project details">
          <MoreIcon />
        </button>
      </div>
    </section>
  );
}
