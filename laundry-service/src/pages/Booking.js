import { useEffect, useState } from "react";
import DatePicker from "react-datepicker";
import "react-datepicker/dist/react-datepicker.css"
import "../styles/bookingstyles.css"
import CheckoutDetails from "./CheckoutDetails";
import CheckoutFinal from "./CheckoutFInal";
import { getAvailability, placeOrder, getCosts, toDateString, fromDateString, addDays } from "../api/bookings";

const steps = ["Days", "Details", "Payment"];

const emptyDetails = {name: "", email: "", phone: "",
    address: {street: "", unit: "", city: "", zip: ""},
    bags: 1, detergent: "", extras: {}, notes: ""};

export default function Booking({pageIDHook}) {
    const [dateRange, setDateRange] = useState([null, null]);
    const [pickupDate, dropoffDate] = dateRange;

    const handleDateChange = (update) => {
        setDateRange(update);}

    const [checkoutStep, setCheckoutStep] = useState(0);

    const incrementCheckoutStep = () => setCheckoutStep(checkoutStep + 1)
    const decrementCheckoutStep = () => setCheckoutStep(checkoutStep - 1)

    const [availability, setAvailability] = useState(null);
    const [details, setDetails] = useState(emptyDetails);
    const [area, setArea] = useState(null); // "city" or "surrounding", once the address is checked
    const [requestId] = useState(() => crypto.randomUUID()); // Same ID on a retry, so it can't book twice
    const [submitting, setSubmitting] = useState(false);
    const [confirmation, setConfirmation] = useState(null);
    const [error, setError] = useState("");

    const loadAvailability = () => getAvailability()
        .then((latest) => {
            setAvailability(latest);
            // Start on the default detergent, but keep a choice they already made.
            setDetails((current) => ({...current, detergent: current.detergent || latest.detergents[0]}));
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
                setCheckoutStep(0);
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
                <button onClick={incrementCheckoutStep} disabled={!pickupDate || !dropoffDate}>Next</button>
            </div>
        </div>
        )}
        {checkoutStep === 1 && (
        <CheckoutDetails
            details={details}
            setDetails={setDetails}
            options={availability}
            onBack={decrementCheckoutStep}
            onNext={(checkedArea) => { setArea(checkedArea); incrementCheckoutStep(); }}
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
            onBack={decrementCheckoutStep}
            onSubmit={handleSubmit}
        />
        )}

    </div>);
}
