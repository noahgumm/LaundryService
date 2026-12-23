-- Every evening, place holds for tomorrow's pickups. Runs hourly from 6 to 10 PM
-- Springfield time (7 to 11 PM in summer; cron uses UTC) so a brief outage gets another try.
create extension if not exists pg_cron;
create extension if not exists pg_net;

select cron.schedule(
  'place-holds',
  '0 0-4 * * *',
  $$ select net.http_post(
    url := 'https://vpcjtyrrviqhhhzrxawp.supabase.co/functions/v1/bookings/holds',
    timeout_milliseconds := 60000
  ) $$
);
