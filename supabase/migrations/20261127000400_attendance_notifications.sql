-- =============================================================================
-- Attendance + captain notifications (style guide §5)
-- Players mark Attending / Tentative / Unavailable on their own team's upcoming
-- events. Captains (and Owners) can view a team's attendance. When a player's
-- status changes, the team captain gets an on-site notification.
-- No export: there is intentionally no bulk/CSV endpoint.
-- =============================================================================

create type public.attendance_status as enum ('attending', 'tentative', 'unavailable');

create table public.attendance (
  event_id uuid not null references public.team_events (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  status public.attendance_status not null,
  updated_at timestamptz not null default now(),
  primary key (event_id, user_id)
);

create index attendance_user_idx on public.attendance (user_id);

create trigger attendance_set_updated_at before update on public.attendance
  for each row execute function public.set_updated_at();

-- Caller may respond: on the event's team, event still scheduled and in the future.
create or replace function public.can_respond_to_event(p_event uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.team_events e
    where e.id = p_event
      and e.status = 'scheduled'
      and e.starts_at > now()
      and public.is_on_team(e.team_id)
  );
$$;

-- Caller may see everyone's responses for the event: captain of that team or Owner.
create or replace function public.can_view_event_attendance(p_event uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.team_events e
    where e.id = p_event and public.can_manage_team(e.team_id)
  );
$$;

revoke execute on function public.can_respond_to_event(uuid), public.can_view_event_attendance(uuid) from public, anon;
grant execute on function public.can_respond_to_event(uuid), public.can_view_event_attendance(uuid) to authenticated;

alter table public.attendance enable row level security;

create policy "players read own; captains read their team" on public.attendance
  for select to authenticated
  using (user_id = (select auth.uid()) or public.can_view_event_attendance(event_id));
create policy "players respond for themselves" on public.attendance
  for insert to authenticated
  with check (user_id = (select auth.uid()) and public.can_respond_to_event(event_id));
create policy "players change their own response" on public.attendance
  for update to authenticated
  using (user_id = (select auth.uid()) and public.can_respond_to_event(event_id))
  with check (user_id = (select auth.uid()) and public.can_respond_to_event(event_id));

revoke all on public.attendance from anon;
revoke insert, update, delete on public.attendance from authenticated;
grant insert (event_id, user_id, status) on public.attendance to authenticated;
grant update (status) on public.attendance to authenticated;

-- ---------------------------------------------------------------- notifications
create table public.notifications (
  id uuid primary key default gen_random_uuid(),
  recipient_id uuid not null references public.profiles (id) on delete cascade,
  kind text not null check (kind in ('attendance_changed')),
  data jsonb not null default '{}'::jsonb,
  read_at timestamptz,
  created_at timestamptz not null default now()
);

create index notifications_recipient_idx on public.notifications (recipient_id, created_at desc);
create index notifications_unread_idx on public.notifications (recipient_id) where read_at is null;

alter table public.notifications enable row level security;

create policy "users read own notifications" on public.notifications
  for select to authenticated using (recipient_id = (select auth.uid()));
create policy "users mark own notifications read" on public.notifications
  for update to authenticated
  using (recipient_id = (select auth.uid())) with check (recipient_id = (select auth.uid()));
create policy "users clear own notifications" on public.notifications
  for delete to authenticated using (recipient_id = (select auth.uid()));

revoke all on public.notifications from anon;
revoke insert, update on public.notifications from authenticated;
grant update (read_at) on public.notifications to authenticated;

create or replace function public.notify_captain_of_attendance_change()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  ev record;
  player text;
begin
  if tg_op = 'UPDATE' and old.status = new.status then
    return new;
  end if;

  select e.id, e.title, e.kind, e.starts_at, t.id as team_id, t.slug as team_slug, t.name as team_name
    into ev
    from public.team_events e
    join public.teams t on t.id = e.team_id
   where e.id = new.event_id;

  select p.username::text into player from public.profiles p where p.id = new.user_id;

  insert into public.notifications (recipient_id, kind, data)
  select tm.user_id,
         'attendance_changed',
         jsonb_build_object(
           'event_id', ev.id,
           'event_title', ev.title,
           'event_kind', ev.kind,
           'event_starts_at', ev.starts_at,
           'team_id', ev.team_id,
           'team_slug', ev.team_slug,
           'team_name', ev.team_name,
           'player', player,
           'status', new.status,
           'previous_status', case when tg_op = 'UPDATE' then old.status else null end
         )
    from public.team_members tm
   where tm.team_id = ev.team_id
     and tm.is_captain
     and tm.user_id <> new.user_id;

  return new;
end;
$$;

revoke execute on function public.notify_captain_of_attendance_change() from public, anon, authenticated;

create trigger attendance_notify_captain
  after insert or update of status on public.attendance
  for each row execute function public.notify_captain_of_attendance_change();

-- Live unread badge for the notification bell (RLS still applies to Realtime).
alter publication supabase_realtime add table public.notifications;
