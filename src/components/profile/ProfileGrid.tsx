'use client';

import Link from 'next/link';
import { useState } from 'react';
import { duration } from '@/components/feed/types';
import type { Category, Reel } from '@/lib/reels';
import styles from './ProfileGrid.module.css';

type Highlight = { id: Category; label: string; cover: string };

export function ProfileGrid({ reels, highlights }: { reels: Reel[]; highlights: Highlight[] }) {
  const [filter, setFilter] = useState<Category | null>(null);
  const shown = filter ? reels.filter((r) => r.category === filter) : reels;

  return (
    <section aria-label="All reels">
      <ul className={styles.highlights}>
        {highlights.map((h) => (
          <li key={h.id}>
            <button
              type="button"
              className={styles.highlight}
              aria-pressed={filter === h.id}
              onClick={() => setFilter((f) => (f === h.id ? null : h.id))}
            >
              <span className={styles.ring}><img src={h.cover} alt="" loading="lazy" /></span>
              <span className={styles.hlabel}>{h.label}</span>
            </button>
          </li>
        ))}
      </ul>
      <p className={styles.count} aria-live="polite">
        {filter ? (
          <>Showing {shown.length} {highlights.find((h) => h.id === filter)?.label} reels. <button type="button" onClick={() => setFilter(null)}>Show all</button></>
        ) : (
          <>All {reels.length} reels</>
        )}
      </p>
      <ul className={styles.grid}>
        {shown.map((r) => (
          <li key={r.slug}>
            <Link href={`/reel/${r.slug}`} className={styles.tile}>
              <img src={r.poster} alt="" loading="lazy" />
              <span className={styles.meta}>
                <span className={styles.brand}>{r.brand}</span>
                <span className={styles.dur}>{duration(r.duration)}</span>
              </span>
              <span className="sr-only">{r.title} for {r.brand}</span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
