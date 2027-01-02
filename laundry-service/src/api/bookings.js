const API_URL = process.env.REACT_APP_BOOKING_API;

async function request(options, path = "") {
    if (!API_URL) {
        throw new Error("Online booking isn't set up yet.");
    }

    let response;
    try {
        response = await fetch(API_URL + path, options);
    } catch {
        throw new Error("Couldn't connect. Please check your internet and try again.");
    }

    const body = await response.json().catch(() => ({}));
    if (!response.ok) {
        const error = new Error(body.error || "Something went wrong. Please try again.");
        error.status = response.status;
        error.pickNewDay = body.pickNewDay === true;
        throw error;
    }
    return body;
}

export const getAvailability = () => request();

export const placeOrder = (order) => request({
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(order),
});

// Answers { area: "city" } or { area: "surrounding" }, or fails with a message to show.
export const checkArea = (address) => request({
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(address),
}, "/area");

// Shown for review only. The server works out the price itself and stops the order if it differs.
export function getCosts({details, area, sameDay, prices, own, premiumDetergents = []}) {
    const bags = Number(details.bags);
    const extras = Object.entries(details.extras).map(([name, choice]) => (
        {name, choice, cost: choice === own ? 0 : bags * prices.extra}
    ));
    const detergentCost = premiumDetergents.includes(details.detergent) ? bags * prices.extra : 0;
    const total = bags * prices.bag
        + detergentCost
        + extras.reduce((sum, extra) => sum + extra.cost, 0)
        + (sameDay ? prices.sameDay : 0)
        + (area === "surrounding" ? prices.surrounding : 0);
    return {bags, detergentCost, extras, total};
}

export const formatAddress = ({street, unit, city, zip}) =>
    [street, unit, city, `MO ${zip}`].filter(Boolean).join(", ");

export const getOrders = (password) => request({
    headers: { "x-admin-password": password },
}, "/admin");

// action: "deliver", "cancel" or "retry"
export const changeOrder = (password, id, action) => request({
    method: "POST",
    headers: { "Content-Type": "application/json", "x-admin-password": password },
    body: JSON.stringify({ id, action }),
}, "/admin");

// A random ID for an order. crypto.randomUUID() would do this, but older phones and in-app browsers lack it.
export function newRequestId() {
    const bytes = crypto.getRandomValues(new Uint8Array(16));
    bytes[6] = (bytes[6] & 0x0f) | 0x40; // These two lines mark it as a standard random ID
    bytes[8] = (bytes[8] & 0x3f) | 0x80;
    const hex = Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("");
    return hex.replace(/^(.{8})(.{4})(.{4})(.{4})/, "$1-$2-$3-$4-");
}

// The server uses "YYYY-MM-DD". Build it from local parts, because toISOString()
// switches to UTC and can land on the wrong day.
export function toDateString(date) {
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");
    return `${date.getFullYear()}-${month}-${day}`;
}

export function fromDateString(text) {
    const [year, month, day] = text.split("-").map(Number);
    return new Date(year, month - 1, day);
}

export function addDays(date, count) {
    return new Date(date.getFullYear(), date.getMonth(), date.getDate() + count);
}
