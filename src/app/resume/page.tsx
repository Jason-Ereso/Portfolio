import type { Metadata } from 'next';
import { DownloadIcon } from '@/components/icons';
import { RESUME_FILES, getPublicResume } from '@/lib/resume';
import styles from './resume.module.css';

export const metadata: Metadata = { title: 'Resume', description: 'Resume of Jason Ereso, video editor and social media creative.' };

const linkFor = (c: string, links: Record<string, string>) => links[c];

export default function ResumePage() {
  const r = getPublicResume();
  const links = r.links as Record<string, string>;
  return (
    <main className={styles.main}>
      <div className={styles.downloads}>
        <a href={RESUME_FILES.pdf} download><DownloadIcon size={18} /> Download PDF</a>
        <a href={RESUME_FILES.docx} download><DownloadIcon size={18} /> Download Word</a>
      </div>
      <article className={styles.sheet}>
        <header className={styles.head}>
          <h1 className={styles.name}>Jason G. Ereso</h1>
          <p className={styles.role}>{r.role}</p>
          <ul className={styles.contact}>
            {r.contact.map((c) => (
              <li key={c}>{linkFor(c, links) ? <a href={linkFor(c, links)}>{c}</a> : c}</li>
            ))}
          </ul>
        </header>

        <p className={styles.summary}>{r.summary}</p>

        <section>
          <h2 className={styles.h2}>Skills and tools</h2>
          <dl className={styles.skills}>
            {r.skills.map(([k, v]) => (
              <div key={k}><dt>{k}</dt><dd>{v}</dd></div>
            ))}
          </dl>
        </section>

        <section>
          <h2 className={styles.h2}>Experience</h2>
          {r.experience.map((e) => (
            <div key={e.title + e.company} className={styles.job}>
              <div className={styles.jobHead}>
                <h3>{e.title}</h3>
                <p className={styles.dates}>{e.dates}</p>
              </div>
              <p className={styles.org}>{e.company}, {e.location}</p>
              <ul>{e.bullets.map((b) => <li key={b}>{b}</li>)}</ul>
              {e.tech && <p className={styles.tech}>Tools: {e.tech}</p>}
            </div>
          ))}
        </section>

        <section>
          <h2 className={styles.h2}>Portfolio</h2>
          {r.projects.map((p) => (
            <div key={p.title} className={styles.job}>
              <div className={styles.jobHead}><h3>{p.title}</h3><p className={styles.dates}>{p.dates}</p></div>
              <ul>{p.bullets.map((b) => <li key={b}>{b}</li>)}</ul>
            </div>
          ))}
        </section>

        <section>
          <h2 className={styles.h2}>Education</h2>
          {r.education.map((ed) => (
            <div key={ed.degree} className={styles.job}>
              <div className={styles.jobHead}><h3>{ed.degree}</h3><p className={styles.dates}>{ed.dates}</p></div>
              <p className={styles.org}>{ed.school}</p>
            </div>
          ))}
        </section>
      </article>
    </main>
  );
}
