-- =============================================================================
-- RSC core: divisions, profiles, memberships, applications, permission helpers
-- Style guide refs: §3 (members-only), §4 (profiles), §7 (permissions)
-- =============================================================================

create extension if not exists citext with schema extensions;

-- ---------------------------------------------------------------- enums
create type public.membership_status as enum ('pending', 'approved', 'rejected', 'removed');
create type public.site_role as enum ('member', 'admin', 'owner');
create type public.application_status as enum ('pending', 'approved', 'rejected');

-- ---------------------------------------------------------------- utilities
create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

-- ---------------------------------------------------------------- divisions
create table public.divisions (
  id smallint generated always as identity primary key,
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  name text not null check (char_length(name) between 2 and 48),
  short_name text not null check (char_length(short_name) between 2 and 12),
  active boolean not null default true,
  sort smallint not null default 0
);

insert into public.divisions (slug, name, short_name, sort) values
  ('call-of-duty', 'Call of Duty', 'CoD', 1),
  ('rainbow-six-siege', 'Rainbow Six Siege', 'R6', 2);

-- ---------------------------------------------------------------- gaming roles (profile "preferred role")
create table public.gaming_roles (
  id smallint generated always as identity primary key,
  name text not null unique check (char_length(name) between 2 and 32),
  sort smallint not null default 0
);

insert into public.gaming_roles (name, sort) values
  ('Sniper', 1), ('Slayer', 2), ('Support', 3), ('Entry Fragger', 4), ('Flex', 5);

-- ---------------------------------------------------------------- profiles (member-editable fields only)
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  username extensions.citext not null unique
    check (char_length(username) between 3 and 24 and username::text ~ '^[A-Za-z0-9_.-]+$'),
  bio text check (char_length(bio) <= 280),
  avatar_path text check (avatar_path is null or avatar_path like id::text || '/%'),
  twitch_url text check (twitch_url is null or twitch_url ~ '^https://(www\.)?twitch\.tv/[A-Za-z0-9_]{2,30}/?$'),
  kick_url text check (kick_url is null or kick_url ~ '^https://(www\.)?kick\.com/[A-Za-z0-9_-]{2,30}/?$'),
  instagram_url text check (instagram_url is null or instagram_url ~ '^https://(www\.)?instagram\.com/[A-Za-z0-9_.]{1,30}/?$'),
  preferred_role_id smallint references public.gaming_roles (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger profiles_set_updated_at before update on public.profiles
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------- memberships (privileged fields)
create table public.memberships (
  user_id uuid primary key references public.profiles (id) on delete cascade,
  status public.membership_status not null default 'pending',
  site_role public.site_role not null default 'member',
  approved_at timestamptz,
  approved_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index memberships_status_approved_at_idx on public.memberships (status, approved_at desc);

create trigger memberships_set_updated_at before update on public.memberships
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------- division affiliation (filters + totals; never shown on profiles)
create table public.member_divisions (
  user_id uuid not null references public.profiles (id) on delete cascade,
  division_id smallint not null references public.divisions (id) on delete cascade,
  primary key (user_id, division_id)
);

create index member_divisions_division_idx on public.member_divisions (division_id);

-- ---------------------------------------------------------------- recruitment applications
create table public.applications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  division_ids smallint[] not null default '{}',
  competitive_interest boolean not null default false,
  answers jsonb not null default '{}'::jsonb check (jsonb_typeof(answers) = 'object'),
  status public.application_status not null default 'pending',
  review_note text check (char_length(review_note) <= 500),
  reviewed_by uuid references public.profiles (id) on delete set null,
  reviewed_at timestamptz,
  created_at timestamptz not null default now()
);

create unique index applications_one_open_per_user on public.applications (user_id) where status = 'pending';
create index applications_status_created_idx on public.applications (status, created_at);

-- =============================================================================
-- Permission helpers. SECURITY DEFINER so they can read memberships without
-- recursing through RLS; each only ever reports on the *calling* user.
-- =============================================================================

create or replace function public.is_member()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.memberships m
    where m.user_id = (select auth.uid()) and m.status = 'approved'
  );
$$;

create or replace function public.is_owner()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.memberships m
    where m.user_id = (select auth.uid()) and m.status = 'approved' and m.site_role = 'owner'
  );
$$;

create or replace function public.is_admin_or_owner()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.memberships m
    where m.user_id = (select auth.uid()) and m.status = 'approved' and m.site_role in ('admin', 'owner')
  );
$$;

revoke execute on function public.is_member(), public.is_owner(), public.is_admin_or_owner() from public, anon;
grant execute on function public.is_member(), public.is_owner(), public.is_admin_or_owner() to authenticated;

-- =============================================================================
-- New auth user → profile (username from Discord) + pending membership
-- =============================================================================

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  meta jsonb := coalesce(new.raw_user_meta_data, '{}'::jsonb);
  raw_name text;
  base text;
  candidate text;
  suffix int := 0;
begin
  raw_name := coalesce(
    nullif(meta -> 'custom_claims' ->> 'global_name', ''),
    nullif(meta ->> 'full_name', ''),
    nullif(meta ->> 'user_name', ''),
    nullif(meta ->> 'name', ''),
    nullif(split_part(coalesce(new.email, ''), '@', 1), ''),
    'operator'
  );

  -- Discord legacy names may carry a #discriminator; drop it, then keep URL-safe chars.
  base := regexp_replace(split_part(raw_name, '#', 1), '[^A-Za-z0-9_.-]', '', 'g');
  base := left(base, 20);
  if char_length(base) < 3 then
    base := 'operator' || base;
  end if;

  candidate := base;
  while exists (select 1 from public.profiles p where p.username = candidate::extensions.citext) loop
    suffix := suffix + 1;
    candidate := left(base, 20) || suffix::text;
  end loop;

  insert into public.profiles (id, username) values (new.id, candidate);
  insert into public.memberships (user_id) values (new.id);
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- =============================================================================
-- Application review (Owners + Administrators)
-- =============================================================================

create or replace function public.approve_application(p_application uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  app public.applications;
begin
  if not public.is_admin_or_owner() then
    raise exception 'Only Owners and Administrators can review applications' using errcode = '42501';
  end if;

  select * into app from public.applications where id = p_application for update;
  if not found or app.status <> 'pending' then
    raise exception 'Application is not awaiting review' using errcode = 'P0002';
  end if;

  update public.applications
     set status = 'approved', reviewed_by = auth.uid(), reviewed_at = now()
   where id = p_application;

  update public.memberships
     set status = 'approved', approved_at = now(), approved_by = auth.uid()
   where user_id = app.user_id and status in ('pending', 'rejected');

  insert into public.member_divisions (user_id, division_id)
  select app.user_id, d.id from public.divisions d where d.id = any (app.division_ids)
  on conflict do nothing;
end;
$$;

create or replace function public.reject_application(p_application uuid, p_note text default null)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  app public.applications;
begin
  if not public.is_admin_or_owner() then
    raise exception 'Only Owners and Administrators can review applications' using errcode = '42501';
  end if;

  select * into app from public.applications where id = p_application for update;
  if not found or app.status <> 'pending' then
    raise exception 'Application is not awaiting review' using errcode = 'P0002';
  end if;

  update public.applications
     set status = 'rejected', review_note = nullif(trim(p_note), ''), reviewed_by = auth.uid(), reviewed_at = now()
   where id = p_application;

  update public.memberships set status = 'rejected'
   where user_id = app.user_id and status = 'pending';
end;
$$;

-- Owner-only membership management (role changes, removal, reinstatement).
create or replace function public.set_membership(
  p_user uuid,
  p_status public.membership_status,
  p_role public.site_role
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.is_owner() then
    raise exception 'Only Owners can change membership or roles' using errcode = '42501';
  end if;
  if p_user = auth.uid() and (p_status <> 'approved' or p_role <> 'owner') then
    raise exception 'Owners cannot demote or remove themselves' using errcode = '42501';
  end if;

  update public.memberships
     set status = p_status,
         site_role = p_role,
         approved_at = case when p_status = 'approved' then coalesce(approved_at, now()) else approved_at end,
         approved_by = case when p_status = 'approved' then coalesce(approved_by, auth.uid()) else approved_by end
   where user_id = p_user;

  if not found then
    raise exception 'Member not found' using errcode = 'P0002';
  end if;
end;
$$;

revoke execute on function public.approve_application(uuid), public.reject_application(uuid, text),
  public.set_membership(uuid, public.membership_status, public.site_role) from public, anon;
grant execute on function public.approve_application(uuid), public.reject_application(uuid, text),
  public.set_membership(uuid, public.membership_status, public.site_role) to authenticated;

-- =============================================================================
-- Row-Level Security
-- =============================================================================

alter table public.divisions enable row level security;
alter table public.gaming_roles enable row level security;
alter table public.profiles enable row level security;
alter table public.memberships enable row level security;
alter table public.member_divisions enable row level security;
alter table public.applications enable row level security;

-- divisions: public reference data; Owners manage
create policy "divisions readable by everyone" on public.divisions
  for select to anon, authenticated using (true);
create policy "owners manage divisions" on public.divisions
  for all to authenticated using (public.is_owner()) with check (public.is_owner());

-- gaming roles: members read; Owners manage
create policy "gaming roles readable by signed-in users" on public.gaming_roles
  for select to authenticated using (true);
create policy "owners manage gaming roles" on public.gaming_roles
  for all to authenticated using (public.is_owner()) with check (public.is_owner());

-- profiles: members-only visibility; self or Admin/Owner may edit
create policy "members read profiles; users read their own" on public.profiles
  for select to authenticated
  using (id = (select auth.uid()) or public.is_member());
create policy "users edit own profile; admins and owners edit any" on public.profiles
  for update to authenticated
  using (id = (select auth.uid()) or public.is_admin_or_owner())
  with check (id = (select auth.uid()) or public.is_admin_or_owner());

revoke insert, update, delete on public.profiles from anon, authenticated;
grant update (username, bio, avatar_path, twitch_url, kick_url, instagram_url, preferred_role_id)
  on public.profiles to authenticated;

-- memberships: read own; members see approved rows (directory); Admin/Owner see all.
-- No direct writes — RPCs above are the only path.
create policy "membership visibility" on public.memberships
  for select to authenticated
  using (
    user_id = (select auth.uid())
    or public.is_admin_or_owner()
    or (status = 'approved' and public.is_member())
  );
revoke insert, update, delete on public.memberships from anon, authenticated;

-- member_divisions: members read; Admin/Owner manage
create policy "members read division affiliation" on public.member_divisions
  for select to authenticated
  using (user_id = (select auth.uid()) or public.is_member());
create policy "admins and owners manage division affiliation" on public.member_divisions
  for all to authenticated
  using (public.is_admin_or_owner()) with check (public.is_admin_or_owner());

-- applications: applicant reads own; Admin/Owner read all; applicant submits while pending
create policy "applicants read own; reviewers read all" on public.applications
  for select to authenticated
  using (user_id = (select auth.uid()) or public.is_admin_or_owner());
create policy "pending users submit an application" on public.applications
  for insert to authenticated
  with check (
    user_id = (select auth.uid())
    and status = 'pending'
    and exists (
      select 1 from public.memberships m
      where m.user_id = (select auth.uid()) and m.status = 'pending'
    )
  );
revoke insert, update, delete on public.applications from anon, authenticated;
grant insert (user_id, division_ids, competitive_interest, answers) on public.applications to authenticated;
revoke all on public.applications from anon;
revoke all on public.profiles from anon;
revoke all on public.memberships from anon;
revoke all on public.member_divisions from anon;
