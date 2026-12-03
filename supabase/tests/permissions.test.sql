-- =============================================================================
-- Permission matrix (style guide §7): enforced in the database, not just the UI.
-- Run with `npm run db:test` after `npm run db:reset` (uses supabase/seed.sql IDs).
-- =============================================================================
begin;
create extension if not exists pgtap with schema extensions;
select plan(56);

-- Seed IDs
\set owner    '''00000000-0000-4000-a000-000000000001'''
\set admin    '''00000000-0000-4000-a000-000000000002'''
\set captain  '''00000000-0000-4000-a000-000000000003'''
\set captain2 '''00000000-0000-4000-a000-000000000004'''
\set player   '''00000000-0000-4000-a000-000000000005'''
\set member   '''00000000-0000-4000-a000-000000000006'''
\set pending  '''00000000-0000-4000-a000-000000000007'''
\set phantom  '''00000000-0000-4000-b000-000000000001'''
\set eclipse  '''00000000-0000-4000-b000-000000000002'''

create function pg_temp.act_as(uid uuid) returns void language plpgsql as $$
begin
  perform set_config('role', 'authenticated', true);
  perform set_config('request.jwt.claims', json_build_object('sub', uid, 'role', 'authenticated')::text, true);
end $$;

create function pg_temp.act_as_anon() returns void language plpgsql as $$
begin
  perform set_config('role', 'anon', true);
  perform set_config('request.jwt.claims', '{"role":"anon"}', true);
end $$;

-- Fixtures (as postgres) -------------------------------------------------------
create temp table fx as
select
  (select id from public.team_events where team_id = :phantom and status = 'scheduled' and starts_at > now() and kind <> 'training' order by starts_at limit 1) as phantom_next,
  (select id from public.team_events where team_id = :eclipse and status = 'scheduled' and starts_at > now() order by starts_at limit 1) as eclipse_next;
grant select on fx to anon, authenticated;

-- ---------------------------------------------------------------- anonymous visitors
select pg_temp.act_as_anon();
select throws_ok('select * from public.profiles', '42501', null, 'anon cannot read profiles');
select throws_ok('select * from public.teams', '42501', null, 'anon cannot read teams');
select throws_ok('select * from public.metric_snapshots', '42501', null, 'anon cannot read raw snapshots');
select lives_ok('select public.get_public_metrics()', 'anon can read aggregate metrics');
select lives_ok('select * from public.get_growth_history()', 'anon can read growth history');
select throws_ok('select public.is_member()', '42501', null, 'anon cannot call permission helpers');
reset role;

-- ---------------------------------------------------------------- pending applicant
select pg_temp.act_as(:pending);
select is((select count(*)::int from public.profiles), 1, 'pending user sees only their own profile');
select is((select count(*)::int from public.teams), 0, 'pending user cannot see teams');
select is((select count(*)::int from public.feed_posts), 0, 'pending user cannot see the activity feed');
reset role;

-- ---------------------------------------------------------------- general member
select pg_temp.act_as(:member);
select cmp_ok((select count(*)::int from public.profiles), '>', 10, 'members can read member profiles');
with u as (update public.profiles set bio = 'hacked' where id = :captain returning 1)
select is(count(*)::int, 0, 'members cannot edit another member''s profile') from u;
with u as (update public.profiles set bio = 'mine' where id = :member returning 1)
select is(count(*)::int, 1, 'members can edit their own profile') from u;
select throws_ok(format('update public.memberships set site_role = %L where user_id = %L', 'owner', :member),
  '42501', null, 'members cannot raise their own role');
select throws_ok(format('select public.set_membership(%L, %L, %L)', :member, 'approved', 'owner'),
  '42501', null, 'members cannot call set_membership');
select is((select count(*)::int from public.feed_posts where archived_at is not null), 0, 'members never see archived posts');
select is((select count(*)::int from public.team_events where team_id = :phantom and kind = 'training'), 0,
  'training schedules are team-only');
select is((select count(*)::int from public.team_announcements where team_id = :phantom), 0,
  'team announcements are team-only');
select throws_ok(format('insert into public.applications (user_id) values (%L)', :member),
  '42501', null, 'approved members cannot submit another application');
select throws_ok('select public.archive_stale_feed_posts()', '42501', null, 'API roles cannot run the archive job');
reset role;

-- ---------------------------------------------------------------- player on Phantom
select pg_temp.act_as(:player);
select throws_ok(format('insert into public.team_events (team_id, kind, title, starts_at) values (%L, %L, %L, now() + interval ''1 day'')', :phantom, 'scrim', 'x'),
  '42501', null, 'players cannot schedule events');
select lives_ok(format('insert into public.attendance (event_id, user_id, status) values (%L, %L, %L)', (select phantom_next from fx), :player, 'tentative'),
  'players respond to their own team''s upcoming event');
select throws_ok(format('insert into public.attendance (event_id, user_id, status) values (%L, %L, %L)', (select eclipse_next from fx), :player, 'attending'),
  '42501', null, 'players cannot respond for another team''s event');
select throws_ok(format('insert into public.attendance (event_id, user_id, status) values (%L, %L, %L)', (select phantom_next from fx), :captain, 'unavailable'),
  '42501', null, 'players cannot respond on someone else''s behalf');
select is((select count(*)::int from public.attendance where user_id <> :player), 0, 'players only see their own attendance');
reset role;

select cmp_ok((select count(*)::int from public.notifications where recipient_id = :captain and data ->> 'player' = 'Nightjar'), '>=', 1,
  'a player response notifies their captain');

-- ---------------------------------------------------------------- captain of Phantom
select pg_temp.act_as(:captain);
select lives_ok(format('select public.roster_add(%L, %L, %L, %L)', :phantom, :member, 'substitute', 'Flex'),
  'captains add existing members to their own roster directly');
select throws_ok(format('select public.roster_add(%L, %L)', :eclipse, :member),
  '42501', null, 'captains cannot change another team''s roster');
with u as (update public.team_members set is_captain = true where team_id = :phantom and user_id = :player returning 1)
select is(count(*)::int, 0, 'captains cannot grant captaincy') from u;
select throws_ok(format('select public.roster_remove(%L, %L)', :phantom, :captain),
  '42501', null, 'the captain cannot be removed without an Owner reassigning');
select throws_ok(format('insert into public.team_events (team_id, kind, title, starts_at) values (%L, %L, %L, now() + interval ''1 day'')', :eclipse, 'scrim', 'x'),
  '42501', null, 'captains cannot schedule for another team');
select cmp_ok((select count(*)::int from public.attendance a join public.team_events e on e.id = a.event_id where e.team_id = :phantom and a.user_id <> :captain), '>', 0,
  'captains can view their team''s attendance');
reset role;

-- ---------------------------------------------------------------- administrator
select pg_temp.act_as(:admin);
select throws_ok(format('insert into public.feed_posts (title, body) values (%L, %L)', 'x', 'y'),
  '42501', null, 'administrators cannot publish feed posts');
with u as (update public.feed_posts set title = 'edited' returning 1)
select is(count(*)::int, 0, 'administrators cannot edit feed posts') from u;
reset role;

-- ---------------------------------------------------------------- owner
select pg_temp.act_as(:owner);
select lives_ok(format('insert into public.feed_posts (title, body) values (%L, %L)', 'Owner post', 'Body'),
  'owners publish feed posts');
reset role;

-- ================================================================ channels (text + voice)
-- Org-wide channels: every approved member. Team channels: that roster + Owners.
-- Voice access is enforced by the same select policy (the app mints LiveKit
-- tokens only for channels it can read as the caller).
create temp table chx as
select
  (select id from public.channels where team_id is null and kind = 'text' order by sort, name limit 1) as general,
  (select id from public.channels where team_id is null and kind = 'voice' order by sort, name limit 1) as lobby,
  (select id from public.channels where team_id = :phantom and kind = 'text') as phantom_chat,
  (select id from public.channels where team_id = :eclipse and kind = 'text') as eclipse_chat;
grant select on chx to anon, authenticated;

-- Backdated so they don't count toward the send-rate limit.
insert into public.channel_messages (channel_id, author_id, body, created_at) values
  ((select general from chx), :member, 'fixture: member in general', now() - interval '1 hour'),
  ((select phantom_chat from chx), :player, 'fixture: player in phantom', now() - interval '1 hour'),
  ((select eclipse_chat from chx), :captain2, 'fixture: eclipse only', now() - interval '1 hour');

select pg_temp.act_as_anon();
select throws_ok('select * from public.channels', '42501', null, 'anon cannot read channels');
reset role;

select pg_temp.act_as(:pending);
select is((select count(*)::int from public.channels), 0, 'pending users see no channels');
reset role;

select pg_temp.act_as(:player);
select is((select count(*)::int from public.channels where team_id = :eclipse), 0,
  'team channels are hidden from other teams');
select is((select count(*)::int from public.channels where team_id = :phantom), 2,
  'players see their own team''s text and voice channels');
select is((select count(*)::int from public.channel_messages where channel_id = (select eclipse_chat from chx)), 0,
  'team chat history is hidden from other teams');
select lives_ok(format('insert into public.channel_messages (channel_id, body) values (%L, %L)', (select phantom_chat from chx), 'gg'),
  'players post in their team chat');
select throws_ok(format('insert into public.channel_messages (channel_id, body) values (%L, %L)', (select eclipse_chat from chx), 'hi'),
  '42501', null, 'players cannot post in another team''s chat');
select throws_ok(format('insert into public.channel_messages (channel_id, body) values (%L, %L)', (select lobby from chx), 'hi'),
  '42501', null, 'nobody posts text into a voice channel');
select throws_ok(format('insert into public.channel_messages (channel_id, author_id, body) values (%L, %L, %L)', (select general from chx), :member, 'spoof'),
  '42501', null, 'members cannot post as someone else');
select throws_ok(format('insert into public.channels (kind, name) values (%L, %L)', 'text', 'rogue'),
  '42501', null, 'members cannot create channels');
with d as (delete from public.channel_messages where author_id <> :player returning 1)
select is(count(*)::int, 0, 'members cannot delete other members'' messages') from d;
reset role;

select pg_temp.act_as(:admin);
select is((select count(*)::int from public.channels where team_id is not null), 0,
  'administrators don''t see team channels they aren''t on');
with d as (delete from public.channel_messages where channel_id = (select general from chx) and body = 'fixture: member in general' returning 1)
select is(count(*)::int, 1, 'administrators remove messages in org-wide channels') from d;
reset role;

select pg_temp.act_as(:captain);
with d as (delete from public.channel_messages where channel_id = (select phantom_chat from chx) and author_id = :player returning 1)
select cmp_ok(count(*)::int, '>', 0, 'captains remove messages in their team chat') from d;
with d as (delete from public.channel_messages where channel_id = (select general from chx) and author_id <> :captain returning 1)
select is(count(*)::int, 0, 'captains cannot moderate org-wide channels') from d;
reset role;

select pg_temp.act_as(:owner);
select lives_ok(format('insert into public.channels (kind, name) values (%L, %L)', 'voice', 'Scrim Room'),
  'owners create org-wide channels');
select throws_ok(format('insert into public.channels (kind, name, team_id) values (%L, %L, %L)', 'text', 'side-chat', :phantom),
  '42501', null, 'team channels cannot be created by hand');
select throws_ok(format('insert into public.channels (kind, name) values (%L, %L)', 'text', 'Not A Slug'),
  '23514', null, 'text channel names must be slugs');
select lives_ok(format('insert into public.teams (slug, name, division_id) values (%L, %L, %s)', 'nova', 'RSC Nova',
  (select id from public.divisions order by id limit 1)), 'owners create a team');
select is((select count(*)::int from public.channels c join public.teams t on t.id = c.team_id where t.slug = 'nova'), 2,
  'new teams get their own text and voice channels');
reset role;

select pg_temp.act_as(:member);
select lives_ok(format('insert into public.channel_messages (channel_id, body) select %L, ''burst '' || g from generate_series(1, 8) g', (select general from chx)),
  'members can send a quick burst of messages');
select throws_ok(format('insert into public.channel_messages (channel_id, body) values (%L, %L)', (select general from chx), 'one too many'),
  '22023', null, 'flooding a channel is blocked');
reset role;

select * from finish();
rollback;
