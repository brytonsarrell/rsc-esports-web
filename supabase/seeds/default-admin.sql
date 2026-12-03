-- =============================================================================
-- LOCAL DEVELOPMENT / DOCKER ONLY — default Owner login:  admin / admin
--
-- Never apply this to a hosted project. `supabase db push` does not run seed
-- files unless --include-seed is passed; don't pass it for production.
-- Idempotent: safe to apply to an existing local database. Re-running restores
-- the account's Owner role but doesn't change its password.
-- =============================================================================
do $$
declare
  admin_id constant uuid := '00000000-0000-4000-a000-000000000099';
begin
  if not exists (select 1 from auth.users where id = admin_id) then
    insert into auth.users (
      instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
      raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
      confirmation_token, email_change, email_change_token_new, recovery_token
    ) values (
      '00000000-0000-0000-0000-000000000000', admin_id, 'authenticated', 'authenticated', 'admin@rsc.local',
      extensions.crypt('admin', extensions.gen_salt('bf')), now(),
      '{"provider":"email","providers":["email"]}'::jsonb,
      '{"full_name":"admin"}'::jsonb, now(), now(), '', '', '', ''
    );
    insert into auth.identities (id, user_id, provider_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
    values (
      gen_random_uuid(), admin_id, admin_id::text,
      jsonb_build_object('sub', admin_id::text, 'email', 'admin@rsc.local', 'email_verified', true),
      'email', now(), now(), now()
    );
  end if;

  -- Owner = every permission in the app (style guide §7: "Full leadership control").
  update public.memberships
     set status = 'approved', site_role = 'owner', approved_at = coalesce(approved_at, now())
   where user_id = admin_id;

  insert into public.member_divisions (user_id, division_id)
  select admin_id, d.id from public.divisions d
  on conflict do nothing;
end;
$$;

select public.take_metric_snapshot();
