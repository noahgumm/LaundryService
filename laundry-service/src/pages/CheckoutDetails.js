import { useState } from "react";

// The server checks these too. Catching them here means nobody gets sent back from payment.
function findProblem({name, email, phone, address}) {
    if (!name.trim()) return "Please enter your name.";
    if (!/^[^\s@,;<>]+@[^\s@,;<>]+\.[^\s@,;<>]+$/.test(email.trim())) {
        return "Please enter a valid email address, such as name@example.com.";
    }
    if (phone.replace(/\D/g, "").length < 10) {
        return "Please enter your phone number with area code, such as 417-555-0100.";
    }
    if (!address.trim()) return "Please enter your pickup address.";
    return "";
}

export default function CheckoutDetails({details, setDetails, extras, extraPrice, maxBags, onBack, onNext}) {
    const [error, setError] = useState("");

    const handleChange = (event) => {
        const {name, value} = event.target;
        setDetails({...details, [name]: value});
    }

    const toggleExtra = (extra) => {
        const chosen = details.extras.includes(extra)
            ? details.extras.filter((item) => item !== extra)
            : [...details.extras, extra];
        setDetails({...details, extras: chosen});
    }

    const handleSubmit = (event) => {
        event.preventDefault();
        const problem = findProblem(details);
        setError(problem);
        if (!problem) onNext();
    }

    return (<form className="checkout-userinfo" onSubmit={handleSubmit}>
        <div>
            <label htmlFor="name">Name</label>
            <input id="name" name="name" autoComplete="name" maxLength={100} required
                value={details.name} onChange={handleChange} />
        </div>
        <div>
            <label htmlFor="email">Email</label>
            <input id="email" name="email" type="email" autoComplete="email" maxLength={254} required
                value={details.email} onChange={handleChange} />
        </div>
        <div>
            <label htmlFor="phone">Phone</label>
            <input id="phone" name="phone" type="tel" autoComplete="tel" maxLength={30} required
                placeholder="417-555-0100"
                value={details.phone} onChange={handleChange} />
        </div>
        <div>
            <label htmlFor="address">Pickup address (Springfield city only)</label>
            <input id="address" name="address" autoComplete="street-address" maxLength={200} required
                value={details.address} onChange={handleChange} />
        </div>
        <div>
            <label htmlFor="bags">13 gallon bags</label>
            <input id="bags" name="bags" type="number" min={1} max={maxBags} required
                value={details.bags} onChange={handleChange} />
        </div>
        <fieldset>
            <legend>Extras (+${extraPrice} each, per bag)</legend>
            {extras.map((extra) => (
                <label key={extra}>
                    <input type="checkbox" checked={details.extras.includes(extra)}
                        onChange={() => toggleExtra(extra)} />
                    {extra}
                </label>
            ))}
        </fieldset>
        <div>
            <label htmlFor="notes">Notes</label>
            <textarea id="notes" name="notes" maxLength={500}
                value={details.notes} onChange={handleChange} />
        </div>

        {error && <p role="alert">{error}</p>}
        <div className="checkout-buttons">
            <button type="button" onClick={onBack}>Back</button>
            <button type="submit">Next</button>
        </div>
    </form>);
}
