-- =============================================================================
-- Competitive teams, rosters, schedules, results, announcements, achievements
-- Style guide refs: §5 (teams & rosters), §6 (schedules, results & records)
-- All competitive data is members-only.
-- =============================================================================

create type public.roster_slot as enum ('starter', 'substitute');
create type public.event_kind as enum ('scrim', 'match', 'tournament', 'training');
create type public.event_status as enum ('scheduled', 'completed', 'cancelled');
create type public.match_result as enum ('win', 'loss', 'draw');

-- ---------------------------------------------------------------- teams
create table public.teams (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and char_length(slug) <= 48),
  name text not null check (char_length(trim(name)) between 2 and 48),
  division_id smallint not null references public.divisions (id),
  tagline text check (char_length(tagline) <= 120),
  about text check (char_length(about) <= 1000),
  logo_path text,
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger teams_set_updated_at before update on public.teams
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------- roster
create table public.team_members (
  team_id uuid not null references public.teams (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  slot public.roster_slot not null default 'starter',
  in_game_role text check (char_length(trim(in_game_role)) between 1 and 32),
  is_captain boolean not null default false,
  joined_at timestamptz not null default now(),
  primary key (team_id, user_id)
);

create unique index team_members_one_captain on public.team_members (team_id) where is_captain;
create index team_members_user_idx on public.team_members (user_id);

-- ---------------------------------------------------------------- team helpers (caller-scoped)
create or replace function public.is_on_team(p_team uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select public.is_member() and exists (
    select 1 from public.team_members tm
    where tm.team_id = p_team and tm.user_id = (select auth.uid())
  );
$$;

create or replace function public.is_captain_of(p_team uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select public.is_member() and exists (
    select 1 from public.team_members tm
    where tm.team_id = p_team and tm.user_id = (select auth.uid()) and tm.is_captain
  );
$$;

create or replace function public.can_manage_team(p_team uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select public.is_captain_of(p_team) or public.is_owner();
$$;

revoke execute on function public.is_on_team(uuid), public.is_captain_of(uuid), public.can_manage_team(uuid) from public, anon;
grant execute on function public.is_on_team(uuid), public.is_captain_of(uuid), public.can_manage_team(uuid) to authenticated;

-- ---------------------------------------------------------------- schedule + results
create table public.team_events (
  id uuid primary key default gen_random_uuid(),
  team_id uuid not null references public.teams (id) on delete cascade,
  kind public.event_kind not null,
  title text not null check (char_length(trim(title)) between 1 and 80),
  opponent text check (char_length(trim(opponent)) between 1 and 60),
  starts_at timestamptz not null,
  notes text check (char_length(notes) <= 500),
  status public.event_status not null default 'scheduled',
  result public.match_result,
  team_score smallint check (team_score between 0 and 999),
  opponent_score smallint check (opponent_score between 0 and 999),
  placement smallint check (placement between 1 and 999),
  created_by uuid references public.profiles (id) on delete set null default auth.uid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint results_only_when_completed check (
    status = 'completed'
    or (result is null and team_score is null and opponent_score is null and placement is null)
  ),
  constraint training_has_no_opponent_or_result check (
    kind <> 'training'
    or (opponent is null and result is null and team_score is null and opponent_score is null and placement is null)
  ),
  constraint scores_come_in_pairs check ((team_score is null) = (opponent_score is null)),
  constraint placement_is_for_tournaments check (placement is null or kind = 'tournament')
);

create index team_events_team_starts_idx on public.team_events (team_id, starts_at);
create index team_events_starts_idx on public.team_events (starts_at);

create trigger team_events_set_updated_at before update on public.team_events
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------- announcements (team-only)
create table public.team_announcements (
  id uuid primary key default gen_random_uuid(),
  team_id uuid not null references public.teams (id) on delete cascade,
  body text not null check (char_length(trim(body)) between 1 and 2000),
  created_by uuid references public.profiles (id) on delete set null default auth.uid(),
  created_at timestamptz not null default now()
);

create index team_announcements_team_idx on public.team_announcements (team_id, created_at desc);

-- ---------------------------------------------------------------- achievements (members-only)
create table public.team_achievements (
  id uuid primary key default gen_random_uuid(),
  team_id uuid not null references public.teams (id) on delete cascade,
  title text not null check (char_length(trim(title)) between 1 and 100),
  placement text check (char_length(trim(placement)) between 1 and 24),
  achieved_on date not null,
  created_at timestamptz not null default now()
);

create index team_achievements_team_idx on public.team_achievements (team_id, achieved_on desc);

-- ---------------------------------------------------------------- per-team record (no cross-team ranking)
-- Wins/losses/draws from completed matches and tournaments. Scrims are history only.
create view public.team_records
with (security_invoker = true) as
select
  t.id as team_id,
  count(e.id) filter (where e.result = 'win')::int as wins,
  count(e.id) filter (where e.result = 'loss')::int as losses,
  count(e.id) filter (where e.result = 'draw')::int as draws
from public.teams t
left join public.team_events e
  on e.team_id = t.id and e.status = 'completed' and e.kind in ('match', 'tournament')
group by t.id;

-- =============================================================================
-- Roster management RPCs. Captains (own team) and Owners only.
-- None of these can change is_captain — that's set_team_captain (Owners).
-- =============================================================================

create or replace function public.roster_add(
  p_team uuid,
  p_user uuid,
  p_slot public.roster_slot default 'substitute',
  p_role text default null
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.can_manage_team(p_team) then
    raise exception 'Only this team''s captain or an Owner can change the roster' using errcode = '42501';
  end if;
  if not exists (select 1 from public.memberships m where m.user_id = p_user and m.status = 'approved') then
    raise exception 'Only current RSC members can be added to a roster' using errcode = '22023';
  end if;
  insert into public.team_members (team_id, user_id, slot, in_game_role)
  values (p_team, p_user, p_slot, nullif(trim(p_role), ''));
exception
  when unique_violation then
    raise exception 'That member is already on this roster' using errcode = '23505';
end;
$$;

create or replace function public.roster_remove(p_team uuid, p_user uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.can_manage_team(p_team) then
    raise exception 'Only this team''s captain or an Owner can change the roster' using errcode = '42501';
  end if;
  if exists (select 1 from public.team_members where team_id = p_team and user_id = p_user and is_captain) then
    raise exception 'The captain can''t be removed. An Owner must assign a new captain first.' using errcode = '42501';
  end if;
  delete from public.team_members where team_id = p_team and user_id = p_user;
  if not found then
    raise exception 'That member is not on this roster' using errcode = 'P0002';
  end if;
end;
$$;

create or replace function public.roster_set_slot(p_team uuid, p_user uuid, p_slot public.roster_slot)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.can_manage_team(p_team) then
    raise exception 'Only this team''s captain or an Owner can change the roster' using errcode = '42501';
  end if;
  update public.team_members set slot = p_slot where team_id = p_team and user_id = p_user;
  if not found then
    raise exception 'That member is not on this roster' using errcode = 'P0002';
  end if;
end;
$$;

create or replace function public.roster_set_role(p_team uuid, p_user uuid, p_role text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.can_manage_team(p_team) then
    raise exception 'Only this team''s captain or an Owner can change the roster' using errcode = '42501';
  end if;
  update public.team_members set in_game_role = nullif(trim(p_role), '') where team_id = p_team and user_id = p_user;
  if not found then
    raise exception 'That member is not on this roster' using errcode = 'P0002';
  end if;
end;
$$;

-- Owners assign (or clear, with p_user = null) a team's captain.
create or replace function public.set_team_captain(p_team uuid, p_user uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.is_owner() then
    raise exception 'Only Owners can assign team captains' using errcode = '42501';
  end if;
  if not exists (select 1 from public.teams where id = p_team) then
    raise exception 'Team not found' using errcode = 'P0002';
  end if;

  update public.team_members set is_captain = false where team_id = p_team and is_captain;

  if p_user is not null then
    if not exists (select 1 from public.memberships m where m.user_id = p_user and m.status = 'approved') then
      raise exception 'Only current RSC members can be captain' using errcode = '22023';
    end if;
    insert into public.team_members (team_id, user_id, slot, is_captain)
    values (p_team, p_user, 'starter', true)
    on conflict (team_id, user_id) do update set is_captain = true;
  end if;
end;
$$;

revoke execute on function
  public.roster_add(uuid, uuid, public.roster_slot, text),
  public.roster_remove(uuid, uuid),
  public.roster_set_slot(uuid, uuid, public.roster_slot),
  public.roster_set_role(uuid, uuid, text),
  public.set_team_captain(uuid, uuid)
from public, anon;
grant execute on function
  public.roster_add(uuid, uuid, public.roster_slot, text),
  public.roster_remove(uuid, uuid),
  public.roster_set_slot(uuid, uuid, public.roster_slot),
  public.roster_set_role(uuid, uuid, text),
  public.set_team_captain(uuid, uuid)
to authenticated;

-- =============================================================================
-- Row-Level Security
-- =============================================================================

alter table public.teams enable row level security;
alter table public.team_members enable row level security;
alter table public.team_events enable row level security;
alter table public.team_announcements enable row level security;
alter table public.team_achievements enable row level security;

-- teams: members read; Owners manage branding/creation
create policy "members read teams" on public.teams
  for select to authenticated using (public.is_member());
create policy "owners manage teams" on public.teams
  for all to authenticated using (public.is_owner()) with check (public.is_owner());

-- roster: members read; writes only via RPCs (Owners may also write directly)
create policy "members read rosters" on public.team_members
  for select to authenticated using (public.is_member());
create policy "owners manage rosters" on public.team_members
  for all to authenticated using (public.is_owner()) with check (public.is_owner());

-- events: members read competitive events; training is team-only
create policy "members read events; training is team-only" on public.team_events
  for select to authenticated
  using (
    public.is_member()
    and (kind <> 'training' or public.is_on_team(team_id) or public.is_owner())
  );
create policy "captains and owners create events" on public.team_events
  for insert to authenticated with check (public.can_manage_team(team_id));
create policy "captains and owners update events" on public.team_events
  for update to authenticated
  using (public.can_manage_team(team_id)) with check (public.can_manage_team(team_id));
create policy "captains and owners delete events" on public.team_events
  for delete to authenticated using (public.can_manage_team(team_id));

revoke insert, update on public.team_events from anon, authenticated;
grant insert (team_id, kind, title, opponent, starts_at, notes, status, result, team_score, opponent_score, placement)
  on public.team_events to authenticated;
grant update (kind, title, opponent, starts_at, notes, status, result, team_score, opponent_score, placement)
  on public.team_events to authenticated;

-- announcements: the team's roster + Owners read; captain/Owner write
create policy "team reads its announcements" on public.team_announcements
  for select to authenticated using (public.is_on_team(team_id) or public.is_owner());
create policy "captains and owners post announcements" on public.team_announcements
  for insert to authenticated with check (public.can_manage_team(team_id));
create policy "captains and owners delete announcements" on public.team_announcements
  for delete to authenticated using (public.can_manage_team(team_id));
revoke insert, update on public.team_announcements from anon, authenticated;
grant insert (team_id, body) on public.team_announcements to authenticated;

-- achievements: members read; captain/Owner write
create policy "members read achievements" on public.team_achievements
  for select to authenticated using (public.is_member());
create policy "captains and owners record achievements" on public.team_achievements
  for insert to authenticated with check (public.can_manage_team(team_id));
create policy "captains and owners update achievements" on public.team_achievements
  for update to authenticated
  using (public.can_manage_team(team_id)) with check (public.can_manage_team(team_id));
create policy "captains and owners delete achievements" on public.team_achievements
  for delete to authenticated using (public.can_manage_team(team_id));

revoke all on public.teams, public.team_members, public.team_events,
  public.team_announcements, public.team_achievements from anon;
revoke all on public.team_records from anon;
