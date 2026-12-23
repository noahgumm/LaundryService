// Loads Square's card form. The card number is typed into Square's own frame,
// so it never touches this site.
let scriptPromise;

function loadScript(url) {
    if (!scriptPromise) {
        scriptPromise = new Promise((resolve, reject) => {
            const script = document.createElement("script");
            script.src = url;
            script.onload = resolve;
            script.onerror = () => {
                script.remove();
                scriptPromise = null; // Let the next visit try again
                reject(new Error("Script didn't load"));
            };
            document.head.appendChild(script);
        });
    }
    return scriptPromise;
}

export async function createCardForm(square, element) {
    await loadScript(square.scriptUrl);
    const payments = window.Square.payments(square.applicationId, square.locationId);
    const card = await payments.card();
    await card.attach(element);
    return card;
}

// Turns what was typed into a one-time token our server can use.
export async function getCardToken(card, {name, email, phone}) {
    const result = await card.tokenize({
        intent: "STORE",
        customerInitiated: true,
        sellerKeyedIn: false,
        billingContact: {givenName: name, email, phone, countryCode: "US"},
    });
    if (result.status !== "OK") {
        throw new Error(result.errors?.[0]?.message || "Please check your card details.");
    }
    return result.token;
}
