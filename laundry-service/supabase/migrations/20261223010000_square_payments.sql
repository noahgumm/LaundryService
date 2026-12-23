-- Payment progress for each order:
--   none       no card (orders from before payments were added)
--   card_saved waiting for the hold
--   held       hold placed, not charged
--   declined   the card was refused
--   paid       charged after drop-off
--   released   canceled, nothing charged
alter table public.orders
  add column payment_status text not null default 'none'
    check (payment_status in ('none', 'card_saved', 'held', 'declined', 'paid', 'released')),
  add column payment_attempts int not null default 0,
  add column payment_error text not null default '',
  add column card_label text not null default '',
  add column square_customer_id text,
  add column square_card_id text,
  add column square_payment_id text;

drop function public.place_order(uuid, date, date, text, text, text, text, int, text[], text, int);

-- Same as before, plus the saved card.
create function public.place_order(
  p_request_id uuid, p_pickup_date date, p_dropoff_date date,
  p_name text, p_email text, p_phone text, p_address text,
  p_bags int, p_extras text[], p_notes text, p_total_dollars int,
  p_square_customer_id text, p_square_card_id text, p_card_label text
) returns public.orders
language plpgsql set search_path = '' as $$
declare
  result public.orders;
begin
  perform pg_advisory_xact_lock(1, hashtext(p_request_id::text));
  select * into result from public.orders where request_id = p_request_id;
  if found then
    return result;
  end if;

  perform pg_advisory_xact_lock(2, p_pickup_date - date '2000-01-01');
  if (select count(*) from public.orders
      where pickup_date = p_pickup_date and status <> 'canceled')
     >= public.max_pickups_per_day() then
    raise exception 'DAY_FULL';
  end if;

  insert into public.orders (request_id, pickup_date, dropoff_date, name, email,
    phone, address, bags, extras, notes, total_dollars,
    square_customer_id, square_card_id, card_label, payment_status)
  values (p_request_id, p_pickup_date, p_dropoff_date, p_name, p_email,
    p_phone, p_address, p_bags, p_extras, p_notes, p_total_dollars,
    p_square_customer_id, p_square_card_id, p_card_label, 'card_saved')
  returning * into result;
  return result;
end $$;

revoke execute on function public.place_order(uuid, date, date, text, text, text, text,
  int, text[], text, int, text, text, text) from public, anon, authenticated;
grant execute on function public.place_order(uuid, date, date, text, text, text, text,
  int, text[], text, int, text, text, text) to service_role;
