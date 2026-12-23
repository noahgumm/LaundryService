// Cloudflare Turnstile: checks that a booking comes from a person, not a bot.
const secret = Deno.env.get("TURNSTILE_SECRET_KEY") ?? "";
const siteKey = Deno.env.get("TURNSTILE_SITE_KEY") ?? "";
const VERIFY_URL = Deno.env.get("TURNSTILE_VERIFY_URL") ||
  "https://challenges.cloudflare.com/turnstile/v0/siteverify";

// The site key is safe to send to the browser. Null until both keys are set.
export const captchaSiteKey = secret && siteKey ? siteKey : null;

export async function passedCaptcha(token: unknown): Promise<boolean> {
  if (!captchaSiteKey) return true; // Only possible in sandbox: see bookingOpen in index.ts
  if (typeof token !== "string" || !token || token.length > 2048) return false;

  const response = await fetch(VERIFY_URL, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ secret, response: token }),
  });
  const result = await response.json().catch(() => null);
  if (!result) throw new Error(`Turnstile ${response.status}`);

  // A bad secret is our setup problem, so don't blame the customer.
  const codes: string[] = result["error-codes"] ?? [];
  if (codes.some((code) => code.includes("input-secret") || code === "internal-error")) {
    throw new Error(`Turnstile: ${codes.join(", ")}`);
  }
  return result.success === true;
}
