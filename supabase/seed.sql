-- =============================================================================
-- LOCAL DEVELOPMENT SEED — never run against production.
-- Creates email/password test accounts (one per role) plus sample teams,
-- events, attendance, feed posts and a synthetic growth history.
-- Password for every account: rsc-dev-password
-- =============================================================================

create or replace function pg_temp.seed_user(p_id uuid, p_email text, p_name text)
returns void
language plpgsql
as $$
begin
  insert into auth.users (
    instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
    raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
    confirmation_token, email_change, email_change_token_new, recovery_token
  ) values (
    '00000000-0000-0000-0000-000000000000', p_id, 'authenticated', 'authenticated', p_email,
    extensions.crypt('rsc-dev-password', extensions.gen_salt('bf')), now(),
    '{"provider":"email","providers":["email"]}'::jsonb,
    jsonb_build_object('full_name', p_name), now(), now(), '', '', '', ''
  );
  insert into auth.identities (id, user_id, provider_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
  values (
    gen_random_uuid(), p_id, p_id::text,
    jsonb_build_object('sub', p_id::text, 'email', p_email, 'email_verified', true),
    'email', now(), now(), now()
  );
end;
$$;

do $$
declare
  cod smallint := (select id from public.divisions where slug = 'call-of-duty');
  r6 smallint := (select id from public.divisions where slug = 'rainbow-six-siege');
  owner_id uuid := '00000000-0000-4000-a000-000000000001';
  admin_id uuid := '00000000-0000-4000-a000-000000000002';
  captain_id uuid := '00000000-0000-4000-a000-000000000003';
  captain2_id uuid := '00000000-0000-4000-a000-000000000004';
  player_id uuid := '00000000-0000-4000-a000-000000000005';
  member_id uuid := '00000000-0000-4000-a000-000000000006';
  pending_id uuid := '00000000-0000-4000-a000-000000000007';
  phantom uuid := '00000000-0000-4000-b000-000000000001';
  eclipse uuid := '00000000-0000-4000-b000-000000000002';
  revenant uuid := '00000000-0000-4000-b000-000000000003';
  extra_names text[] := array[
    'Apex', 'Basilisk', 'Cipher', 'Drift', 'Echo', 'Falcon', 'Grim', 'Havoc', 'Ion',
    'Jackal', 'Kestrel', 'Lynx', 'Mirage', 'Nomad', 'Onyx', 'Phantasm', 'Quill', 'Raptor'
  ];
  i int;
  uid uuid;
  ev uuid;
begin
  -- Core role accounts --------------------------------------------------------
  perform pg_temp.seed_user(owner_id, 'owner@rsc.test', 'Wraith');
  perform pg_temp.seed_user(admin_id, 'admin@rsc.test', 'Specter');
  perform pg_temp.seed_user(captain_id, 'captain@rsc.test', 'Vanta');
  perform pg_temp.seed_user(captain2_id, 'captain2@rsc.test', 'Halcyon');
  perform pg_temp.seed_user(player_id, 'player@rsc.test', 'Nightjar');
  perform pg_temp.seed_user(member_id, 'member@rsc.test', 'Ember');
  perform pg_temp.seed_user(pending_id, 'pending@rsc.test', 'Recruit');

  update public.memberships set status = 'approved', site_role = 'owner', approved_at = now() - interval '400 days' where user_id = owner_id;
  update public.memberships set status = 'approved', site_role = 'admin', approved_at = now() - interval '380 days' where user_id = admin_id;
  update public.memberships set status = 'approved', approved_at = now() - interval '300 days' where user_id in (captain_id, captain2_id);
  update public.memberships set status = 'approved', approved_at = now() - interval '120 days' where user_id = player_id;
  update public.memberships set status = 'approved', approved_at = now() - interval '20 days' where user_id = member_id;

  update public.profiles set
    bio = 'Founding member. Keeps the lights on.',
    preferred_role_id = (select id from public.gaming_roles where name = 'Flex'),
    twitch_url = 'https://twitch.tv/rsc_wraith'
  where id = owner_id;
  update public.profiles set
    bio = 'Phantom captain. Calls the rotations.',
    preferred_role_id = (select id from public.gaming_roles where name = 'Slayer'),
    kick_url = 'https://kick.com/vanta'
  where id = captain_id;
  update public.profiles set
    bio = 'Long-range specialist.',
    preferred_role_id = (select id from public.gaming_roles where name = 'Sniper'),
    instagram_url = 'https://instagram.com/nightjar.gg'
  where id = player_id;

  insert into public.member_divisions (user_id, division_id) values
    (owner_id, cod), (owner_id, r6), (admin_id, r6), (captain_id, cod), (captain2_id, r6),
    (player_id, cod), (member_id, r6);

  -- Extra members ---------------------------------------------------------------
  for i in 1 .. array_length(extra_names, 1) loop
    uid := ('00000000-0000-4000-c000-' || lpad(i::text, 12, '0'))::uuid;
    perform pg_temp.seed_user(uid, lower(extra_names[i]) || '@rsc.test', extra_names[i]);
    update public.memberships
       set status = 'approved', approved_at = now() - make_interval(days => 360 - i * 18)
     where user_id = uid;
    insert into public.member_divisions (user_id, division_id) values (uid, case when i % 2 = 0 then r6 else cod end);
  end loop;

  -- A pending application ---------------------------------------------------------
  insert into public.applications (user_id, division_ids, competitive_interest, answers)
  values (pending_id, array[cod], true, jsonb_build_object(
    'about', 'Been playing CoD since BO2, looking for a serious squad.',
    'availability', 'Weeknights after 7pm ET, most weekends.',
    'experience', 'Played in a couple of community 4v4 ladders.'
  ));

  -- Teams -------------------------------------------------------------------------
  insert into public.teams (id, slug, name, division_id, tagline, about) values
    (phantom, 'phantom', 'RSC Phantom', cod, 'First in, last out.', 'RSC''s flagship Call of Duty roster competing in community leagues and open brackets.'),
    (eclipse, 'eclipse', 'RSC Eclipse', r6, 'Hold the site. Own the round.', 'Rainbow Six Siege squad built around disciplined defense and utility play.'),
    (revenant, 'revenant', 'RSC Revenant', cod, 'Always back for more.', 'Development Call of Duty roster for players moving into competitive play.');

  insert into public.team_members (team_id, user_id, slot, in_game_role, is_captain) values
    (phantom, captain_id, 'starter', 'Slayer', true),
    (phantom, player_id, 'starter', 'Sniper', false),
    (phantom, '00000000-0000-4000-c000-000000000001', 'starter', 'Support', false),
    (phantom, '00000000-0000-4000-c000-000000000003', 'starter', 'Entry Fragger', false),
    (phantom, '00000000-0000-4000-c000-000000000005', 'substitute', 'Flex', false),
    (eclipse, captain2_id, 'starter', 'Support', true),
    (eclipse, '00000000-0000-4000-c000-000000000002', 'starter', 'Entry Fragger', false),
    (eclipse, '00000000-0000-4000-c000-000000000004', 'starter', 'Flex', false),
    (eclipse, '00000000-0000-4000-c000-000000000006', 'starter', 'Anchor', false),
    (eclipse, '00000000-0000-4000-c000-000000000008', 'starter', 'Support', false),
    (eclipse, '00000000-0000-4000-c000-000000000010', 'substitute', 'Flex', false),
    (revenant, '00000000-0000-4000-c000-000000000007', 'starter', 'Slayer', true),
    (revenant, '00000000-0000-4000-c000-000000000009', 'starter', 'Support', false),
    (revenant, '00000000-0000-4000-c000-000000000011', 'starter', 'Sniper', false);

  update public.team_members set joined_at = now() - interval '200 days';

  -- Phantom history + schedule ------------------------------------------------------
  insert into public.team_events (team_id, kind, title, opponent, starts_at, status, result, team_score, opponent_score, created_by) values
    (phantom, 'match', 'League Week 1', 'Night Owls', now() - interval '42 days', 'completed', 'win', 3, 1, captain_id),
    (phantom, 'match', 'League Week 2', 'Iron Veil', now() - interval '35 days', 'completed', 'loss', 2, 3, captain_id),
    (phantom, 'scrim', 'Scrim block', 'Blackout GG', now() - interval '30 days', 'completed', 'win', 2, 0, captain_id),
    (phantom, 'match', 'League Week 3', 'Static Shock', now() - interval '28 days', 'completed', 'win', 3, 0, captain_id),
    (phantom, 'match', 'League Week 4', 'Crimson Tide Esports', now() - interval '21 days', 'completed', 'win', 3, 2, captain_id),
    (phantom, 'scrim', 'Scrim block', 'Polar Night', now() - interval '10 days', 'cancelled', null, null, null, captain_id);
  insert into public.team_events (team_id, kind, title, opponent, starts_at, status, placement, created_by) values
    (phantom, 'tournament', 'Winter Open', null, now() - interval '14 days', 'completed', 3, captain_id);
  insert into public.team_events (team_id, kind, title, opponent, starts_at, notes, created_by) values
    (phantom, 'match', 'League Week 6', 'Night Owls', now() + interval '3 days', 'Best of 5. Lobby opens 30 min early.', captain_id),
    (phantom, 'scrim', 'Scrim block', 'Iron Veil', now() + interval '5 days', null, captain_id),
    (phantom, 'tournament', 'Spring Showdown', null, now() + interval '18 days', 'Check-in closes 1 hour before start.', captain_id);
  insert into public.team_events (team_id, kind, title, starts_at, notes, created_by) values
    (phantom, 'training', 'VOD review', now() - interval '7 days', null, captain_id),
    (phantom, 'training', 'Strat practice', now() + interval '2 days', 'Hardpoint rotations.', captain_id);

  -- Eclipse history + schedule
  insert into public.team_events (team_id, kind, title, opponent, starts_at, status, result, team_score, opponent_score, created_by) values
    (eclipse, 'match', 'Siege League Week 1', 'Vector Five', now() - interval '40 days', 'completed', 'loss', 5, 7, captain2_id),
    (eclipse, 'match', 'Siege League Week 2', 'Hollow Point', now() - interval '33 days', 'completed', 'win', 7, 3, captain2_id),
    (eclipse, 'match', 'Siege League Week 3', 'North Gate', now() - interval '26 days', 'completed', 'draw', 6, 6, captain2_id);
  insert into public.team_events (team_id, kind, title, opponent, starts_at, created_by) values
    (eclipse, 'match', 'Siege League Week 5', 'Ashfall', now() + interval '4 days', captain2_id),
    (eclipse, 'scrim', 'Scrim block', 'Vector Five', now() + interval '6 days', captain2_id);

  -- Attendance for Phantom's past events (attending most, missing some)
  for ev in select id from public.team_events where team_id = phantom and starts_at < now() and status <> 'cancelled' loop
    insert into public.attendance (event_id, user_id, status) values (ev, captain_id, 'attending');
    insert into public.attendance (event_id, user_id, status)
      values (ev, player_id, case when random() < 0.8 then 'attending' else 'unavailable' end::public.attendance_status);
    insert into public.attendance (event_id, user_id, status)
      values (ev, '00000000-0000-4000-c000-000000000001', 'attending');
  end loop;

  -- Achievements
  insert into public.team_achievements (team_id, title, placement, achieved_on) values
    (phantom, 'Winter Open', '3rd', (now() - interval '14 days')::date),
    (eclipse, 'Community Siege Cup', 'Top 8', (now() - interval '60 days')::date);

  insert into public.team_announcements (team_id, body, created_by) values
    (phantom, 'Week 6 is a best-of-5. Be in the lobby 30 minutes early and have your loadouts locked.', captain_id),
    (eclipse, 'New defensive setups for Clubhouse are pinned in Discord — review before Thursday.', captain2_id);

  -- Activity feed
  insert into public.feed_posts (title, body, author_id, live_since) values
    ('Spring season sign-ups are open', 'Competitive tryouts for both divisions run through the end of the month. Talk to your division lead in Discord if you want a look.', owner_id, now() - interval '2 days'),
    ('Community game night this Friday', 'Custom lobbies for anyone who wants in — CoD first, Siege after. No skill requirement, just show up.', owner_id, now() - interval '6 days'),
    ('Welcome to the new RSC site', 'Profiles, team pages, schedules and attendance all live here now. Update your profile and set your preferred role.', owner_id, now() - interval '20 days'),
    ('Fall season wrap-up', 'Thanks to everyone who competed this fall.', owner_id, now() - interval '120 days');

  -- Synthetic weekly growth history for the public chart (local only)
  insert into public.metric_snapshots (snapshot_date, total_members, competitive_players, active_divisions, active_teams, division_totals)
  select
    d::date,
    greatest(4, round(6 + 18 * (1 - exp(-extract(epoch from d - (current_date - 540)) / 86400 / 200.0))))::int,
    greatest(0, round(2 + 12 * (1 - exp(-extract(epoch from d - (current_date - 540)) / 86400 / 200.0))))::int,
    2,
    case when d < current_date - 200 then 2 else 3 end,
    '{}'::jsonb
  from generate_series(current_date - 540, current_date - 7, interval '7 days') d;
end;
$$;

-- Seeded attendance fires the captain-notification trigger; start with a clean inbox.
delete from public.notifications;

select public.take_metric_snapshot();
select public.archive_stale_feed_posts();
