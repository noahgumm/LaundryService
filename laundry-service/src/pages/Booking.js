import { useEffect, useState } from "react";
import DatePicker from "react-datepicker";
import "react-datepicker/dist/react-datepicker.css"
import CheckoutDetails from "./CheckoutDetails";
import CheckoutFinal from "./CheckoutFInal";
import { getAvailability, placeOrder, toDateString, fromDateString, addDays } from "../api/bookings";

const emptyDetails = {name: "", email: "", phone: "", address: "", bags: 1, extras: [], notes: ""};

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
    const [requestId] = useState(() => crypto.randomUUID()); // Same ID on a retry, so it can't book twice
    const [submitting, setSubmitting] = useState(false);
    const [confirmation, setConfirmation] = useState(null);
    const [error, setError] = useState("");

    const loadAvailability = () => getAvailability()
        .then(setAvailability)
        .catch((problem) => setError(problem.message));

    useEffect(() => { loadAvailability(); }, []);

    const handleSubmit = async (cardToken) => {
        setError("");
        setSubmitting(true);
        try {
            setConfirmation(await placeOrder({
                ...details,
                bags: Number(details.bags),
                requestId,
                cardToken,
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
        return (<div className="checkout-confirmed">
            <h1>You're booked!</h1>
            <p>Order #{confirmation.orderNumber}</p>
            <p>Pickup: {fromDateString(confirmation.pickupDate).toLocaleDateString()}. Leave your bags out before 8AM.</p>
            <p>Drop-off: {fromDateString(confirmation.dropoffDate).toLocaleDateString()}</p>
            <p>Total: ${confirmation.total}</p>
            <p>We're sending a confirmation to {confirmation.email}.</p>
            <p>Need to cancel or change your order? Reply to your confirmation email.</p>
            <button onClick={() => pageIDHook(0)}>Home</button>
        </div>);
    }

    if (!availability?.square) {
        const message = error || (availability ? "Online booking isn't set up yet." : "Loading available days...");
        return (<div>
            <p role={error ? "alert" : "status"}>{message}</p>
            <button onClick={() => pageIDHook(0)}>Back</button>
        </div>);
    }

    // Full days only block pickups, so they open back up while choosing the drop-off.
    const choosingDropoff = pickupDate && !dropoffDate;

    return (<div>
        {error && <p role="alert">{error}</p>}

        {checkoutStep === 0 && (
        <div className="checkout-datepick">
            <label htmlFor="dates">Pickup & Drop-off Dates:</label>
            <DatePicker
                id="dates"
                selectsRange={true}
                startDate={pickupDate}
                endDate={dropoffDate}
                onChange={handleDateChange}
                minDate={choosingDropoff ? pickupDate : fromDateString(availability.earliestPickup)}
                maxDate={choosingDropoff ? addDays(pickupDate, availability.maxDaysToDropoff) : fromDateString(availability.latestPickup)}
                excludeDates={choosingDropoff ? [] : availability.fullDays.map(fromDateString)}
                shouldCloseOnSelect={false} // Keeps popup open until drop-off is picked
                isClearable={true}
                placeholderText="Select pickup and drop-off"
                dateFormat="MMM d, yyyy"
            />
            <p>Click the same day twice for same day drop off (+${availability.prices.sameDay}).</p>

            {pickupDate && (
                <p>Pickup: {pickupDate.toLocaleDateString()}</p>
            )}
            {dropoffDate && (
                <p>Drop-off: {dropoffDate.toLocaleDateString()}</p>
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
            extras={availability.extras}
            maxBags={availability.maxBags}
            onBack={decrementCheckoutStep}
            onNext={incrementCheckoutStep}
        />
        )}
        {checkoutStep === 2 && (
        <CheckoutFinal
            pickupDate={pickupDate}
            dropoffDate={dropoffDate}
            details={details}
            prices={availability.prices}
            square={availability.square}
            submitting={submitting}
            onBack={decrementCheckoutStep}
            onSubmit={handleSubmit}
        />
        )}

    </div>);
}
