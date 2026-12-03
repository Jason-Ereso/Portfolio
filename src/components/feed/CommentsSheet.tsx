'use client';

import { useCallback, useEffect, useState } from 'react';
import { AvatarView } from '@/components/Avatar';
import { PROFILE } from '@/lib/profile';
import { Sheet } from './Sheet';
import { timeAgo, type Reel } from './types';
import styles from './CommentsSheet.module.css';

type Comment = { id: number; author: string; isAnon: boolean; body: string; createdAt: string };

const ERRORS: Record<string, string> = {
  profanity: 'That comment has words that aren’t allowed here. Edit it and post again.',
  link: 'Links aren’t allowed in comments. Remove the link and post again.',
  too_long: 'Comments can be up to 500 characters.',
  empty: 'Write something before posting.',
  name_profanity: 'That name isn’t allowed. Pick another one, or leave it blank to post anonymously.',
  name_too_long: 'Names can be up to 24 characters.',
  name_link: 'Names can’t contain links.',
  name_reserved: 'That name belongs to the author. Pick another one, or leave it blank to post anonymously.',
  rate_limited: 'You’ve posted 5 comments in the last 10 minutes. Wait a few minutes, then post again.',
  unavailable: 'Comments are offline right now. Try again in a minute.',
};
const NAME_KEY = 'reels.commentName';

// Storage throws when the browser blocks site data; the name is only a convenience.
function readName(): string {
  try { return window.localStorage.getItem(NAME_KEY) ?? ''; } catch { return ''; }
}
function saveName(name: string) {
  try { window.localStorage.setItem(NAME_KEY, name); } catch { /* storage blocked */ }
}

export function CommentsSheet({ reel, photo, onClose, onPosted }: { reel: Reel; photo: string | null; onClose: () => void; onPosted: () => void }) {
  const [comments, setComments] = useState<Comment[] | null>(null);
  const [loadError, setLoadError] = useState(false);
  const [more, setMore] = useState(false);
  const [name, setName] = useState(() => (typeof window === 'undefined' ? '' : readName()));
  const [body, setBody] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [posting, setPosting] = useState(false);

  const loadOlder = useCallback(async (before: number) => {
    try {
      const res = await fetch(`/api/reels/${reel.slug}/comments?before=${before}`);
      if (!res.ok) throw new Error();
      const page: Comment[] = await res.json();
      setComments((c) => [...(c ?? []), ...page]);
      setMore(page.length === 20);
    } catch {
      setLoadError(true);
      setComments((c) => c ?? []);
    }
  }, [reel.slug]);

  useEffect(() => {
    let alive = true;
    fetch(`/api/reels/${reel.slug}/comments`)
      .then((res) => { if (!res.ok) throw new Error(String(res.status)); return res.json(); })
      .then((page: Comment[]) => { if (alive) { setComments(page); setMore(page.length === 20); } })
      .catch(() => { if (alive) { setLoadError(true); setComments([]); } });
    return () => { alive = false; };
  }, [reel.slug]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!body.trim() || posting) return;
    setPosting(true);
    setError(null);
    try {
      const res = await fetch(`/api/reels/${reel.slug}/comments`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ name, body }),
      });
      const data = await res.json().catch(() => ({ error: 'unavailable' }));
      if (!res.ok) { setError(ERRORS[data.error] ?? ERRORS.unavailable); return; }
      setComments((c) => [data as Comment, ...(c ?? [])]);
      setBody('');
      onPosted();
    } catch {
      setError(ERRORS.unavailable);
      return;
    } finally {
      setPosting(false);
    }
    saveName(name.trim());
  };

  return (
    <Sheet
      title="Comments"
      onClose={onClose}
      footer={
        <form className={styles.form} onSubmit={submit}>
          {error && <p className={styles.error} role="alert">{error}</p>}
          <label className="sr-only" htmlFor="c-name">Your name (optional)</label>
          <input
            id="c-name"
            className={styles.name}
            value={name}
            onChange={(e) => setName(e.target.value)}
            maxLength={24}
            placeholder="Name (optional)"
            autoComplete="nickname"
          />
          <div className={styles.row}>
            <label className="sr-only" htmlFor="c-body">Comment</label>
            <textarea
              id="c-body"
              className={styles.body}
              value={body}
              onChange={(e) => setBody(e.target.value)}
              onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); (e.currentTarget.form as HTMLFormElement).requestSubmit(); } }}
              maxLength={500}
              rows={1}
              placeholder={`Comment on ${reel.title}`}
            />
            <button className={styles.post} type="submit" disabled={!body.trim() || posting}>{posting ? 'Posting' : 'Post'}</button>
          </div>
          {!name.trim() && <p className={styles.hint}>No name? You’ll post as a random animal, like APlayfulCat.</p>}
        </form>
      }
    >
      <ul className={styles.list}>
        <li className={styles.item}>
          <AvatarView photo={photo} size={34} />
          <div>
            <p className={styles.meta}>
              <span className={styles.author}>{PROFILE.handle}</span>
              <span className={styles.badge}>Author</span>
              <span className={styles.pin}>Pinned</span>
            </p>
            <p className={styles.text}>{reel.pinned}</p>
          </div>
        </li>
        {comments?.map((c) => (
          <li key={c.id} className={styles.item}>
            <span className={styles.initial} aria-hidden data-anon={c.isAnon || undefined}>{c.author.replace(/^An?(?=[A-Z])/, '').charAt(0)}</span>
            <div>
              <p className={styles.meta}>
                <span className={styles.author}>{c.author}</span>
                <time className={styles.time} dateTime={c.createdAt}>{timeAgo(c.createdAt)}</time>
              </p>
              <p className={styles.text}>{c.body}</p>
            </div>
          </li>
        ))}
      </ul>
      {comments === null && <p className={styles.status}>Loading comments</p>}
      {comments?.length === 0 && !loadError && <p className={styles.status}>No comments yet. Say what you noticed in this edit.</p>}
      {loadError && <p className={styles.status}>Comments couldn’t load. Close this and open it again.</p>}
      {more && comments && (
        <button type="button" className={styles.loadMore} onClick={() => loadOlder(comments[comments.length - 1].id)}>Load older comments</button>
      )}
    </Sheet>
  );
}
