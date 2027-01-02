// Prices and booking rules. Keep the prices in step with src/pages/sections/Pricing.js.
export const PRICES = {
  bag: 35,
  sameDay: 5,
  extra: 2, // each, for every bag
  surrounding: 10, // pickup outside the city limits. area.ts decides where that is.
};

// What customers can choose from. The checkout page builds itself from these lists.
export const OWN = "I'm supplying my own"; // Always offered, and never charged
export const DETERGENTS = ["All Free Clear Liquid Laundry Detergent"]; // Included. The first one is the default.
export const PREMIUM_DETERGENTS = ["Tyler Candle Company Diva Glamorous Wash"]; // Cost the same as an extra, per bag
export const EXTRAS = [
  {
    name: "Stain treatment",
    choices: ["Our stain remover"],
    note: "Keep items that need stain treatment separate from the rest of your laundry.",
  },
  {
    name: "Scent beads",
    choices: ["Downy Unstopables No. 26", "Downy Unstopables No. 15", "Downy Light Ocean Mist"],
  },
  {
    name: "Fabric softener",
    choices: ["Ultra Downy", "All Free Clear", "Suavitel Morning Sun"],
  },
];

export const MAX_BAGS = 10;
const BOOK_AHEAD_DAYS = 60;
const CUTOFF_HOUR = 22; // 10 PM, Springfield time. Update Intro.js and Terms.js if this changes.
// A Square hold lasts 7 days and is placed the day before pickup, so keep this at 5 or less.
export const MAX_DAYS_TO_DROPOFF = 5;

export type Area = "city" | "surrounding";
export type Address = { street: string; unit: string; city: string; zip: string };

export type Order = {
  requestId: string;
  pickupDate: string;
  dropoffDate: string;
  name: string;
  email: string;
  phone: string;
  address: Address;
  bags: number;
  detergent: string;
  extras: Record<string, string>; // Such as { "Scent beads": "Downy Light Ocean Mist" }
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

export function calculateTotal(order: Order, area: Area): number {
  const paidExtras = Object.values(order.extras).filter((choice) => choice !== OWN).length +
    (PREMIUM_DETERGENTS.includes(order.detergent) ? 1 : 0);
  return order.bags * PRICES.bag +
    order.bags * paidExtras * PRICES.extra +
    (order.pickupDate === order.dropoffDate ? PRICES.sameDay : 0) +
    (area === "surrounding" ? PRICES.surrounding : 0);
}

export const formatAddress = ({ street, unit, city, zip }: Address) =>
  [street, unit, city, `MO ${zip}`].filter(Boolean).join(", ");

// The wash choices in words, for the orders page, the sheet, and the emails.
export function describeOptions(order: Order, area: Area): string[] {
  const inWords = (choice: string) => (choice === OWN ? "customer's own" : choice);
  return [
    `Detergent: ${inWords(order.detergent)}`,
    ...Object.entries(order.extras).map(([name, choice]) => `${name}: ${inWords(choice)}`),
    ...(area === "surrounding" ? [`Outside the city (+$${PRICES.surrounding})`] : []),
  ];
}

const text = (value: unknown) => (typeof value === "string" ? value.trim() : "");
// One line only: these end up in email subjects and headers.
const line = (value: unknown) => text(value).replace(/\s+/g, " ");

export function checkAddress(input: any): { address: Address } | { error: string } {
  const address = {
    street: line(input?.street), unit: line(input?.unit), city: line(input?.city), zip: line(input?.zip),
  };
  if (!address.street || address.street.length > 100) return { error: "Please enter your street address." };
  if (address.unit.length > 30) return { error: "Please shorten your apartment or unit." };
  if (!address.city || address.city.length > 50) return { error: "Please enter your city." };
  if (!/^\d{5}$/.test(address.zip)) return { error: "Please enter your 5 digit ZIP code." };
  return { address };
}

// Returns a clean order, or a message to show the customer. With pickNewDay, the site
// also reloads the calendar and sends them back to it.
export function checkOrder(
  input: any,
  now = new Date(),
): { order: Order } | { error: string; pickNewDay?: boolean } {
  const checkedAddress = checkAddress(input?.address);
  if ("error" in checkedAddress) return checkedAddress;

  const order: Order = {
    requestId: text(input?.requestId),
    pickupDate: input?.pickupDate,
    dropoffDate: input?.dropoffDate,
    name: line(input?.name),
    email: line(input?.email),
    phone: line(input?.phone),
    address: checkedAddress.address,
    bags: input?.bags,
    detergent: text(input?.detergent),
    extras: {},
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
  if (!Number.isInteger(order.bags) || order.bags < 1 || order.bags > MAX_BAGS) {
    return { error: `Please choose between 1 and ${MAX_BAGS} bags.` };
  }
  if (![...DETERGENTS, ...PREMIUM_DETERGENTS, OWN].includes(order.detergent)) {
    return { error: "Please choose a detergent." };
  }
  for (const { name, choices } of EXTRAS) {
    const choice = input?.extras?.[name];
    if (choice === undefined) continue;
    if (![...choices, OWN].includes(choice)) return { error: `Please choose an option for ${name.toLowerCase()}.` };
    order.extras[name] = choice;
  }
  if (order.notes.length > 500) return { error: "Please keep notes under 500 characters." };

  if (!order.cardToken) return { error: "Please enter your card details." };
  if (input?.cardConsent !== true) {
    return { error: "Please agree to have your card saved and charged after drop-off." };
  }

  return { order };
}
