-- Harden admin role helpers without exposing SECURITY DEFINER RPCs.
-- Private SECURITY DEFINER functions are called by invoker-safe public wrappers
-- and directly by RLS policies. Identity is always bound to auth.uid().

create schema if not exists private;
revoke all on schema private from public, anon;
grant usage on schema private to authenticated, service_role;

create or replace function private.has_role(_user_id uuid, _role public.app_role)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select
    _user_id = (select auth.uid())
    and exists (
      select 1
      from public.user_roles ur
      where ur.user_id = _user_id
        and ur.role = _role
    );
$$;

revoke all on function private.has_role(uuid, public.app_role) from public, anon;
grant execute on function private.has_role(uuid, public.app_role) to authenticated, service_role;

create or replace function public.has_role(_user_id uuid, _role public.app_role)
returns boolean
language sql
stable
security invoker
set search_path = ''
as $$
  select private.has_role(_user_id, _role)
  where _user_id = (select auth.uid());
$$;

revoke all on function public.has_role(uuid, public.app_role) from public, anon;
grant execute on function public.has_role(uuid, public.app_role) to authenticated, service_role;

create or replace function private.claim_admin_invitation()
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user_id uuid := auth.uid();
  v_email text := lower(btrim(coalesce(auth.jwt() ->> 'email', '')));
  v_invitation_id uuid;
begin
  if v_user_id is null or v_email = '' then
    return false;
  end if;

  select id
    into v_invitation_id
    from public.admin_invitations
   where email = v_email
     and used_at is null
   for update;

  if v_invitation_id is null then
    return exists (
      select 1 from public.user_roles
       where user_id = v_user_id and role = 'admin'
    );
  end if;

  insert into public.user_roles (user_id, role)
  values (v_user_id, 'admin')
  on conflict (user_id, role) do nothing;

  update public.admin_invitations
     set used_at = now(), used_by = v_user_id
   where id = v_invitation_id
     and used_at is null;

  return exists (
    select 1 from public.user_roles
     where user_id = v_user_id and role = 'admin'
  );
end;
$$;

revoke all on function private.claim_admin_invitation() from public, anon;
grant execute on function private.claim_admin_invitation() to authenticated, service_role;

create or replace function public.claim_admin_invitation()
returns boolean
language sql
security invoker
set search_path = ''
as $$
  select private.claim_admin_invitation();
$$;

revoke all on function public.claim_admin_invitation() from public, anon;
grant execute on function public.claim_admin_invitation() to authenticated, service_role;

-- Keep the existing authorization rules, changing only the helper location.
drop policy if exists "Admins read allowlist" on public.admin_invitations;
create policy "Admins read allowlist" on public.admin_invitations
for select to authenticated
using ((select private.has_role((select auth.uid()), 'admin'::public.app_role)));

drop policy if exists "Admins read audit log" on public.audit_log;
create policy "Admins read audit log" on public.audit_log
for select to authenticated
using ((select private.has_role((select auth.uid()), 'admin'::public.app_role)));

drop policy if exists "Admins manage gift categories" on public.gift_categories;
create policy "Admins manage gift categories" on public.gift_categories
for all to authenticated
using ((select private.has_role((select auth.uid()), 'admin'::public.app_role)))
with check ((select private.has_role((select auth.uid()), 'admin'::public.app_role)));

drop policy if exists "Admins manage gifts" on public.gifts;
create policy "Admins manage gifts" on public.gifts
for all to authenticated
using ((select private.has_role((select auth.uid()), 'admin'::public.app_role)))
with check ((select private.has_role((select auth.uid()), 'admin'::public.app_role)));

drop policy if exists "Admins manage guests" on public.guests;
create policy "Admins manage guests" on public.guests
for all to authenticated
using ((select private.has_role((select auth.uid()), 'admin'::public.app_role)))
with check ((select private.has_role((select auth.uid()), 'admin'::public.app_role)));

drop policy if exists "Admins manage invitations" on public.invitations;
create policy "Admins manage invitations" on public.invitations
for all to authenticated
using ((select private.has_role((select auth.uid()), 'admin'::public.app_role)))
with check ((select private.has_role((select auth.uid()), 'admin'::public.app_role)));

drop policy if exists "Admins read payment events" on public.payment_events;
create policy "Admins read payment events" on public.payment_events
for select to authenticated
using ((select private.has_role((select auth.uid()), 'admin'::public.app_role)));

drop policy if exists "Admins insert payments" on public.payments;
create policy "Admins insert payments" on public.payments
for insert to authenticated
with check ((select private.has_role((select auth.uid()), 'admin'::public.app_role)));

drop policy if exists "Admins read payments" on public.payments;
create policy "Admins read payments" on public.payments
for select to authenticated
using ((select private.has_role((select auth.uid()), 'admin'::public.app_role)));

drop policy if exists "Admins update payments" on public.payments;
create policy "Admins update payments" on public.payments
for update to authenticated
using ((select private.has_role((select auth.uid()), 'admin'::public.app_role)))
with check ((select private.has_role((select auth.uid()), 'admin'::public.app_role)));

drop policy if exists "Users read own role, admins read all" on public.user_roles;
create policy "Users read own role, admins read all" on public.user_roles
for select to authenticated
using (
  user_id = (select auth.uid())
  or (select private.has_role((select auth.uid()), 'admin'::public.app_role))
);
