import { neon } from '@neondatabase/serverless';

export interface CommentRow { id: number; author: string; isAnon: boolean; body: string; createdAt: string; }
export interface AdminCommentRow extends CommentRow { slug: string; hidden: boolean; }
export type Stats = Record<string, { likes: number; comments: number; liked: boolean }>;

let client: ReturnType<typeof neon> | null = null;
function sql() {
  if (!process.env.DATABASE_URL) throw new Error('DATABASE_URL is not set');
  client ??= neon(process.env.DATABASE_URL);
  return client;
}

type Raw = { id: string | number; author_name: string; is_anon: boolean; body: string; created_at: string | Date };
const toRow = (r: Raw): CommentRow => ({
  id: Number(r.id), author: r.author_name, isAnon: r.is_anon, body: r.body, createdAt: new Date(r.created_at).toISOString(),
});

export async function listComments(slug: string, before?: number): Promise<CommentRow[]> {
  const rows = (await sql()`
    select id, author_name, is_anon, body, created_at from comments
    where reel_slug = ${slug} and not hidden and (${before ?? null}::bigint is null or id < ${before ?? null}::bigint)
    order by id desc limit 20`) as Raw[];
  return rows.map(toRow);
}

export async function addComment(c: { slug: string; author: string; isAnon: boolean; body: string; ipHash: string }): Promise<CommentRow> {
  const [r] = (await sql()`
    insert into comments (reel_slug, author_name, is_anon, body, ip_hash)
    values (${c.slug}, ${c.author}, ${c.isAnon}, ${c.body}, ${c.ipHash})
    returning id, author_name, is_anon, body, created_at`) as Raw[];
  return toRow(r);
}

export async function recentCommentCount(ipHash: string, minutes: number): Promise<number> {
  const [r] = (await sql()`select count(*)::int as n from comments
    where ip_hash = ${ipHash} and created_at > now() - make_interval(mins => ${minutes})`) as { n: number }[];
  return r.n;
}

export async function recentLikeCount(ipHash: string): Promise<number> {
  const [r] = (await sql()`select count(*)::int as n from likes
    where ip_hash = ${ipHash} and created_at > now() - interval '1 minute'`) as { n: number }[];
  return r.n;
}

export async function toggleLike(slug: string, visitorId: string, ipHash: string): Promise<{ liked: boolean; count: number }> {
  const removed = (await sql()`delete from likes where reel_slug = ${slug} and visitor_id = ${visitorId} returning 1`) as unknown[];
  if (removed.length === 0) {
    await sql()`insert into likes (reel_slug, visitor_id, ip_hash) values (${slug}, ${visitorId}, ${ipHash}) on conflict do nothing`;
  }
  const [r] = (await sql()`select count(*)::int as n from likes where reel_slug = ${slug}`) as { n: number }[];
  return { liked: removed.length === 0, count: r.n };
}

/** Like/comment counts for every reel. Never throws: the feed must render without a database. */
export async function getStats(visitorId?: string): Promise<Stats> {
  try {
    const rows = (await sql()`
      select s.slug,
        (select count(*)::int from likes l where l.reel_slug = s.slug) as likes,
        (select count(*)::int from comments c where c.reel_slug = s.slug and not c.hidden) as comments,
        exists(select 1 from likes l where l.reel_slug = s.slug and l.visitor_id = ${visitorId ?? null}::uuid) as liked
      from (select reel_slug as slug from likes union select reel_slug from comments) s`) as
      { slug: string; likes: number; comments: number; liked: boolean }[];
    return Object.fromEntries(rows.map((r) => [r.slug, { likes: r.likes, comments: r.comments, liked: r.liked }]));
  } catch (err) {
    console.error('getStats failed', err);
    return {};
  }
}

export async function listAllComments(): Promise<AdminCommentRow[]> {
  const rows = (await sql()`select id, reel_slug, author_name, is_anon, body, hidden, created_at
    from comments order by id desc limit 500`) as (Raw & { reel_slug: string; hidden: boolean })[];
  return rows.map((r) => ({ ...toRow(r), slug: r.reel_slug, hidden: r.hidden }));
}
export async function setHidden(id: number, hidden: boolean): Promise<void> {
  await sql()`update comments set hidden = ${hidden} where id = ${id}`;
}
export async function deleteComment(id: number): Promise<void> {
  await sql()`delete from comments where id = ${id}`;
}
