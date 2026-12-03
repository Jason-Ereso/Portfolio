'use client';

import { CATEGORIES } from '@/lib/reels';
import { hireHref } from '@/lib/profile';
import { Sheet } from './Sheet';
import { aspectLabel, duration, type Reel } from './types';
import styles from './DetailsSheet.module.css';

export function DetailsSheet({ reel, onClose }: { reel: Reel; onClose: () => void }) {
  const category = CATEGORIES.find((c) => c.id === reel.category)?.label;
  return (
    <Sheet title="About this edit" onClose={onClose} footer={<a className={styles.cta} href={hireHref}>Email me about a project like this</a>}>
      <p className={styles.brand}>{reel.brand}</p>
      <h3 className={styles.title}>{reel.title}</h3>
      <p className={styles.caption}>{reel.caption}</p>
      <dl className={styles.facts}>
        <div><dt>Format</dt><dd>{aspectLabel(reel.width, reel.height)}</dd></div>
        <div><dt>Length</dt><dd>{duration(reel.duration)}</dd></div>
        <div><dt>Type</dt><dd>{category}</dd></div>
      </dl>
      <p className={styles.note}>{reel.pinned}</p>
    </Sheet>
  );
}
