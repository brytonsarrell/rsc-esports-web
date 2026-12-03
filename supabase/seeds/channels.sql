-- =============================================================================
-- LOCAL DEVELOPMENT SEED — sample chat history. Never run against production.
-- Channels themselves come from the migration (org-wide defaults + one text
-- and one voice channel per team). Idempotent: skips if messages already exist.
-- =============================================================================
do $$
declare
  general uuid := (select id from public.channels where team_id is null and kind = 'text' and name = 'general');
  phantom_chat uuid := (
    select id from public.channels
    where team_id = '00000000-0000-4000-b000-000000000001' and kind = 'text'
    order by sort limit 1
  );
begin
  if general is null or exists (select 1 from public.channel_messages) then
    return;
  end if;

  -- Sample history is backdated, so it never counts toward the send-rate limit.
  insert into public.channel_messages (channel_id, author_id, body, created_at) values
    (general, '00000000-0000-4000-a000-000000000001', 'Welcome to the RSC channels. Keep it respectful and keep it competitive.', now() - interval '2 days'),
    (general, '00000000-0000-4000-a000-000000000006', 'Anyone up for casual Siege tonight?', now() - interval '3 hours'),
    (general, '00000000-0000-4000-a000-000000000004', 'I''m in after 9. Jump in Lobby when you''re on.', now() - interval '2 hours 50 minutes');

  if phantom_chat is not null then
    insert into public.channel_messages (channel_id, author_id, body, created_at) values
      (phantom_chat, '00000000-0000-4000-a000-000000000003', 'Scrim block moved to Thursday. VOD review 30 minutes before.', now() - interval '1 day'),
      (phantom_chat, '00000000-0000-4000-a000-000000000005', 'Copy. I''ll have the B-site notes ready.', now() - interval '23 hours');
  end if;
end $$;
