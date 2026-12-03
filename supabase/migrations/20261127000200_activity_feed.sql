-- =============================================================================
-- Activity feed (style guide §3)
-- Read-only for members. Only Owners publish / edit / delete / restore.
-- Posts auto-archive 90 days after they went live; a restore resets live_since
-- so the nightly job doesn't immediately re-archive the post.
-- =============================================================================

create table public.feed_posts (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(trim(title)) between 1 and 120),
  body text not null check (char_length(trim(body)) between 1 and 5000),
  author_id uuid references public.profiles (id) on delete set null default auth.uid(),
  live_since timestamptz not null default now(),
  archived_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index feed_posts_live_idx on public.feed_posts (live_since desc) where archived_at is null;

create trigger feed_posts_set_updated_at before update on public.feed_posts
  for each row execute function public.set_updated_at();

alter table public.feed_posts enable row level security;

create policy "members read live posts; owners read all" on public.feed_posts
  for select to authenticated
  using ((archived_at is null and public.is_member()) or public.is_owner());

create policy "owners publish posts" on public.feed_posts
  for insert to authenticated with check (public.is_owner());
create policy "owners edit posts" on public.feed_posts
  for update to authenticated using (public.is_owner()) with check (public.is_owner());
create policy "owners delete posts" on public.feed_posts
  for delete to authenticated using (public.is_owner());

revoke all on public.feed_posts from anon;

-- Nightly job (see cron migration). Not callable by API roles.
create or replace function public.archive_stale_feed_posts()
returns integer
language sql
security definer
set search_path = ''
as $$
  with archived as (
    update public.feed_posts
       set archived_at = now()
     where archived_at is null and live_since < now() - interval '90 days'
    returning 1
  )
  select count(*)::int from archived;
$$;

revoke execute on function public.archive_stale_feed_posts() from public, anon, authenticated;
