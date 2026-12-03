'use client';

import { useCallback, useState } from 'react';
import styles from './admin.module.css';

type Row = { id: number; slug: string; author: string; isAnon: boolean; body: string; hidden: boolean; createdAt: string };

export default function AdminPage() {
  const [token, setToken] = useState('');
  const [rows, setRows] = useState<Row[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  const call = useCallback(async (method: string, body?: unknown, t = token) => {
    const res = await fetch('/api/admin/comments', {
      method,
      headers: { authorization: `Bearer ${t}`, 'content-type': 'application/json' },
      body: body ? JSON.stringify(body) : undefined,
    });
    if (res.status === 401) throw new Error('That token is wrong. Check ADMIN_TOKEN in Vercel and try again.');
    if (!res.ok) throw new Error('The comments database didn’t respond. Try again in a minute.');
    return res.json();
  }, [token]);

  const load = useCallback(async (t = token) => {
    try { setRows(await call('GET', undefined, t)); setError(null); }
    catch (e) { setError((e as Error).message); setRows(null); }
  }, [call, token]);

  const act = async (fn: () => Promise<unknown>) => {
    try { await fn(); await load(); } catch (e) { setError((e as Error).message); }
  };

  return (
    <main className={styles.main}>
      <h1>Comment moderation</h1>
      <form className={styles.login} onSubmit={(e) => { e.preventDefault(); load(); }}>
        <label htmlFor="token">Admin token</label>
        <input id="token" type="password" value={token} onChange={(e) => setToken(e.target.value)} autoComplete="current-password" />
        <button type="submit">Load comments</button>
      </form>
      {error && <p className={styles.error} role="alert">{error}</p>}
      {rows && rows.length === 0 && <p>No comments yet.</p>}
      {rows && rows.length > 0 && (
        <table className={styles.table}>
          <thead><tr><th>Reel</th><th>Author</th><th>Comment</th><th>Posted</th><th><span className="sr-only">Actions</span></th></tr></thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.id} className={r.hidden ? styles.hidden : undefined}>
                <td><a href={`/reel/${r.slug}`}>{r.slug}</a></td>
                <td>{r.author}{r.isAnon && ' (anon)'}</td>
                <td>{r.body}</td>
                <td>{new Date(r.createdAt).toLocaleString()}</td>
                <td className={styles.actions}>
                  <button type="button" onClick={() => act(() => call('PATCH', { id: r.id, hidden: !r.hidden }))}>{r.hidden ? 'Unhide' : 'Hide'}</button>
                  <button type="button" onClick={() => { if (confirm('Delete this comment permanently?')) act(() => call('DELETE', { id: r.id })); }}>Delete</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </main>
  );
}
