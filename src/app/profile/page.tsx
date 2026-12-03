import type { Metadata } from 'next';
import Link from 'next/link';
import { AvatarView } from '@/components/Avatar';
import { ProfileGrid } from '@/components/profile/ProfileGrid';
import { avatarPhoto } from '@/lib/avatar';
import { PROFILE, hireHref } from '@/lib/profile';
import { CATEGORIES, getReels } from '@/lib/reels';
import { getPublicResume } from '@/lib/resume';
import styles from './profile.module.css';

export const metadata: Metadata = { title: 'Profile' };

export default function ProfilePage() {
  const reels = getReels();
  const brands = new Set(reels.map((r) => r.brand).filter((b) => !['E-commerce', 'Talking Head', 'AI Production', 'Real Estate', 'Client ad', 'Client promo'].includes(b)));
  const resume = getPublicResume();
  const years = new Date().getFullYear() - PROFILE.since;
  const highlights = CATEGORIES.map((c) => ({ ...c, cover: reels.find((r) => r.category === c.id)?.poster ?? '' }))
    .filter((c) => c.cover);

  return (
    <main className={styles.main}>
      <header className={styles.header}>
        <AvatarView photo={avatarPhoto()} size={132} ring />
        <div className={styles.intro}>
          <h1 className={styles.name}>{PROFILE.name}</h1>
          <p className={styles.handle}>@{PROFILE.handle}, video editor in {PROFILE.location}</p>
          <ul className={styles.stats}>
            <li><strong>{reels.length}</strong> reels</li>
            <li><strong>{brands.size}</strong> brands</li>
            <li><strong>{years}</strong> years editing</li>
          </ul>
          <p className={styles.bio}>{PROFILE.bio}</p>
          <div className={styles.actions}>
            <a className={styles.primary} href={hireHref}>Hire me</a>
            <Link className={styles.secondary} href="/resume">View resume</Link>
            <a className={styles.secondary} href={PROFILE.linkedin} target="_blank" rel="noopener noreferrer">LinkedIn</a>
          </div>
        </div>
      </header>

      <ProfileGrid reels={reels} highlights={highlights} />

      <section className={styles.skills} aria-labelledby="skills-h">
        <h2 id="skills-h" className={styles.sectionTitle}>What I work with</h2>
        <dl className={styles.skillList}>
          {resume.skills.map(([group, items]) => (
            <div key={group} className={styles.skillRow}>
              <dt>{group}</dt>
              <dd>{items}</dd>
            </div>
          ))}
        </dl>
      </section>
    </main>
  );
}
