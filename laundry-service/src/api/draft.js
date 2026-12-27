// Keeps an unfinished booking in this browser tab, so going back or refreshing doesn't lose it.
// It's gone once the tab closes or the order is placed. Card details are never part of it.
const KEY = "booking-draft";

export function loadDraft() {
    try {
        return JSON.parse(sessionStorage.getItem(KEY));
    } catch {
        return null; // Some browsers block storage. Booking works without it.
    }
}

export function saveDraft(draft) {
    try {
        sessionStorage.setItem(KEY, JSON.stringify(draft));
    } catch {}
}

export function clearDraft() {
    try {
        sessionStorage.removeItem(KEY);
    } catch {}
}
