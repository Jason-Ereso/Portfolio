import { AvatarView } from '@/components/Avatar';
import { DownloadIcon, MailIcon } from '@/components/icons';
import { PROFILE, hireHref, packagesHref } from '@/lib/profile';
import { RESUME_FILES } from '@/lib/resume';
import styles from './HireCard.module.css';

/** A feed slide between reels that asks the viewer to get in touch. */
export function HireCard({ index, photo }: { index: number; photo: string | null }) {
  return (
    <section className={styles.slide} data-index={index} aria-label="Hire me">
      <div className={styles.card}>
        <div className={styles.who}>
          <AvatarView photo={photo} size={56} ring />
          <div>
            <p className={styles.name}>{PROFILE.name}</p>
            <p className={styles.handle}>@{PROFILE.handle}</p>
          </div>
        </div>
        <h2 className={styles.ask}>Need edits like these?</h2>
        <p className={styles.pitch}>Ads, UGC and Reels for brands, cut to convert.</p>
        <div className={styles.actions}>
          <a className={styles.primary} href={hireHref}><MailIcon size={18} />Email me</a>
          <a className={styles.secondary} href={packagesHref}>Ask about packages</a>
          <a className={styles.secondary} href={RESUME_FILES.pdf} download><DownloadIcon size={18} />Download resume</a>
        </div>
        <p className={styles.more} aria-hidden>Keep scrolling</p>
      </div>
    </section>
  );
}
