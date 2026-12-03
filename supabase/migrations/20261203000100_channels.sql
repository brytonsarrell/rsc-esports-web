-- =============================================================================
-- Channels: Discord-style text and voice channels for approved members.
--
--   • Org-wide channels (team_id is null): every approved member can use them.
--     Owners create, rename and delete them.
--   • Team channels: each team gets one text and one voice channel, created
--     automatically. Only that team's roster and Owners can see or use them.
--
-- Voice audio is carried by LiveKit, not the database. The app mints a LiveKit
-- join token only after reading the channel through RLS, so these policies also
-- decide who can join a voice channel.
-- =============================================================================

create type public.channel_kind as enum ('text', 'voice');

-- ---------------------------------------------------------------- channels
create table public.channels (
  id uuid primary key default gen_random_uuid(),
  kind public.channel_kind not null,
  name text not null check (char_length(name) between 1 and 32 and name = trim(name)),
  topic text check (char_length(topic) <= 120),
  team_id uuid references public.teams (id) on delete cascade,
  sort smallint not null default 0,
  created_at timestamptz not null default now(),
  -- Text channels use Discord-style slugs (#scrim-talk); voice names are free text.
  constraint text_channel_names check (kind <> 'text' or name ~ '^[a-z0-9]+(-[a-z0-9]+)*$')
);

create unique index channels_unique_name
  on public.channels (team_id, kind, lower(name)) nulls not distinct;
create index channels_team_idx on public.channels (team_id);

-- Org-wide defaults. Owners can rename or remove them.
insert into public.channels (kind, name, topic, sort) values
  ('text', 'general', 'Anything RSC.', 0),
  ('voice', 'Lobby', null, 0);

-- Every team gets its own channels: existing teams now, new teams on creation.
create or replace function public.create_team_channels()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.channels (kind, name, team_id, sort) values
    ('text', 'team-chat', new.id, 0),
    ('voice', 'Team comms', new.id, 1);
  return new;
end;
$$;

revoke execute on function public.create_team_channels() from public, anon, authenticated;

create trigger teams_create_channels
  after insert on public.teams
  for each row execute function public.create_team_channels();

insert into public.channels (kind, name, team_id, sort)
select 'text'::public.channel_kind, 'team-chat', t.id, 0 from public.teams t
union all
select 'voice'::public.channel_kind, 'Team comms', t.id, 1 from public.teams t;

-- ---------------------------------------------------------------- messages
create table public.channel_messages (
  id uuid primary key default gen_random_uuid(),
  channel_id uuid not null references public.channels (id) on delete cascade,
  author_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  body text not null check (char_length(trim(body)) between 1 and 2000),
  created_at timestamptz not null default now()
);

create index channel_messages_channel_created_idx on public.channel_messages (channel_id, created_at desc);
create index channel_messages_author_created_idx on public.channel_messages (author_id, created_at desc);

-- ---------------------------------------------------------------- channel helpers (caller-scoped)
-- Caller may see and use the channel: approved member, and for team channels
-- on that team's roster (or an Owner).
create or replace function public.can_access_channel(p_channel uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.channels c
    where c.id = p_channel
      and public.is_member()
      and (c.team_id is null or public.is_on_team(c.team_id) or public.is_owner())
  );
$$;

create or replace function public.can_post_in_channel(p_channel uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select public.can_access_channel(p_channel) and exists (
    select 1 from public.channels c where c.id = p_channel and c.kind = 'text'
  );
$$;

-- Caller may remove anyone's message: Administrators and Owners in org-wide
-- channels; the team's captain (or an Owner) in team channels.
create or replace function public.can_moderate_channel(p_channel uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.channels c
    where c.id = p_channel
      and case when c.team_id is null then public.is_admin_or_owner()
               else public.can_manage_team(c.team_id) end
  );
$$;

revoke execute on function public.can_access_channel(uuid), public.can_post_in_channel(uuid),
  public.can_moderate_channel(uuid) from public, anon;
grant execute on function public.can_access_channel(uuid), public.can_post_in_channel(uuid),
  public.can_moderate_channel(uuid) to authenticated;

-- ---------------------------------------------------------------- flood protection
create or replace function public.throttle_channel_messages()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if (
    select count(*) from public.channel_messages m
    where m.author_id = new.author_id and m.created_at > now() - interval '10 seconds'
  ) >= 8 then
    raise exception 'You''re sending messages too quickly. Wait a few seconds and try again.'
      using errcode = '22023';
  end if;
  return new;
end;
$$;

revoke execute on function public.throttle_channel_messages() from public, anon, authenticated;

create trigger channel_messages_throttle
  before insert on public.channel_messages
  for each row execute function public.throttle_channel_messages();

-- =============================================================================
-- Row-Level Security
-- =============================================================================

alter table public.channels enable row level security;
alter table public.channel_messages enable row level security;

-- channels: members see org-wide channels and their own teams'; Owners see all.
-- Owners manage org-wide channels only; team channels follow their team.
create policy "members read the channels they can use" on public.channels
  for select to authenticated
  using (public.is_member() and (team_id is null or public.is_on_team(team_id) or public.is_owner()));
create policy "owners create org-wide channels" on public.channels
  for insert to authenticated
  with check (public.is_owner() and team_id is null);
create policy "owners edit org-wide channels" on public.channels
  for update to authenticated
  using (public.is_owner() and team_id is null)
  with check (public.is_owner() and team_id is null);
create policy "owners delete org-wide channels" on public.channels
  for delete to authenticated
  using (public.is_owner() and team_id is null);

revoke all on public.channels from anon;
revoke insert, update on public.channels from authenticated;
grant insert (kind, name, topic, sort) on public.channels to authenticated;
grant update (name, topic, sort) on public.channels to authenticated;

-- messages: read where you can use the channel; post as yourself in text
-- channels; authors delete their own, moderators delete any. No edits.
create policy "members read messages in their channels" on public.channel_messages
  for select to authenticated
  using (public.can_access_channel(channel_id));
create policy "members post as themselves in text channels" on public.channel_messages
  for insert to authenticated
  with check (author_id = (select auth.uid()) and public.can_post_in_channel(channel_id));
create policy "authors and moderators delete messages" on public.channel_messages
  for delete to authenticated
  using (author_id = (select auth.uid()) or public.can_moderate_channel(channel_id));

revoke all on public.channel_messages from anon;
revoke insert, update on public.channel_messages from authenticated;
grant insert (channel_id, body) on public.channel_messages to authenticated;

-- Live chat. Realtime applies the select policy above to every subscriber.
alter publication supabase_realtime add table public.channel_messages;
