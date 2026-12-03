create table if not exists comments (
  id          bigserial primary key,
  reel_slug   text not null,
  author_name text not null,
  is_anon     boolean not null default false,
  body        text not null check (char_length(body) between 1 and 500),
  ip_hash     text not null,
  hidden      boolean not null default false,
  created_at  timestamptz not null default now()
);
create index if not exists comments_reel_idx on comments (reel_slug, created_at desc) where not hidden;
create index if not exists comments_ip_idx on comments (ip_hash, created_at desc);

create table if not exists likes (
  reel_slug  text not null,
  visitor_id uuid not null,
  ip_hash    text not null default '',
  created_at timestamptz not null default now(),
  primary key (reel_slug, visitor_id)
);
create index if not exists likes_ip_idx on likes (ip_hash, created_at desc);
