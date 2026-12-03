-- =============================================================================
-- Member directory view + public membership metrics (style guide §2, §3)
-- =============================================================================

-- ---------------------------------------------------------------- directory
-- Approved members only (former/removed members never appear). RLS of the
-- underlying tables applies (security_invoker), so only approved members see it.
create view public.member_directory
with (security_invoker = true) as
select
  p.id,
  p.username,
  m.approved_at,
  exists (
    select 1
    from public.team_members tm
    join public.teams t on t.id = tm.team_id and t.active
    where tm.user_id = p.id
  ) as is_competitive,
  coalesce(
    array(select md.division_id from public.member_divisions md where md.user_id = p.id order by md.division_id),
    '{}'::smallint[]
  ) as division_ids
from public.profiles p
join public.memberships m on m.user_id = p.id and m.status = 'approved';

revoke all on public.member_directory from anon;

-- ---------------------------------------------------------------- public metrics
-- Definitions (documented for the launch checklist):
--   total_members        approved memberships
--   competitive_players  approved members on ≥1 active team roster (starter or sub)
--   active_divisions     divisions flagged active
--   active_teams         teams flagged active
--   divisions[].members  approved members affiliated with that division
create or replace function public.get_public_metrics()
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  with approved as (
    select user_id from public.memberships where status = 'approved'
  ),
  competitive as (
    select distinct tm.user_id
    from public.team_members tm
    join public.teams t on t.id = tm.team_id and t.active
    join approved a on a.user_id = tm.user_id
  )
  select jsonb_build_object(
    'total_members', (select count(*) from approved),
    'competitive_players', (select count(*) from competitive),
    'active_divisions', (select count(*) from public.divisions where active),
    'active_teams', (select count(*) from public.teams where active),
    'divisions', coalesce((
      select jsonb_agg(
        jsonb_build_object(
          'slug', d.slug,
          'name', d.name,
          'short_name', d.short_name,
          'members', (
            select count(*)
            from public.member_divisions md
            join approved a on a.user_id = md.user_id
            where md.division_id = d.id
          )
        ) order by d.sort
      )
      from public.divisions d
      where d.active
    ), '[]'::jsonb)
  );
$$;

-- ---------------------------------------------------------------- history snapshots
create table public.metric_snapshots (
  snapshot_date date primary key,
  total_members integer not null check (total_members >= 0),
  competitive_players integer not null check (competitive_players >= 0),
  active_divisions integer not null check (active_divisions >= 0),
  active_teams integer not null check (active_teams >= 0),
  division_totals jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

alter table public.metric_snapshots enable row level security;
-- No policies: read only through get_growth_history(); written by the nightly job.
revoke all on public.metric_snapshots from anon, authenticated;

create or replace function public.take_metric_snapshot()
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  m jsonb := public.get_public_metrics();
begin
  insert into public.metric_snapshots
    (snapshot_date, total_members, competitive_players, active_divisions, active_teams, division_totals)
  values (
    current_date,
    (m ->> 'total_members')::int,
    (m ->> 'competitive_players')::int,
    (m ->> 'active_divisions')::int,
    (m ->> 'active_teams')::int,
    coalesce((
      select jsonb_object_agg(d ->> 'slug', (d ->> 'members')::int)
      from jsonb_array_elements(m -> 'divisions') d
    ), '{}'::jsonb)
  )
  on conflict (snapshot_date) do update set
    total_members = excluded.total_members,
    competitive_players = excluded.competitive_players,
    active_divisions = excluded.active_divisions,
    active_teams = excluded.active_teams,
    division_totals = excluded.division_totals;
end;
$$;

-- One point per week (last snapshot of each week) keeps the chart light.
create or replace function public.get_growth_history()
returns table (snapshot_date date, total_members integer, competitive_players integer)
language sql
stable
security definer
set search_path = ''
as $$
  select w.snapshot_date, w.total_members, w.competitive_players
  from (
    select distinct on (date_trunc('week', s.snapshot_date))
      s.snapshot_date, s.total_members, s.competitive_players
    from public.metric_snapshots s
    order by date_trunc('week', s.snapshot_date), s.snapshot_date desc
  ) w
  order by w.snapshot_date;
$$;

revoke execute on function public.take_metric_snapshot() from public, anon, authenticated;
revoke execute on function public.get_public_metrics(), public.get_growth_history() from public;
grant execute on function public.get_public_metrics(), public.get_growth_history() to anon, authenticated;
