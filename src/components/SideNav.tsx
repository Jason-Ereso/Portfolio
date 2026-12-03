'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { PROFILE, hireHref } from '@/lib/profile';
import { MailIcon, ProfileIcon, ReelsIcon, ResumeIcon } from './icons';
import styles from './SideNav.module.css';

const LINKS = [
  { href: '/', label: 'Reels', Icon: ReelsIcon, match: (p: string) => p === '/' || p.startsWith('/reel/') },
  { href: '/profile', label: 'Profile', Icon: ProfileIcon, match: (p: string) => p.startsWith('/profile') },
  { href: '/resume', label: 'Resume', Icon: ResumeIcon, match: (p: string) => p.startsWith('/resume') },
];

export function SideNav() {
  const path = usePathname();
  if (path.startsWith('/admin')) return null;
  return (
    <nav className={styles.nav} aria-label="Main">
      <Link href="/profile" className={styles.spine} aria-label={`${PROFILE.name}, profile`}>
        <span>{PROFILE.name}</span>
      </Link>
      <ul className={styles.links}>
        {LINKS.map(({ href, label, Icon, match }) => (
          <li key={href}>
            <Link href={href} className={styles.link} aria-current={match(path) ? 'page' : undefined}>
              <Icon size={24} />
              <span className={styles.label}>{label}</span>
            </Link>
          </li>
        ))}
        <li>
          <a href={hireHref} className={`${styles.link} ${styles.hire}`}>
            <MailIcon size={24} />
            <span className={styles.label}>Hire me</span>
          </a>
        </li>
      </ul>
    </nav>
  );
}
