import type { SupabaseClient } from "@supabase/supabase-js";
import * as square from "./square.ts";
import { addDays, springfieldToday } from "./rules.ts";
import { sendMessage } from "./notify.ts";

// Something to show on the orders page as is.
export class OrderProblem extends Error {}

async function update(db: SupabaseClient, id: number, changes: Record<string, unknown>) {
  const { error } = await db.from("orders").update(changes).eq("id", id);
  if (error) throw new Error(error.message);
}

// The same attempt always has the same key, so retrying after a lost connection can't
// charge twice. Only a definite "no" moves on to the next attempt. (Square's limit: 45.)
const paymentKey = (kind: "h" | "c", order: any) =>
  `${kind}-${order.request_id}-${order.payment_attempts}`;

// Cleanup only: the order is already settled, so a failure here is just logged.
async function forgetCard(order: any) {
  if (!order.square_card_id) return;
  await square.removeCard(order.square_card_id)
    .catch((problem) => console.error(`Order ${order.id}, removing card:`, problem));
}

async function recordDecline(db: SupabaseClient, order: any, problem: Error) {
  await update(db, order.id, {
    payment_status: "declined",
    payment_error: problem.message,
    payment_attempts: order.payment_attempts + 1,
    square_payment_id: null,
  });
}

export async function placeHold(db: SupabaseClient, order: any) {
  let payment;
  try {
    payment = await square.createPayment(order, paymentKey("h", order), false);
  } catch (problem) {
    if (problem instanceof square.CardDeclined) await recordDecline(db, order, problem);
    throw problem;
  }

  // If the order was canceled in the meantime, let the hold go.
  const { data, error } = await db.from("orders")
    .update({ payment_status: "held", payment_error: "", square_payment_id: payment.id })
    .eq("id", order.id).eq("status", "new").select("id");
  if (error) throw new Error(error.message);
  if (data.length === 0) await square.cancelPayment(payment.id);
}

async function holdOrAlert(db: SupabaseClient, order: any) {
  try {
    await placeHold(db, order);
  } catch (problem) {
    console.error(`Order ${order.id}, placing hold:`, problem);
    const declined = problem instanceof square.CardDeclined;
    await sendMessage({
      subject: `Order #${order.id}: ${declined ? "card declined" : "couldn't place the hold"}`,
      body: `${order.name}, ${order.phone}, ${order.email}\n` +
        `Pickup: ${order.pickup_date}\nTotal: $${order.total_dollars}\n\n` +
        (declined
          ? `Reason: ${(problem as Error).message}\nContact them before you pick up.`
          : "This wasn't the customer's card. Check the function logs in Supabase."),
    }).catch((failure) => console.error("Alert not sent:", failure));
  }
}

// Places holds for tomorrow's pickups. Running it again skips finished orders.
export async function placeDueHolds(db: SupabaseClient) {
  const today = springfieldToday();
  const { data: orders, error } = await db.from("orders").select("*")
    .eq("status", "new").eq("payment_status", "card_saved")
    .gte("pickup_date", today).lte("pickup_date", addDays(today, 1));
  if (error) throw new Error(error.message);
  for (const order of orders) await holdOrAlert(db, order);
}

// Tonight's run may have passed already, so a booking for tomorrow gets its hold now.
export async function holdIfTomorrow(db: SupabaseClient, order: any) {
  if (order.payment_status === "card_saved" && order.pickup_date <= addDays(springfieldToday(), 1)) {
    await holdOrAlert(db, order);
  }
}

async function charge(db: SupabaseClient, order: any) {
  if (order.square_payment_id) {
    let payment = await square.getPayment(order.square_payment_id);
    if (payment.status === "APPROVED") payment = await square.completePayment(payment.id);
    if (payment.status === "COMPLETED") return payment;
    // The hold ran out. Start a fresh payment below.
    order.payment_attempts += 1;
    order.square_payment_id = null;
    await update(db, order.id, { payment_attempts: order.payment_attempts, square_payment_id: null });
  }
  try {
    return await square.createPayment(order, paymentKey("c", order), true);
  } catch (problem) {
    if (problem instanceof square.CardDeclined) await recordDecline(db, order, problem);
    throw problem;
  }
}

export async function deliverOrder(db: SupabaseClient, order: any) {
  if (order.payment_status === "none") return update(db, order.id, { status: "delivered" });

  const payment = await charge(db, order);
  await update(db, order.id, {
    status: "delivered", payment_status: "paid", payment_error: "", square_payment_id: payment.id,
  });
  await forgetCard(order);
  await sendMessage({
    to: order.email,
    subject: `Your laundry is delivered (order #${order.id})`,
    body: `Hi ${order.name},\n\nYour clean laundry has been dropped off, and your card was charged ` +
      `$${order.total_dollars}.\n\nReceipt: ${payment.receipt_url}\n\nThanks for your business!`,
  }).catch((problem) => console.error(`Order ${order.id}, receipt email:`, problem));
}

export async function cancelOrder(db: SupabaseClient, order: any) {
  const payment = order.square_payment_id && await square.getPayment(order.square_payment_id);
  if (payment?.status === "COMPLETED") {
    throw new OrderProblem("This order was already charged. Refund it in your Square Dashboard.");
  }
  // Mark it before releasing, so the evening run can't leave a new hold behind.
  await update(db, order.id, {
    status: "canceled",
    payment_status: order.payment_status === "none" ? "none" : "released",
  });
  if (payment?.status === "APPROVED") await square.cancelPayment(payment.id);
  await forgetCard(order);
}
