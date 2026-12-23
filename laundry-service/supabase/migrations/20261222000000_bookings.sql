create table public.orders (
  id bigint generated always as identity (start with 1001) primary key,
  request_id uuid not null unique,           -- stops a double click from booking twice
  created_at timestamptz not null default now(),
  status text not null default 'new'
    check (status in ('new', 'picked_up', 'delivered', 'canceled')),
  pickup_date date not null,
  dropoff_date date not null check (dropoff_date >= pickup_date),
  name text not null,
  email text not null,
  phone text not null,
  address text not null,
  bags int not null check (bags > 0),
  extras text[] not null default '{}',
  notes text not null default '',
  total_dollars int not null,
  -- Blank means it hasn't been sent yet.
  owner_emailed_at timestamptz,
  customer_emailed_at timestamptz,
  sheet_synced_at timestamptz
);

create index orders_pickup_date_idx on public.orders (pickup_date);

-- Customer details are private: only the booking function can reach this table.
alter table public.orders enable row level security;
revoke all on public.orders from anon, authenticated;
grant select, insert, update on public.orders to service_role;

-- The one place the daily limit is set.
create function public.max_pickups_per_day() returns int
language sql immutable as $$ select 10 $$;

create function public.full_days(from_day date, to_day date) returns setof date
language sql stable set search_path = '' as $$
  select pickup_date
  from public.orders
  where status <> 'canceled' and pickup_date between from_day and to_day
  group by pickup_date
  having count(*) >= public.max_pickups_per_day()
$$;

-- Saves an order, or fails with DAY_FULL. The lock makes orders for the same day
-- wait their turn, so two people can't both take the last slot. Slots are counted
-- from the orders themselves, so canceling an order frees its slot.
create function public.place_order(
  p_request_id uuid, p_pickup_date date, p_dropoff_date date,
  p_name text, p_email text, p_phone text, p_address text,
  p_bags int, p_extras text[], p_notes text, p_total_dollars int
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
    phone, address, bags, extras, notes, total_dollars)
  values (p_request_id, p_pickup_date, p_dropoff_date, p_name, p_email,
    p_phone, p_address, p_bags, p_extras, p_notes, p_total_dollars)
  returning * into result;
  return result;
end $$;

revoke execute on function public.max_pickups_per_day(), public.full_days(date, date),
  public.place_order(uuid, date, date, text, text, text, text,
  int, text[], text, int)
  from public, anon, authenticated;
grant execute on function public.max_pickups_per_day() to service_role;
grant execute on function public.full_days(date, date) to service_role;
grant execute on function public.place_order(uuid, date, date, text, text, text, text,
  int, text[], text, int) to service_role;
