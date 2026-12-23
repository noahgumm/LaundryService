import { loadScript } from "./loadScript";

const SCRIPT_URL = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";

// Shows Cloudflare's "are you human" check. Most people pass without doing anything.
// onToken gets a one-time token, or "" when there's no valid one.
export async function createCaptcha(siteKey, element, onToken) {
    await loadScript(SCRIPT_URL);
    const id = window.turnstile.render(element, {
        sitekey: siteKey,
        theme: "light",
        size: "flexible",
        callback: onToken,
        "expired-callback": () => onToken(""),
        "error-callback": () => onToken(""),
    });
    return {
        reset: () => { onToken(""); window.turnstile.reset(id); },
        remove: () => window.turnstile.remove(id),
    };
}
