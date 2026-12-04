create or replace function public.payments_guard()
returns trigger language plpgsql set search_path = public as $$
declare v_ok boolean;
begin
  if tg_op = 'INSERT' then
    if new.status not in ('pending', 'manual_review') then
      raise exception 'Novos lançamentos devem começar como pendente ou em revisão';
    end if;
    if auth.uid() is not null then new.created_by := auth.uid(); end if;
    new.reviewed_by := null; new.reviewed_at := null;
    new.paid_at := null; new.refunded_at := null; new.canceled_at := null; new.failed_at := null;
    return new;
  end if;

  if new.amount_cents is distinct from old.amount_cents
     or new.order_nsu is distinct from old.order_nsu
     or new.origin is distinct from old.origin
     or new.created_by is distinct from old.created_by
     or new.created_at is distinct from old.created_at then
    raise exception 'Valor, order_nsu, origem e autoria de uma transação não podem ser alterados';
  end if;

  if new.status is distinct from old.status then
    v_ok := case old.status
      when 'pending' then new.status in ('paid', 'canceled', 'failed', 'manual_review')
      when 'manual_review' then new.status in ('paid', 'canceled', 'failed')
      when 'paid' then new.status in ('refunded', 'manual_review')
      when 'canceled' then new.status in ('manual_review')
      when 'failed' then new.status in ('manual_review')
      else false
    end;
    if not v_ok then
      raise exception 'Mudança de status inválida: % -> %', old.status, new.status;
    end if;
    if new.status = 'paid' then
      new.paid_at := now();
      new.paid_amount_cents := coalesce(new.paid_amount_cents, new.amount_cents);
    elsif new.status = 'refunded' then new.refunded_at := now();
    elsif new.status = 'canceled' then new.canceled_at := now();
    elsif new.status = 'failed' then new.failed_at := now();
    end if;
    if auth.uid() is not null then
      new.reviewed_by := auth.uid();
      new.reviewed_at := now();
    end if;
  else
    new.paid_at := old.paid_at; new.refunded_at := old.refunded_at;
    new.canceled_at := old.canceled_at; new.failed_at := old.failed_at;
    new.reviewed_by := old.reviewed_by; new.reviewed_at := old.reviewed_at;
  end if;
  return new;
end $$;
revoke execute on function public.payments_guard() from public, anon, authenticated;
create trigger payments_guard before insert or update on public.payments
  for each row execute function public.payments_guard();

create or replace function public.guests_rsvp_stamp()
returns trigger language plpgsql set search_path = public as $$
begin
  if new.rsvp_status is distinct from old.rsvp_status
     or new.rsvp_phone is distinct from old.rsvp_phone
     or new.rsvp_at is distinct from old.rsvp_at
     or new.rsvp_responded_by is distinct from old.rsvp_responded_by
     or new.rsvp_notes is distinct from old.rsvp_notes then
    if auth.uid() is not null then new.rsvp_updated_by := auth.uid(); end if;
    if new.rsvp_status is distinct from old.rsvp_status
       and new.rsvp_status <> 'pending'
       and new.rsvp_at is not distinct from old.rsvp_at then
      new.rsvp_at := now();
    end if;
  end if;
  return new;
end $$;
revoke execute on function public.guests_rsvp_stamp() from public, anon, authenticated;
create trigger guests_rsvp_stamp before update on public.guests
  for each row execute function public.guests_rsvp_stamp();