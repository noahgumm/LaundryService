import { useEffect, useRef, useState } from "react";
import { TermsText } from "./sections/Terms";
import { createCaptcha } from "../api/turnstile";
import { createCardForm, getCardToken } from "../api/square";
import { formatAddress } from "../api/bookings";

export default function CheckoutFinal({pickupDate, dropoffDate, details, area, sameDay, costs, prices, own, square, captchaSiteKey, submitting, onBack, onSubmit}) {
    const cardElement = useRef(null);
    const [card, setCard] = useState(null);
    const [cardError, setCardError] = useState("");
    const [checkingCard, setCheckingCard] = useState(false);

    useEffect(() => {
        let closed = false;
        let form;
        // Its own element each time, so a leftover form can't show up twice.
        const holder = document.createElement("div");
        cardElement.current.appendChild(holder);

        createCardForm(square, holder)
            .then((created) => {
                form = created;
                if (closed) form.destroy();
                else setCard(form);
            })
            .catch((problem) => {
                console.error(problem);
                if (!closed) setCardError("The card form didn't load. Please refresh the page and try again.");
            });

        return () => {
            closed = true;
            if (form) form.destroy();
            holder.remove();
        };
    }, [square]);

    const captchaElement = useRef(null);
    const captcha = useRef(null);
    const [captchaToken, setCaptchaToken] = useState("");

    useEffect(() => {
        if (!captchaSiteKey) return;
        let closed = false;
        const holder = document.createElement("div");
        captchaElement.current.appendChild(holder);

        createCaptcha(captchaSiteKey, holder, (token) => { if (!closed) setCaptchaToken(token); })
            .then((created) => {
                if (closed) created.remove();
                else captcha.current = created;
            })
            .catch((problem) => {
                console.error(problem);
                if (!closed) setCardError("The security check didn't load. Please refresh the page and try again.");
            });

        return () => {
            closed = true;
            captcha.current?.remove();
            captcha.current = null;
            holder.remove();
        };
    }, [captchaSiteKey]);

    const {bags, detergentCost, extras, total} = costs;
    const inWords = (choice) => (choice === own ? "Your own" : choice);

    const extraPrice = (cost) => (cost ? `${bags} x $${prices.extra}` : "no charge");

    const busy = submitting || checkingCard;

    const handleSubmit = async (event) => {
        event.preventDefault();
        setCardError("");
        setCheckingCard(true);
        try {
            const token = await getCardToken(card, details);
            await onSubmit(token, captchaToken);
            captcha.current?.reset(); // Each check only works once, so a retry needs a new one
        } catch (problem) {
            setCardError(problem.message);
        } finally {
            setCheckingCard(false);
        }
    }

    return (<form className="checkout-confirmpay" onSubmit={handleSubmit}>
        <h2>Review your order</h2>
        <div className="receipt">
            <p>Pickup: {pickupDate.toLocaleDateString()}</p>
            <p>Drop-off: {dropoffDate.toLocaleDateString()}</p>
            <p>{details.name}, {details.email}, {details.phone}</p>
            <p>{formatAddress(details.address)}</p>
            {details.notes && <p>Notes: {details.notes}</p>}

            <p>Bags: {bags} x ${prices.bag}</p>
            <p>Detergent: {inWords(details.detergent)}, {detergentCost || details.detergent === own ? extraPrice(detergentCost) : "included"}</p>
            {extras.map(({name, choice, cost}) => (
                <p key={name}>{name}: {inWords(choice)}, {extraPrice(cost)}</p>
            ))}
            {sameDay && <p>Same day drop off: ${prices.sameDay}</p>}
            {area === "surrounding" && <p>Pickup outside Springfield city limits: ${prices.surrounding}</p>}
            <p className="receipt-total"><strong>Total: ${total}</strong></p>
        </div>

        <h2>Payment</h2>
        <p>Secure payment powered by Square. We never see or store your full card number.</p>
        <div ref={cardElement} />
        {cardError && <p role="alert">{cardError}</p>}
        <details>
            <summary>Read the Terms and Conditions</summary>
            <TermsText />
        </details>
        <label className="consent">
            <input type="checkbox" required />
            <span>I agree to the Terms and Conditions. Save my card for this order. I agree to a ${total} hold the day
            before pickup and a ${total} charge after my laundry is dropped off.</span>
        </label>

        <div className="captcha" ref={captchaElement} />

        <div className="checkout-buttons">
            <button type="button" onClick={onBack} disabled={busy}>Back</button>
            <button type="submit" disabled={busy || !card || (captchaSiteKey && !captchaToken)}>
                {busy ? "Placing order..." : "Place Order"}
            </button>
        </div>
    </form>);
}
