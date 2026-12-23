-- The Google Sheet script now sends both emails, so there's one thing to track per order.
-- Blank means the sheet and emails haven't all gone through yet.
alter table public.orders
  drop column owner_emailed_at,
  drop column customer_emailed_at,
  drop column sheet_synced_at,
  add column notified_at timestamptz;
