'use client';

import { useState } from 'react';
import { LinkIcon, MailIcon } from '@/components/icons';
import { Sheet } from './Sheet';
import type { Reel } from './types';
import styles from './ShareSheet.module.css';

export function ShareSheet({ reel, onClose }: { reel: Reel; onClose: () => void }) {
  const [copied, setCopied] = useState(false);
  const url = `${typeof window === 'undefined' ? '' : window.location.origin}/reel/${reel.slug}`;
  const text = `${reel.title} for ${reel.brand}, edited by Jason Ereso`;
  const e = encodeURIComponent;
  const targets = [
    { label: 'Facebook', href: `https://www.facebook.com/sharer/sharer.php?u=${e(url)}` },
    { label: 'WhatsApp', href: `https://wa.me/?text=${e(`${text} ${url}`)}` },
    { label: 'X', href: `https://x.com/intent/post?text=${e(text)}&url=${e(url)}` },
    { label: 'LinkedIn', href: `https://www.linkedin.com/sharing/share-offsite/?url=${e(url)}` },
  ];

  const copy = async () => {
    try { await navigator.clipboard.writeText(url); setCopied(true); setTimeout(() => setCopied(false), 2000); } catch { /* ignore */ }
  };

  return (
    <Sheet title="Share this reel" onClose={onClose}>
      <div className={styles.primary}>
        <button type="button" className={styles.big} onClick={copy}>
          <LinkIcon size={22} /> {copied ? 'Link copied' : 'Copy link'}
        </button>
        <a className={styles.big} href={`mailto:?subject=${e(text)}&body=${e(url)}`}>
          <MailIcon size={22} /> Email
        </a>
      </div>
      <ul className={styles.list}>
        {targets.map((t) => (
          <li key={t.label}><a href={t.href} target="_blank" rel="noopener noreferrer">Share on {t.label}</a></li>
        ))}
      </ul>
      <p className={styles.url}>{url}</p>
    </Sheet>
  );
}
