-- =============================================================================
-- Storage buckets (private) + scheduled jobs
-- =============================================================================

-- ---------------------------------------------------------------- buckets
-- Both private: profiles and team pages are members-only, so images are served
-- through short-lived signed URLs. SVG is excluded (can carry script).
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  ('avatars', 'avatars', false, 2097152, array['image/jpeg', 'image/png', 'image/webp']),
  ('team-logos', 'team-logos', false, 2097152, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do update set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

-- avatars/<user-id>/<file>
create policy "members view avatars; users view their own" on storage.objects
  for select to authenticated
  using (
    bucket_id = 'avatars'
    and (public.is_member() or (storage.foldername(name))[1] = (select auth.uid())::text)
  );
create policy "users upload own avatar; admins and owners upload any" on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'avatars'
    and (
      ((storage.foldername(name))[1] = (select auth.uid())::text and public.is_member())
      or public.is_admin_or_owner()
    )
  );
create policy "users replace own avatar; admins and owners replace any" on storage.objects
  for update to authenticated
  using (
    bucket_id = 'avatars'
    and (
      ((storage.foldername(name))[1] = (select auth.uid())::text and public.is_member())
      or public.is_admin_or_owner()
    )
  );
create policy "users delete own avatar; admins and owners delete any" on storage.objects
  for delete to authenticated
  using (
    bucket_id = 'avatars'
    and (
      ((storage.foldername(name))[1] = (select auth.uid())::text and public.is_member())
      or public.is_admin_or_owner()
    )
  );

-- team-logos/<team-id>/<file>
create policy "members view team logos" on storage.objects
  for select to authenticated using (bucket_id = 'team-logos' and public.is_member());
create policy "owners upload team logos" on storage.objects
  for insert to authenticated with check (bucket_id = 'team-logos' and public.is_owner());
create policy "owners replace team logos" on storage.objects
  for update to authenticated using (bucket_id = 'team-logos' and public.is_owner());
create policy "owners delete team logos" on storage.objects
  for delete to authenticated using (bucket_id = 'team-logos' and public.is_owner());

-- ---------------------------------------------------------------- scheduled jobs
create extension if not exists pg_cron with schema pg_catalog;

-- 03:15 UTC daily: archive activity-feed posts older than 90 days.
select cron.schedule('rsc-archive-feed-posts', '15 3 * * *', $$select public.archive_stale_feed_posts()$$);
-- 03:30 UTC daily: record membership totals for the public growth chart.
select cron.schedule('rsc-metric-snapshot', '30 3 * * *', $$select public.take_metric_snapshot()$$);
