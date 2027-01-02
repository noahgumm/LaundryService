// GET  /bookings        open dates and prices
// POST /bookings        place an order
// POST /bookings/area   check that we serve an address
// POST /bookings/holds  place holds for tomorrow (runs on a schedule)
// GET  /bookings/admin  your open orders
// POST /bookings/admin  deliver, cancel, or try a card again
import { createClient } from "@supabase/supabase-js";
import {
  bookingWindow, calculateTotal, checkAddress, checkOrder, describeOptions, DETERGENTS, EXTRAS,
  formatAddress, MAX_BAGS, MAX_DAYS_TO_DROPOFF, OWN, PREMIUM_DETERGENTS, PRICES,
} from "./rules.ts";
import { AddressProblem, findArea } from "./area.ts";
import { notifyPending } from "./notify.ts";
import { captchaSiteKey, passedCaptcha } from "./captcha.ts";
import { CardDeclined, live, removeCard, saveCard, squareSettings } from "./square.ts";
import {
  cancelOrder, deliverOrder, holdIfTomorrow, OrderProblem, placeDueHolds, placeHold,
} from "./payments.ts";

declare const EdgeRuntime: { waitUntil(promise: Promise<unknown>): void };

const secretKeys = JSON.parse(Deno.env.get("SUPABASE_SECRET_KEYS") ?? "{}");
const db = createClient(
  Deno.env.get("SUPABASE_URL")!,
  secretKeys.default ?? Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
  { auth: { persistSession: false } },
);

// Real payments need the CAPTCHA, because bots use open card forms to test stolen cards.
const bookingOpen = squareSettings !== null && (!live || captchaSiteKey !== null);
if (squareSettings && !bookingOpen) console.error("Booking is closed: the TURNSTILE_ keys aren't set.");

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "content-type, x-admin-password",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
};
const reply = (body: unknown, status = 200) => Response.json(body, { status, headers: cors });

async function getAvailability() {
  const { earliestPickup, latestPickup } = bookingWindow();
  const { data, error } = await db.rpc("full_days", { from_day: earliestPickup, to_day: latestPickup });
  if (error) throw new Error(error.message);
  return reply({
    earliestPickup, latestPickup, fullDays: data,
    prices: PRICES, detergents: DETERGENTS, premiumDetergents: PREMIUM_DETERGENTS, extras: EXTRAS, own: OWN, maxBags: MAX_BAGS, maxDaysToDropoff: MAX_DAYS_TO_DROPOFF,
    square: bookingOpen ? squareSettings : null, captchaSiteKey,
  });
}

async function checkArea(req: Request) {
  const checked = checkAddress(await req.json().catch(() => null));
  if ("error" in checked) return reply(checked, 400);
  return reply({ area: await findArea(checked.address) });
}

const confirmation = (order: any) => ({
  orderNumber: order.id,
  pickupDate: order.pickup_date,
  dropoffDate: order.dropoff_date,
  email: order.email,
  total: order.total_dollars,
});

async function placeOrder(req: Request) {
  if (!bookingOpen) return reply({ error: "Online booking isn't set up yet." }, 503);
  const input = await req.json().catch(() => null);
  const checked = checkOrder(input);
  if ("error" in checked) return reply(checked, 400);
  const { order } = checked;
  if (!await passedCaptcha(input.captchaToken)) {
    return reply({ error: "We couldn't confirm you're not a bot. Please try again." }, 403);
  }

  // Already booked, but the customer never got the answer. Don't save a second card.
  const { data: existing, error: lookupError } = await db.from("orders").select("*")
    .eq("request_id", order.requestId).maybeSingle();
  if (lookupError) throw new Error(lookupError.message);
  if (existing) return reply(confirmation(existing));

  // Checked again here, because the browser's answer can't be trusted with the price.
  const area = await findArea(order.address);
  const total = calculateTotal(order, area);
  if (input.total !== total) {
    return reply({ error: "Our prices or options just changed. Please refresh the page and try again." }, 409);
  }

  let card;
  try {
    card = await saveCard(order.cardToken, order.name, order.email);
  } catch (problem) {
    if (!(problem instanceof CardDeclined)) throw problem;
    return reply({ error: "Your card wasn't accepted. Please check it or try another." }, 402);
  }

  const { data, error } = await db.rpc("place_order", {
    p_request_id: order.requestId,
    p_pickup_date: order.pickupDate,
    p_dropoff_date: order.dropoffDate,
    p_name: order.name,
    p_email: order.email,
    p_phone: order.phone,
    p_address: formatAddress(order.address),
    p_bags: order.bags,
    p_extras: describeOptions(order, area),
    p_notes: order.notes,
    p_total_dollars: total,
    p_square_customer_id: card.customerId,
    p_square_card_id: card.cardId,
    p_card_label: card.label,
  });
  if (error || data.square_card_id !== card.cardId) {
    // This card didn't end up on an order, so don't keep it.
    await removeCard(card.cardId).catch((problem) => console.error("Removing unused card:", problem));
  }
  if (error?.message === "DAY_FULL") {
    return reply({ error: "That pickup day just filled up. Please choose another.", pickNewDay: true }, 409);
  }
  if (error) throw new Error(error.message);

  // The order is saved. Do the rest in the background so the customer isn't waiting.
  EdgeRuntime.waitUntil(Promise.all([notifyPending(db), holdIfTomorrow(db, data)]));
  return reply(confirmation(data));
}

async function isAdmin(req: Request) {
  const expected = Deno.env.get("ADMIN_PASSWORD") ?? "";
  if (expected.length < 16) return false; // Not set, or too easy to guess
  // Compare hashes so the time taken doesn't hint at the password.
  const hash = async (text: string) =>
    new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text)));
  const [given, wanted] = await Promise.all([
    hash(req.headers.get("x-admin-password") ?? ""), hash(expected),
  ]);
  return given.reduce((difference, byte, i) => difference | (byte ^ wanted[i]), 0) === 0;
}

async function listOrders() {
  const { data, error } = await db.from("orders")
    .select("id, pickup_date, dropoff_date, name, email, phone, address, bags, extras, notes, " +
      "total_dollars, payment_status, payment_error, card_label")
    .eq("status", "new").order("pickup_date").order("id");
  if (error) throw new Error(error.message);
  return reply({ orders: data });
}

async function changeOrder(req: Request) {
  const { id, action } = await req.json().catch(() => ({}));
  const { data: order, error } = await db.from("orders").select("*").eq("id", Number(id)).maybeSingle();
  if (error) throw new Error(error.message);
  if (!order || order.status !== "new") {
    return reply({ error: "That order is already finished. Refresh the list." }, 409);
  }
  try {
    if (action === "deliver") await deliverOrder(db, order);
    else if (action === "cancel") await cancelOrder(db, order);
    else if (action === "retry" && order.payment_status === "declined") await placeHold(db, order);
    else return reply({ error: "Unknown action." }, 400);
  } catch (problem) {
    if (problem instanceof CardDeclined) {
      return reply({ error: `Card declined (${problem.message}). Nothing was charged.` }, 402);
    }
    if (problem instanceof OrderProblem) return reply({ error: problem.message }, 409);
    throw problem;
  }
  return listOrders();
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  try {
    const path = new URL(req.url).pathname;
    if (path.endsWith("/admin")) {
      if (!await isAdmin(req)) return reply({ error: "Wrong password." }, 401);
      return req.method === "POST" ? await changeOrder(req) : await listOrders();
    }
    if (path.endsWith("/holds") && req.method === "POST") {
      // No password needed: it only does work that's already due, and repeats do nothing.
      await placeDueHolds(db);
      return reply({ ok: true });
    }
    if (path.endsWith("/area") && req.method === "POST") return await checkArea(req);
    if (req.method === "GET") return await getAvailability();
    if (req.method === "POST") return await placeOrder(req);
    return reply({ error: "Not allowed." }, 405);
  } catch (problem) {
    if (problem instanceof AddressProblem) return reply({ error: problem.message }, 400);
    console.error(problem);
    return reply({ error: "Something went wrong. Please try again." }, 500);
  }
});
