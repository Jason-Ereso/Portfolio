'use client';

import { useEffect, useRef } from 'react';
import { CloseIcon } from '@/components/icons';
import styles from './Sheet.module.css';

/** Bottom sheet on phones, right-hand panel on desktop. */
export function Sheet({ title, onClose, children, footer }: { title: string; onClose: () => void; children: React.ReactNode; footer?: React.ReactNode }) {
  const panel = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const opener = document.activeElement as HTMLElement | null;
    panel.current?.focus();
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', onKey);
    return () => { window.removeEventListener('keydown', onKey); opener?.focus(); };
  }, [onClose]);

  return (
    <div className={styles.layer}>
      <div className={styles.scrim} onClick={onClose} aria-hidden />
      <div ref={panel} className={styles.panel} role="dialog" aria-modal="true" aria-label={title} tabIndex={-1}>
        <header className={styles.head}>
          <span className={styles.grip} aria-hidden />
          <h2>{title}</h2>
          <button type="button" className={styles.close} onClick={onClose} aria-label="Close"><CloseIcon size={22} /></button>
        </header>
        <div className={styles.body}>{children}</div>
        {footer && <div className={styles.footer}>{footer}</div>}
      </div>
    </div>
  );
}
