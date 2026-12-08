-- Allow only the two pre-approved email invitations to claim admin access.
-- The function runs as the database owner, but derives identity exclusively from auth.uid()/auth.jwt().
create or replace function public.claim_admin_invitation()
returns boolean
language plpgsql
security definer
set search_path = public, auth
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

revoke execute on function public.claim_admin_invitation() from public, anon;
grant execute on function public.claim_admin_invitation() to authenticated;
