-- ========== Roles ==========
create type public.app_role as enum ('admin');

create table public.user_roles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null,
  role public.app_role not null,
  created_at timestamptz not null default now(),
  unique (user_id, role)
);
grant select on public.user_roles to authenticated;
grant all on public.user_roles to service_role;
alter table public.user_roles enable row level security;

create or replace function public.has_role(_user_id uuid, _role public.app_role)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.user_roles where user_id = _user_id and role = _role)
$$;
revoke execute on function public.has_role(uuid, public.app_role) from public, anon;
grant execute on function public.has_role(uuid, public.app_role) to authenticated, service_role;

create policy "Users read own role, admins read all" on public.user_roles
  for select to authenticated
  using (user_id = (select auth.uid()) or (select public.has_role((select auth.uid()), 'admin')));

create or replace function public.enforce_max_two_admins()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.role = 'admin' and (select count(*) from public.user_roles where role = 'admin') >= 2 then
    raise exception 'Somente dois administradores são permitidos';
  end if;
  return new;
end $$;
revoke execute on function public.enforce_max_two_admins() from public, anon, authenticated;
create trigger user_roles_max_two before insert on public.user_roles
  for each row execute function public.enforce_max_two_admins();

-- ========== Admin allowlist (pending until e-mails are provided) ==========
create table public.admin_invitations (
  id uuid primary key default gen_random_uuid(),
  email text not null check (email = lower(btrim(email)) and position('@' in email) > 1),
  display_name text,
  used_at timestamptz,
  used_by uuid,
  created_at timestamptz not null default now()
);
create unique index admin_invitations_email_key on public.admin_invitations (email);
grant select on public.admin_invitations to authenticated;
grant all on public.admin_invitations to service_role;
alter table public.admin_invitations enable row level security;
create policy "Admins read allowlist" on public.admin_invitations
  for select to authenticated using ((select public.has_role((select auth.uid()), 'admin')));

create or replace function public.enforce_max_two_invitations()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if (select count(*) from public.admin_invitations) >= 2 then
    raise exception 'A lista de administradores autorizados aceita no máximo dois e-mails';
  end if;
  return new;
end $$;
revoke execute on function public.enforce_max_two_invitations() from public, anon, authenticated;
create trigger admin_invitations_max_two before insert on public.admin_invitations
  for each row execute function public.enforce_max_two_invitations();

-- ========== Shared helpers ==========
create or replace function public.set_updated_at()
returns trigger language plpgsql set search_path = public as $$
begin new.updated_at = now(); return new; end $$;
revoke execute on function public.set_updated_at() from public, anon, authenticated;

create table public.audit_log (
  id uuid primary key default gen_random_uuid(),
  table_name text not null,
  record_id text not null,
  action text not null check (action in ('insert','update','delete')),
  old_data jsonb,
  new_data jsonb,
  actor_id uuid,
  actor_role text,
  created_at timestamptz not null default now()
);
create index audit_log_created_at_idx on public.audit_log (created_at desc);
create index audit_log_record_idx on public.audit_log (table_name, record_id, created_at desc);
grant select on public.audit_log to authenticated;
grant select, insert on public.audit_log to service_role;
alter table public.audit_log enable row level security;
create policy "Admins read audit log" on public.audit_log
  for select to authenticated using ((select public.has_role((select auth.uid()), 'admin')));

create or replace function public.audit_log_immutable()
returns trigger language plpgsql set search_path = public as $$
begin raise exception 'O registro de auditoria não pode ser alterado nem apagado'; end $$;
revoke execute on function public.audit_log_immutable() from public, anon, authenticated;
create trigger audit_log_no_change before update or delete on public.audit_log
  for each row execute function public.audit_log_immutable();

create or replace function public.audit_row()
returns trigger language plpgsql security definer set search_path = public as $$
declare v_old jsonb; v_new jsonb; v_id text;
begin
  if tg_op = 'DELETE' then
    v_old := to_jsonb(old); v_id := old.id::text;
  elsif tg_op = 'UPDATE' then
    v_old := to_jsonb(old); v_new := to_jsonb(new); v_id := new.id::text;
    if (v_old - 'updated_at') = (v_new - 'updated_at') then return new; end if;
  else
    v_new := to_jsonb(new); v_id := new.id::text;
  end if;
  insert into public.audit_log (table_name, record_id, action, old_data, new_data, actor_id, actor_role)
  values (tg_table_name, v_id, lower(tg_op), v_old, v_new, auth.uid(), coalesce(auth.role(), current_user::text));
  return coalesce(new, old);
end $$;
revoke execute on function public.audit_row() from public, anon, authenticated;

create trigger user_roles_audit after insert or update or delete on public.user_roles
  for each row execute function public.audit_row();
create trigger admin_invitations_audit after insert or update or delete on public.admin_invitations
  for each row execute function public.audit_row();

-- ========== Invitations & guests ==========
create type public.rsvp_status as enum ('pending', 'confirmed', 'declined');

create table public.invitations (
  id uuid primary key default gen_random_uuid(),
  number integer not null unique check (number > 0),
  group_name text not null check (btrim(group_name) <> ''),
  category text,
  table_label text,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index invitations_table_label_idx on public.invitations (table_label);
grant select, insert, update, delete on public.invitations to authenticated;
grant all on public.invitations to service_role;
alter table public.invitations enable row level security;
create policy "Admins manage invitations" on public.invitations
  for all to authenticated
  using ((select public.has_role((select auth.uid()), 'admin')))
  with check ((select public.has_role((select auth.uid()), 'admin')));
create trigger invitations_updated_at before update on public.invitations
  for each row execute function public.set_updated_at();
create trigger invitations_audit after insert or update or delete on public.invitations
  for each row execute function public.audit_row();

create table public.guests (
  id uuid primary key default gen_random_uuid(),
  invitation_id uuid not null references public.invitations(id) on delete restrict,
  position integer not null default 1 check (position > 0),
  full_name text not null check (btrim(full_name) <> ''),
  category text,
  table_label text,
  rsvp_status public.rsvp_status not null default 'pending',
  rsvp_phone text,
  rsvp_at timestamptz,
  rsvp_responded_by text,
  rsvp_notes text,
  rsvp_updated_by uuid,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (invitation_id, position)
);
create index guests_rsvp_status_idx on public.guests (rsvp_status);
create index guests_table_label_idx on public.guests (table_label);
create index guests_category_idx on public.guests (category);
create index guests_name_idx on public.guests (lower(full_name));
grant select, insert, update, delete on public.guests to authenticated;
grant all on public.guests to service_role;
alter table public.guests enable row level security;
create policy "Admins manage guests" on public.guests
  for all to authenticated
  using ((select public.has_role((select auth.uid()), 'admin')))
  with check ((select public.has_role((select auth.uid()), 'admin')));
create trigger guests_updated_at before update on public.guests
  for each row execute function public.set_updated_at();
create trigger guests_audit after insert or update or delete on public.guests
  for each row execute function public.audit_row();

-- ========== Gifts ==========
create table public.gift_categories (
  id uuid primary key default gen_random_uuid(),
  name text not null check (btrim(name) <> ''),
  position integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create unique index gift_categories_name_key on public.gift_categories (lower(name));
grant select, insert, update, delete on public.gift_categories to authenticated;
grant all on public.gift_categories to service_role;
alter table public.gift_categories enable row level security;
create policy "Admins manage gift categories" on public.gift_categories
  for all to authenticated
  using ((select public.has_role((select auth.uid()), 'admin')))
  with check ((select public.has_role((select auth.uid()), 'admin')));
create trigger gift_categories_updated_at before update on public.gift_categories
  for each row execute function public.set_updated_at();
create trigger gift_categories_audit after insert or update or delete on public.gift_categories
  for each row execute function public.audit_row();

create table public.gifts (
  id uuid primary key default gen_random_uuid(),
  category_id uuid references public.gift_categories(id) on delete set null,
  name text not null check (btrim(name) <> ''),
  description text,
  price_cents integer not null check (price_cents > 0),
  is_available boolean not null default true,
  allow_partial boolean not null default true,
  origin text not null default 'manual' check (origin in ('manual', 'public_site')),
  external_id text unique,
  image_url text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index gifts_category_id_idx on public.gifts (category_id);
grant select, insert, update, delete on public.gifts to authenticated;
grant all on public.gifts to service_role;
alter table public.gifts enable row level security;
create policy "Admins manage gifts" on public.gifts
  for all to authenticated
  using ((select public.has_role((select auth.uid()), 'admin')))
  with check ((select public.has_role((select auth.uid()), 'admin')));
create trigger gifts_updated_at before update on public.gifts
  for each row execute function public.set_updated_at();
create trigger gifts_audit after insert or update or delete on public.gifts
  for each row execute function public.audit_row();

-- ========== Payments ledger ==========
create type public.payment_status as enum ('pending', 'paid', 'refunded', 'canceled', 'failed', 'manual_review');
create type public.payment_method as enum ('pix', 'card', 'manual');
create type public.payment_origin as enum ('infinitepay_checkout', 'infinitepay_webhook', 'pix_static', 'manual', 'public_site');

create table public.payments (
  id uuid primary key default gen_random_uuid(),
  status public.payment_status not null default 'pending',
  method public.payment_method not null,
  origin public.payment_origin not null,
  amount_cents integer not null check (amount_cents > 0),
  paid_amount_cents integer check (paid_amount_cents is null or paid_amount_cents >= 0),
  payer_name text,
  payer_email text,
  payer_phone text,
  message text,
  gift_id uuid references public.gifts(id) on delete restrict,
  order_nsu text not null unique check (btrim(order_nsu) <> ''),
  transaction_nsu text unique,
  invoice_slug text,
  receipt_url text,
  receipt_path text,
  checkout_url text,
  capture_method text,
  installments integer,
  idempotency_key text unique,
  notes text,
  created_by uuid,
  reviewed_by uuid,
  reviewed_at timestamptz,
  review_notes text,
  paid_at timestamptz,
  refunded_at timestamptz,
  canceled_at timestamptz,
  failed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint payments_paid_has_date check (status <> 'paid' or paid_at is not null),
  constraint payments_manual_paid_reviewed check (origin <> 'manual' or status <> 'paid' or reviewed_by is not null)
);
create index payments_status_idx on public.payments (status, created_at desc);
create index payments_gift_id_idx on public.payments (gift_id);
create index payments_created_at_idx on public.payments (created_at desc);
grant select, insert, update on public.payments to authenticated;
grant select, insert, update on public.payments to service_role;
alter table public.payments enable row level security;
create policy "Admins read payments" on public.payments
  for select to authenticated using ((select public.has_role((select auth.uid()), 'admin')));
create policy "Admins insert payments" on public.payments
  for insert to authenticated with check ((select public.has_role((select auth.uid()), 'admin')));
create policy "Admins update payments" on public.payments
  for update to authenticated
  using ((select public.has_role((select auth.uid()), 'admin')))
  with check ((select public.has_role((select auth.uid()), 'admin')));

create or replace function public.payments_no_delete()
returns trigger language plpgsql set search_path = public as $$
begin raise exception 'Transações não podem ser apagadas; use cancelamento ou estorno'; end $$;
revoke execute on function public.payments_no_delete() from public, anon, authenticated;
create trigger payments_no_delete before delete on public.payments
  for each row execute function public.payments_no_delete();
create trigger payments_updated_at before update on public.payments
  for each row execute function public.set_updated_at();
create trigger payments_audit after insert or update or delete on public.payments
  for each row execute function public.audit_row();

create table public.payment_events (
  id uuid primary key default gen_random_uuid(),
  provider text not null default 'infinitepay',
  event_type text not null,
  order_nsu text,
  transaction_nsu text,
  invoice_slug text,
  dedupe_key text not null unique,
  payload jsonb not null default '{}'::jsonb,
  verified boolean not null default false,
  verification jsonb,
  outcome text not null default 'received',
  payment_id uuid references public.payments(id) on delete restrict,
  received_at timestamptz not null default now()
);
create index payment_events_payment_id_idx on public.payment_events (payment_id);
create index payment_events_received_at_idx on public.payment_events (received_at desc);
create index payment_events_order_nsu_idx on public.payment_events (order_nsu);
grant select on public.payment_events to authenticated;
grant select, insert, update on public.payment_events to service_role;
alter table public.payment_events enable row level security;
create policy "Admins read payment events" on public.payment_events
  for select to authenticated using ((select public.has_role((select auth.uid()), 'admin')));

-- ========== Dashboard stats (runs with the caller's permissions) ==========
create or replace function public.get_dashboard_stats()
returns jsonb language sql stable security invoker set search_path = public as $$
  select jsonb_build_object(
    'invitations_total', (select count(*) from public.invitations),
    'guests_total', (select count(*) from public.guests),
    'confirmed', (select count(*) from public.guests where rsvp_status = 'confirmed'),
    'pending', (select count(*) from public.guests where rsvp_status = 'pending'),
    'declined', (select count(*) from public.guests where rsvp_status = 'declined'),
    'gifts_total', (select count(*) from public.gifts),
    'gifts_paid', (select count(*) from public.payments where status = 'paid' and gift_id is not null),
    'payments_paid', (select count(*) from public.payments where status = 'paid'),
    'received_cents', (select coalesce(sum(coalesce(paid_amount_cents, amount_cents)), 0) from public.payments where status = 'paid'),
    'manual_review_count', (select count(*) from public.payments where status = 'manual_review'),
    'manual_review_cents', (select coalesce(sum(amount_cents), 0) from public.payments where status = 'manual_review'),
    'pending_count', (select count(*) from public.payments where status = 'pending'),
    'pending_cents', (select coalesce(sum(amount_cents), 0) from public.payments where status = 'pending'),
    'canceled_count', (select count(*) from public.payments where status in ('canceled', 'failed')),
    'canceled_cents', (select coalesce(sum(amount_cents), 0) from public.payments where status in ('canceled', 'failed')),
    'refunded_count', (select count(*) from public.payments where status = 'refunded'),
    'refunded_cents', (select coalesce(sum(coalesce(paid_amount_cents, amount_cents)), 0) from public.payments where status = 'refunded')
  )
$$;
revoke execute on function public.get_dashboard_stats() from public, anon;
grant execute on function public.get_dashboard_stats() to authenticated, service_role;

-- ========== Private receipts storage ==========
create policy "Admins read payment receipts" on storage.objects
  for select to authenticated
  using (bucket_id = 'payment-receipts' and (select public.has_role((select auth.uid()), 'admin')));
create policy "Admins upload payment receipts" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'payment-receipts' and (select public.has_role((select auth.uid()), 'admin')));