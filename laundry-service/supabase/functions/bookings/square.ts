// A small client for the Square endpoints we use.
const env = (name: string) => Deno.env.get(name) ?? "";
export const live = env("SQUARE_ENVIRONMENT") === "production";
const API_URL = env("SQUARE_API_URL") ||
  (live ? "https://connect.squareup.com" : "https://connect.squareupsandbox.com");

// Safe to send to the browser. Null until Square is set up.
export const squareSettings =
  env("SQUARE_APPLICATION_ID") && env("SQUARE_LOCATION_ID") && env("SQUARE_ACCESS_TOKEN")
    ? {
      applicationId: env("SQUARE_APPLICATION_ID"),
      locationId: env("SQUARE_LOCATION_ID"),
      scriptUrl: `https://${live ? "" : "sandbox."}web.squarecdn.com/v1/square.js`,
    }
    : null;

// The bank or Square said no to this card, as opposed to something being broken.
export class CardDeclined extends Error {}

async function square(method: string, path: string, body?: unknown): Promise<any> {
  const response = await fetch(`${API_URL}/v2${path}`, {
    method,
    headers: {
      Authorization: `Bearer ${env("SQUARE_ACCESS_TOKEN")}`,
      "Content-Type": "application/json",
      "Square-Version": "2026-12-16",
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  const result = await response.json().catch(() => ({}));
  if (response.ok) return result;

  const problem = result.errors?.[0];
  if (problem?.category === "PAYMENT_METHOD_ERROR") throw new CardDeclined(problem.code);
  throw new Error(`Square ${response.status} on ${path}: ${problem?.code} ${problem?.detail ?? ""}`);
}

export async function saveCard(token: string, name: string, email: string) {
  const { customer } = await square("POST", "/customers", {
    idempotency_key: crypto.randomUUID(),
    given_name: name,
    email_address: email,
  });
  const { card } = await square("POST", "/cards", {
    idempotency_key: crypto.randomUUID(),
    source_id: token,
    card: { customer_id: customer.id },
  });
  return { customerId: customer.id, cardId: card.id, label: `${card.card_brand} ending ${card.last_4}` };
}

export const removeCard = (cardId: string) => square("POST", `/cards/${cardId}/disable`);

// With capture off, this only places a hold.
export async function createPayment(order: any, key: string, capture: boolean) {
  const { payment } = await square("POST", "/payments", {
    idempotency_key: key, // Square returns the first result for a repeated key
    source_id: order.square_card_id,
    customer_id: order.square_customer_id,
    location_id: env("SQUARE_LOCATION_ID"),
    amount_money: { amount: order.total_dollars * 100, currency: "USD" },
    autocomplete: capture,
    reference_id: String(order.id),
    note: `Laundry order #${order.id}`,
  });
  return payment;
}

export const getPayment = async (id: string) => (await square("GET", `/payments/${id}`)).payment;
export const completePayment = async (id: string) =>
  (await square("POST", `/payments/${id}/complete`, {})).payment;
export const cancelPayment = (id: string) => square("POST", `/payments/${id}/cancel`, {});
