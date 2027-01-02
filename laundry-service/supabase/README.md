# Booking setup

Run the commands from the `laundry-service` folder.

## 1. Database

Create a project at supabase.com. The project ref is in its URL. Then:

    npx supabase login
    npx supabase link --project-ref YOUR-PROJECT-REF
    npx supabase db push --remote

## 2. Google Sheet and emails

Sign in to the Gmail account that should send the emails. Customers will see its address.

1. Create a Google Sheet, open Extensions > Apps Script, and replace what's there with
   `google-sheet/Code.gs`. Save.
2. In Project Settings, add two script properties:
   - `SECRET`: a long random value
   - `OWNER_EMAIL`: where you want new order alerts
3. Choose Deploy > New deployment > Web app. Execute as **Me**, access **Anyone**.
4. Approve the permissions. Google may warn that the app isn't verified. It's your own
   script, so open Advanced and continue.
5. Copy the web app URL, which ends in `/exec`.

If you edit the script later, use Deploy > Manage deployments > Edit > New version.
Saving alone doesn't update the live one.

## 3. Square

At developer.squareup.com, create an application. From its **Sandbox** credentials, copy the
application ID, access token, and location ID. The access token is a password: it only goes
in `supabase/functions/.env`.

## 4. Booking function

Fill in `supabase/functions/.env`, using `.env.example` there as the list of what's needed.
`ADMIN_PASSWORD` is one you make up, at least 16 characters. Then:

    npx supabase secrets set --env-file supabase/functions/.env
    npx supabase functions deploy bookings

## 5. Point the site at it

Copy `.env.example` to `.env.local`, fill in your project ref, and restart `npm start`.

## 6. Put the site online

Cloudflare builds the site whenever `main` is pushed to GitHub. Build settings:

- Root directory: `laundry-service`
- Build command: `CI=false npm run build` (a dependency's warning stops the build otherwise)
- Deploy command: `npx wrangler deploy`

The live site reads the booking address from `.env.production`. Pushing only updates the
website. After changing anything in `supabase/`, also run `db push --remote` (for new
migrations) or `functions deploy bookings`.

## Day to day

Your orders page is your site's address with `/#admin` on the end.

- **Delivered:** charges the card and emails the customer a receipt.
- **Cancel order:** customers ask by replying to their confirmation email, which goes to
  `OWNER_EMAIL`. This button releases the hold, removes the card, and opens the slot. Use this instead of
  editing Supabase, which would leave the hold in place. The sheet is only a copy.
- **Declined cards:** you get an email the evening before pickup. Once the customer sorts it
  out with their bank, use **Try card again**. For a different card, cancel and have them rebook.
- **Refunds:** use the Square Dashboard.
- **Check for unsent emails:** a blank `notified_at` means something didn't go through. The
  function's logs say why. Each new order retries anything unsent from the last 7 days.
- **Change prices:** `functions/bookings/rules.ts`, then redeploy. Update `Pricing.js` too.
- **Change the detergents, scents, or softeners:** the lists in `functions/bookings/rules.ts`, then
  redeploy. Checkout updates itself. `PREMIUM_DETERGENTS` cost the same as an extra.
  The FAQ and price list name the detergents too (`Faq.js`, `Pricing.js`).
- **Change the service area:** `MAX_MILES` in `functions/bookings/area.ts`, then redeploy. Update
  `Faq.js`, `Terms.js`, and `geoRadius` (in meters) in `public/index.html` too.
- **Address not found:** the free Census lookup misses some real addresses, mostly newer homes.
  Those customers are asked to email you.
- **Change the 10 PM cutoff:** `CUTOFF_HOUR` in `rules.ts`, then redeploy. Update `BookSection.js` and `Terms.js` too.
- **Change the daily limit:** `max_pickups_per_day()` in the database.

## How payment works

1. The card is saved at booking. Card numbers go straight to Square, never through this site.
2. A scheduled job places a hold the evening before pickup (`schedule_holds.sql`). Bookings for
   the next day get theirs right away.
3. Marking an order delivered turns the hold into a charge. If the hold has run out, the saved
   card is charged instead. The card is then removed.

Holds last 7 days, which is why drop-off can be at most 5 days after pickup.

## Going live

1. Test in sandbox with card `4111 1111 1111 1111`, CVV `111`, any future date and ZIP.
2. In `.env`, change `SQUARE_ENVIRONMENT` to `production` and swap in the production
   application ID, access token, and location ID. Run `secrets set` again.
3. Cancel any sandbox orders first. Their cards don't exist in production.
