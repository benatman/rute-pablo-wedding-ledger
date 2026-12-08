alter table public.payments
  add column if not exists is_test boolean not null default false;

update public.payments
set is_test = true,
    notes = concat_ws(E'\n', nullif(notes, ''), 'TESTE TÉCNICO — pagamento real de R$ 1,00; excluído dos indicadores financeiros.')
where id = '6e9f9c25-35f4-407e-856f-0b5751ba7686'
  and order_nsu = 'rp-42429ba9-62a9-4568-b0ff-8facee969cc3';

create or replace function public.get_dashboard_stats()
returns jsonb
language sql
stable
set search_path to 'public'
as $function$
  select jsonb_build_object(
    'invitations_total', (select count(*) from public.invitations),
    'guests_total', (select count(*) from public.guests),
    'confirmed', (select count(*) from public.guests where rsvp_status = 'confirmed'),
    'pending', (select count(*) from public.guests where rsvp_status = 'pending'),
    'declined', (select count(*) from public.guests where rsvp_status = 'declined'),
    'gifts_total', (select count(*) from public.gifts where is_available = true),
    'gifts_paid', (select count(*) from public.payments where status = 'paid' and gift_id is not null and is_test = false),
    'payments_paid', (select count(*) from public.payments where status = 'paid' and is_test = false),
    'received_cents', (select coalesce(sum(coalesce(paid_amount_cents, amount_cents)), 0) from public.payments where status = 'paid' and is_test = false),
    'manual_review_count', (select count(*) from public.payments where status = 'manual_review' and is_test = false),
    'manual_review_cents', (select coalesce(sum(amount_cents), 0) from public.payments where status = 'manual_review' and is_test = false),
    'pending_count', (select count(*) from public.payments where status = 'pending' and is_test = false),
    'pending_cents', (select coalesce(sum(amount_cents), 0) from public.payments where status = 'pending' and is_test = false),
    'canceled_count', (select count(*) from public.payments where status in ('canceled', 'failed') and is_test = false),
    'canceled_cents', (select coalesce(sum(amount_cents), 0) from public.payments where status in ('canceled', 'failed') and is_test = false),
    'refunded_count', (select count(*) from public.payments where status = 'refunded' and is_test = false),
    'refunded_cents', (select coalesce(sum(coalesce(paid_amount_cents, amount_cents)), 0) from public.payments where status = 'refunded' and is_test = false)
  )
$function$;
