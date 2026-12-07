'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { AvatarView } from '@/components/Avatar';
import { CommentIcon, HeartIcon, MoreIcon, PauseIcon, PlayIcon, SendIcon, SoundOffIcon, SoundOnIcon } from '@/components/icons';
import { PROFILE, hireHref } from '@/lib/profile';
import { compact, duration, type Reel, type ReelStats } from './types';
import styles from './ReelCard.module.css';

type Props = {
  index: number;
  reel: Reel;
  photo: string | null;
  active: boolean;
  near: boolean;
  preload: boolean;
  muted: boolean;
  /** Shared volume, 0 to 1. Phones ignore it (iOS fixes media volume to the hardware buttons). */
  volume: number;
  onToggleMute: () => void;
  onVolume: (volume: number) => void;
  /** Called when the browser refused sound and playback fell back to muted. */
  onForceMute: () => void;
  stats: ReelStats;
  onLike: (only?: 'like') => void;
  onOpen: (kind: 'comments' | 'details' | 'share') => void;
};

const DOUBLE_TAP_MS = 280;
const HOLD_MS = 220;

export function ReelCard({ index, reel, photo, active, near, preload, muted, volume, onToggleMute, onVolume, onForceMute, stats, onLike, onOpen }: Props) {
  const video = useRef<HTMLVideoElement>(null);
  const [time, setTime] = useState(0);
  const [paused, setPaused] = useState(false);
  const [bursts, setBursts] = useState<{ id: number; x: number; y: number }[]>([]);
  const [expanded, setExpanded] = useState(false);
  const [flash, setFlash] = useState(false);
  const tapTimer = useRef<number | undefined>(undefined);
  const holdTimer = useRef<number | undefined>(undefined);
  const held = useRef(false);

  // Declared before the play effect so a reel starts with the current sound setting.
  useEffect(() => {
    if (video.current) video.current.muted = muted;
  }, [muted]);

  useEffect(() => {
    if (video.current) video.current.volume = volume;
  }, [volume]);

  const changeVolume = (next: number) => {
    const v = video.current;
    // Unmute inside the input event: browsers only allow sound to start during a user gesture.
    if (v && next > 0 && v.muted) {
      v.muted = false;
      if (v.paused) start(v);
    }
    onVolume(next);
  };

  // play() can be refused (iOS without a gesture, Low Power Mode). Fall back to muted, then to a Play button.
  const start = useCallback((v: HTMLVideoElement) => {
    v.play().catch(() => {
      if (v.muted) { setPaused(true); return; }
      v.muted = true;
      onForceMute();
      v.play().catch(() => setPaused(true));
    });
  }, [onForceMute]);

  useEffect(() => {
    const v = video.current;
    if (!v) return;
    if (active) {
      start(v);
    } else {
      v.pause();
      v.currentTime = 0;
    }
    // Next keeps a page you navigate away from mounted but hidden, which runs this cleanup.
    // Without it, the reel's sound carries on under /profile and /resume.
    return () => v.pause();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active]);

  const togglePause = () => {
    const v = video.current;
    if (!v) return;
    if (v.paused) start(v); else v.pause();
  };

  const onPointerDown = () => {
    held.current = false;
    holdTimer.current = window.setTimeout(() => {
      held.current = true;
      video.current?.pause();
    }, HOLD_MS);
  };
  const onPointerUp = (e: React.PointerEvent) => {
    window.clearTimeout(holdTimer.current);
    if (held.current && video.current) start(video.current);
    if (e.type !== 'pointerup') held.current = false; // cancelled (e.g. by scrolling): no click follows
  };

  // Sound toggles right inside the gesture (iOS only allows unmuting there); a second tap within
  // DOUBLE_TAP_MS undoes that toggle and likes instead.
  const toggleSoundNow = () => {
    const v = video.current;
    if (v) {
      v.muted = !v.muted;
      if (!v.muted && v.paused) start(v);
    }
    onToggleMute();
  };

  const onTap = (e: React.MouseEvent<HTMLButtonElement>) => {
    if (held.current) { held.current = false; return; }
    if (e.detail === 0) return; // not a pointer tap; the surface isn't keyboard-reachable
    if (tapTimer.current) {
      window.clearTimeout(tapTimer.current);
      tapTimer.current = undefined;
      toggleSoundNow(); // undo the first tap's toggle
      const box = e.currentTarget.getBoundingClientRect();
      const id = Date.now();
      setBursts((b) => [...b, { id, x: e.clientX - box.left, y: e.clientY - box.top }]);
      window.setTimeout(() => setBursts((b) => b.filter((x) => x.id !== id)), 900);
      onLike('like');
      return;
    }
    toggleSoundNow();
    setFlash(true);
    window.setTimeout(() => setFlash(false), 600);
    tapTimer.current = window.setTimeout(() => { tapTimer.current = undefined; }, DOUBLE_TAP_MS);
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
  const total = reel.duration;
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
          onTimeUpdate={(e) => setTime(e.currentTarget.currentTime)}
        />
        {/* Pointer gestures only. Keyboard and screen-reader users get the labelled buttons below. */}
        <button
          type="button"
          className={styles.tap}
          tabIndex={-1}
          aria-hidden
          onClick={onTap}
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
        <button type="button" className={`${styles.mute} ${styles.pause}`} onClick={togglePause} aria-label={paused ? 'Play video' : 'Pause video'}>
          {paused ? <PlayIcon size={16} /> : <PauseIcon size={16} />}
        </button>
        <div className={styles.sound}>
          <input
            type="range"
            className={styles.volume}
            min={0}
            max={1}
            step={0.05}
            value={muted ? 0 : volume}
            onChange={(e) => changeVolume(Number(e.currentTarget.value))}
            aria-label="Volume"
            aria-valuetext={`${Math.round((muted ? 0 : volume) * 100)}%`}
            style={{ '--fill': `${(muted ? 0 : volume) * 100}%` } as React.CSSProperties}
          />
          <button type="button" className={styles.mute} onClick={onToggleMute} aria-label={muted ? 'Turn sound on' : 'Turn sound off'} aria-pressed={!muted}>
            {muted ? <SoundOffIcon size={18} /> : <SoundOnIcon size={18} />}
          </button>
        </div>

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
        <input
          type="range"
          className={styles.seek}
          min={0}
          max={total}
          step={0.1}
          value={Math.min(time, total)}
          onChange={(e) => {
            const t = Number(e.currentTarget.value);
            if (video.current) video.current.currentTime = t;
            setTime(t);
          }}
          aria-label="Seek"
          aria-valuetext={`${duration(time)} of ${duration(total)}`}
          tabIndex={active ? 0 : -1}
          style={{ '--fill': `${(Math.min(time, total) / total) * 100}%` } as React.CSSProperties}
        />
      </div>

      <div className={styles.rail}>
        <button type="button" className={`${styles.action} ${stats.liked ? styles.liked : ''}`} onClick={() => onLike()} aria-pressed={stats.liked} aria-label={`Like, ${stats.likes} ${stats.likes === 1 ? 'like' : 'likes'}`}>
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
