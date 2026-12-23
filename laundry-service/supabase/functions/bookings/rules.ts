// Prices and booking rules. Keep the prices in step with src/pages/sections/Pricing.js.
export const PRICES = {
  bag: 35,
  sameDay: 5,
  extra: 2, // each, for every bag
};

export const EXTRAS = ["Stain treatment", "Scent beads", "Fabric softener"];

export const MAX_BAGS = 10;
const BOOK_AHEAD_DAYS = 60;
const CUTOFF_HOUR = 22; // 10 PM, Springfield time. Update Intro.js and Terms.js if this changes.
// A Square hold lasts 7 days and is placed the day before pickup, so keep this at 5 or less.
export const MAX_DAYS_TO_DROPOFF = 5;

export type Order = {
  requestId: string;
  pickupDate: string;
  dropoffDate: string;
  name: string;
  email: string;
  phone: string;
  address: string;
  bags: number;
  extras: string[];
  notes: string;
  cardToken: string;
};

// Dates are "YYYY-MM-DD" strings, which also sort and compare correctly.
export function addDays(day: string, count: number): string {
  const date = new Date(`${day}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() + count);
  return date.toISOString().slice(0, 10);
}

function isRealDate(value: unknown): value is string {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00Z`);
  return !isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

export function springfieldToday(now = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Chicago",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(now);
}

function springfieldHour(now: Date): number {
  return Number(new Intl.DateTimeFormat("en-US", {
    timeZone: "America/Chicago",
    hour: "2-digit",
    hourCycle: "h23",
  }).format(now));
}

// The earliest pickup is tomorrow, or the day after once the evening cutoff passes.
export function bookingWindow(now = new Date()) {
  const today = springfieldToday(now);
  const daysAhead = springfieldHour(now) >= CUTOFF_HOUR ? 2 : 1;
  return { earliestPickup: addDays(today, daysAhead), latestPickup: addDays(today, BOOK_AHEAD_DAYS) };
}

export function calculateTotal(order: Order): number {
  return order.bags * PRICES.bag +
    order.bags * order.extras.length * PRICES.extra +
    (order.pickupDate === order.dropoffDate ? PRICES.sameDay : 0);
}

// Returns a clean order, or a message to show the customer. With pickNewDay, the site
// also reloads the calendar and sends them back to it.
export function checkOrder(
  input: any,
  now = new Date(),
): { order: Order } | { error: string; pickNewDay?: boolean } {
  const text = (value: unknown) => (typeof value === "string" ? value.trim() : "");
  // One line only: these end up in email subjects and headers.
  const line = (value: unknown) => text(value).replace(/\s+/g, " ");

  const order: Order = {
    requestId: text(input?.requestId),
    pickupDate: input?.pickupDate,
    dropoffDate: input?.dropoffDate,
    name: line(input?.name),
    email: line(input?.email),
    phone: line(input?.phone),
    address: line(input?.address),
    bags: input?.bags,
    extras: EXTRAS.filter((extra) => Array.isArray(input?.extras) && input.extras.includes(extra)),
    notes: text(input?.notes),
    cardToken: text(input?.cardToken),
  };

  if (!/^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(order.requestId)) {
    return { error: "Something went wrong. Please refresh the page and try again." };
  }
  if (!isRealDate(order.pickupDate) || !isRealDate(order.dropoffDate)) {
    return { error: "Please choose a pickup and drop-off date." };
  }
  const { earliestPickup, latestPickup } = bookingWindow(now);
  if (order.pickupDate < earliestPickup || order.pickupDate > latestPickup) {
    return { error: "That pickup day isn't available anymore. Please choose another.", pickNewDay: true };
  }
  if (
    order.dropoffDate < order.pickupDate ||
    order.dropoffDate > addDays(order.pickupDate, MAX_DAYS_TO_DROPOFF)
  ) {
    return { error: `Drop-off must be within ${MAX_DAYS_TO_DROPOFF} days after pickup.` };
  }
  if (!order.name || order.name.length > 100) return { error: "Please enter your name." };
  if (!/^[^\s@,;<>]+@[^\s@,;<>]+\.[^\s@,;<>]+$/.test(order.email) || order.email.length > 254) {
    return { error: "Please enter a valid email address." };
  }
  if (order.phone.replace(/\D/g, "").length < 10 || order.phone.length > 30) {
    return { error: "Please enter a phone number with area code." };
  }
  if (!order.address || order.address.length > 200) return { error: "Please enter your address." };
  if (!Number.isInteger(order.bags) || order.bags < 1 || order.bags > MAX_BAGS) {
    return { error: `Please choose between 1 and ${MAX_BAGS} bags.` };
  }
  if (order.notes.length > 500) return { error: "Please keep notes under 500 characters." };

  if (!order.cardToken) return { error: "Please enter your card details." };
  if (input?.cardConsent !== true) {
    return { error: "Please agree to have your card saved and charged after drop-off." };
  }

  return { order };
}
