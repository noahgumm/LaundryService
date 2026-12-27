import { useEffect, useState } from "react";
import DatePicker from "react-datepicker";
import "react-datepicker/dist/react-datepicker.css"
import "../styles/bookingstyles.css"
import CheckoutDetails from "./CheckoutDetails";
import CheckoutFinal from "./CheckoutFInal";
import { getAvailability, placeOrder, getCosts, newRequestId, toDateString, fromDateString, addDays } from "../api/bookings";
import { loadDraft, saveDraft, clearDraft } from "../api/draft";

const steps = ["Days", "Details", "Payment"];

const emptyDetails = {name: "", email: "", phone: "",
    address: {street: "", unit: "", city: "", zip: ""},
    bags: 1, detergent: "", extras: {}, notes: ""};

// pageID is the booking step: 1, 2, or 3. pageIDHook(0) goes to the front page.
export default function Booking({pageID, pageIDHook}) {
    const [draft] = useState(loadDraft);
    const [dateRange, setDateRange] = useState(() =>
        (draft?.dates || [null, null]).map((date) => date && fromDateString(date)));
    const [pickupDate, dropoffDate] = dateRange;

    const handleDateChange = (update) => {
        setDateRange(update);}

    const [availability, setAvailability] = useState(null);
    const [details, setDetails] = useState(draft?.details || emptyDetails);
    const [area, setArea] = useState(draft?.area || null); // "city" or "surrounding", once the details are checked
    const [requestId] = useState(() => draft?.requestId || newRequestId()); // Same ID on a retry, so it can't book twice
    const [submitting, setSubmitting] = useState(false);
    const [confirmation, setConfirmation] = useState(null);
    const [error, setError] = useState("");

    // The browser's Forward button can ask for a step that isn't ready yet, so stop at the unfinished one.
    const lastReadyStep = !(pickupDate && dropoffDate) ? 0 : !area ? 1 : 2;
    const checkoutStep = Math.min(pageID - 1, lastReadyStep);
    const goToStep = (step) => pageIDHook(step + 1);

    const changeDetails = (changed) => {
        setDetails(changed);
        setArea(null); // Checked again when they press Next
    }

    useEffect(() => {
        if (confirmation) clearDraft();
        else saveDraft({dates: dateRange.map((date) => date && toDateString(date)), details, area, requestId});
    }, [dateRange, details, area, requestId, confirmation]);

    // After booking, Back goes to the front page instead of the finished order's steps.
    useEffect(() => {
        if (confirmation && pageID < 3) pageIDHook(0);
    }, [confirmation, pageID, pageIDHook]);

    const loadAvailability = () => getAvailability()
        .then((latest) => {
            setAvailability(latest);
            // Start on the default detergent, but keep a choice they already made.
            setDetails((current) => ({...current, detergent: current.detergent || latest.detergents[0]}));
            // A saved pickup day may have filled up or passed since.
            setDateRange((current) => {
                const day = current[0] && toDateString(current[0]);
                return day && (day < latest.earliestPickup || latest.fullDays.includes(day)) ? [null, null] : current;
            });
        })
        .catch((problem) => setError(problem.message));

    useEffect(() => { loadAvailability(); }, []);

    const sameDay = pickupDate && dropoffDate && toDateString(pickupDate) === toDateString(dropoffDate);
    const costs = availability && getCosts({details, area, sameDay, prices: availability.prices, own: availability.own});

    const handleSubmit = async (cardToken, captchaToken) => {
        setError("");
        setSubmitting(true);
        try {
            setConfirmation(await placeOrder({
                ...details,
                bags: Number(details.bags),
                total: costs.total,
                requestId,
                cardToken,
                captchaToken,
                cardConsent: true, // Checkout can't be submitted without ticking the box
                pickupDate: toDateString(pickupDate),
                dropoffDate: toDateString(dropoffDate),
            }));
        } catch (problem) {
            setError(problem.message);
            if (problem.pickNewDay) {
                setDateRange([null, null]);
                goToStep(0);
                loadAvailability();
            }
        } finally {
            setSubmitting(false);
        }
    }

    if (confirmation) {
        return (<div className="checkout checkout-confirmed">
            <h1>You're booked!</h1>
            <p>Order #{confirmation.orderNumber}</p>
            <p>Pickup: {fromDateString(confirmation.pickupDate).toLocaleDateString()}. Leave your bags out before 8AM.</p>
            <p>Tie every bag closed. Bags can't be ripped, torn, or overstuffed.</p>
            <p>Drop-off: {fromDateString(confirmation.dropoffDate).toLocaleDateString()}</p>
            <p>Total: ${confirmation.total}</p>
            <p>We're sending a confirmation to {confirmation.email}.</p>
            <p>Need to cancel or change your order? Reply to your confirmation email.</p>
            <button onClick={() => pageIDHook(0)}>Home</button>
        </div>);
    }

    if (!availability?.square) {
        const message = error || (availability ? "Online booking isn't set up yet." : "Loading available days...");
        return (<div className="checkout">
            <p role={error ? "alert" : "status"}>{message}</p>
            <div className="checkout-buttons">
                <button onClick={() => pageIDHook(0)}>Back</button>
            </div>
        </div>);
    }

    // Full days only block pickups, so they open back up while choosing the drop-off.
    const choosingDropoff = pickupDate && !dropoffDate;

    return (<div className="checkout">
        <h1>Schedule your pickup</h1>
        <ol className="checkout-steps">
            {steps.map((step, index) => (
                <li key={step} aria-current={index === checkoutStep ? "step" : undefined}>{step}</li>
            ))}
        </ol>
        {error && <p role="alert">{error}</p>}

        {checkoutStep === 0 && (
        <div className="checkout-datepick">
            <h2 role="status">
                {!pickupDate ? "Choose your pickup day"
                    : !dropoffDate ? "Now choose your drop-off day"
                    : "Your days are set"}
            </h2>
            <DatePicker
                inline
                selectsRange={true}
                startDate={pickupDate}
                endDate={dropoffDate}
                onChange={handleDateChange}
                minDate={choosingDropoff ? pickupDate : fromDateString(availability.earliestPickup)}
                maxDate={choosingDropoff ? addDays(pickupDate, availability.maxDaysToDropoff) : fromDateString(availability.latestPickup)}
                excludeDates={choosingDropoff ? [] : availability.fullDays.map(fromDateString)}
            />
            <p>Tap the same day twice for same day drop off (+${availability.prices.sameDay}).</p>

            {pickupDate && (
                <p>Pickup: {pickupDate.toLocaleDateString()}</p>
            )}
            {dropoffDate && (
                <p>Drop-off: {dropoffDate.toLocaleDateString()}</p>
            )}
            {pickupDate && (
                <button className="link-button" onClick={() => setDateRange([null, null])}>Clear days</button>
            )}
            <div className="checkout-buttons">
                <button onClick={() => pageIDHook(0)}>Back</button>
                <button onClick={() => goToStep(1)} disabled={!pickupDate || !dropoffDate}>Next</button>
            </div>
        </div>
        )}
        {checkoutStep === 1 && (
        <CheckoutDetails
            details={details}
            setDetails={changeDetails}
            options={availability}
            onBack={() => goToStep(0)}
            onNext={(checkedArea) => { setArea(checkedArea); goToStep(2); }}
        />
        )}
        {checkoutStep === 2 && (
        <CheckoutFinal
            pickupDate={pickupDate}
            dropoffDate={dropoffDate}
            details={details}
            area={area}
            sameDay={sameDay}
            costs={costs}
            prices={availability.prices}
            own={availability.own}
            square={availability.square}
            captchaSiteKey={availability.captchaSiteKey}
            submitting={submitting}
            onBack={() => goToStep(1)}
            onSubmit={handleSubmit}
        />
        )}

    </div>);
}
