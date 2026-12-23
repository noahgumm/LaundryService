import type { SupabaseClient } from "@supabase/supabase-js";

async function callSheet(payload: Record<string, unknown>) {
  const response = await fetch(Deno.env.get("SHEET_WEBHOOK_URL")!, {
    method: "POST",
    body: JSON.stringify({ secret: Deno.env.get("SHEET_WEBHOOK_SECRET"), ...payload }),
  });
  // Apps Script answers 200 even when it fails, so check the body too.
  const body = await response.text();
  if (!response.ok || body !== "ok") throw new Error(`Sheet ${response.status}: ${body.slice(0, 200)}`);
}

// Sends one email from your Gmail. Leave out "to" to send it to yourself.
export async function sendMessage(message: { to?: string; subject: string; body: string }) {
  if (Deno.env.get("SHEET_WEBHOOK_URL")) await callSheet({ message });
}

// Sends any recent orders that haven't gone through. Runs after every order, so
// anything that failed earlier gets another try. The script skips finished steps.
export async function notifyPending(db: SupabaseClient) {
  if (!Deno.env.get("SHEET_WEBHOOK_URL")) {
    return console.warn("SHEET_WEBHOOK_URL isn't set, so no emails were sent.");
  }

  const weekAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString();
  const { data: orders, error } = await db.from("orders").select("*")
    .is("notified_at", null)
    .gte("created_at", weekAgo)
    .neq("status", "canceled")
    .order("created_at", { ascending: false })
    .limit(10);
  if (error) return console.error("Could not load unsent orders:", error.message);

  for (const order of orders) {
    try {
      // The script adds the order to the sheet and emails you and the customer.
      await callSheet({ order });
      const { error } = await db.from("orders")
        .update({ notified_at: new Date().toISOString() }).eq("id", order.id);
      if (error) throw new Error(error.message);
    } catch (problem) {
      console.error(`Order ${order.id} not sent:`, problem);
    }
  }
}
