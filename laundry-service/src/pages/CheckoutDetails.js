import { useState } from "react";
import { checkArea } from "../api/bookings";

// The server checks these too. Catching them here means nobody gets sent back from payment.
function findProblem({name, email, phone, address, extras}) {
    if (!name.trim()) return "Please enter your name.";
    if (!/^[^\s@,;<>]+@[^\s@,;<>]+\.[^\s@,;<>]+$/.test(email.trim())) {
        return "Please enter a valid email address, such as name@example.com.";
    }
    if (phone.replace(/\D/g, "").length < 10) {
        return "Please enter your phone number with area code, such as 417-555-0100.";
    }
    if (!address.street.trim() || !address.city.trim()) return "Please enter your pickup address.";
    if (!/^\d{5}$/.test(address.zip.trim())) return "Please enter your 5 digit ZIP code.";
    const unfinished = Object.keys(extras).find((extra) => !extras[extra]);
    if (unfinished) return `Please choose an option for ${unfinished.toLowerCase()}.`;
    return "";
}

// One product from a list, or their own. getPrice gives the price per bag, or 0 if it's included.
function ProductChoices({name, choices, own, getPrice, value, onChoose}) {
    const priceText = (choice) => {
        if (choice === own) return "no charge";
        return getPrice(choice) ? `+$${getPrice(choice)} per bag` : "included";
    };
    return [...choices, own].map((choice) => (
        <label key={choice}>
            <input type="radio" name={name} required checked={value === choice} onChange={() => onChoose(choice)} />
            <span>{choice} ({priceText(choice)})</span>
        </label>
    ));
}

export default function CheckoutDetails({details, setDetails, options, onBack, onNext}) {
    const {detergents, premiumDetergents = [], extras, own, prices, maxBags} = options;
    const [error, setError] = useState("");
    const [checking, setChecking] = useState(false);

    const handleChange = (event) => {
        const {name, value} = event.target;
        setDetails({...details, [name]: value});
    }

    const handleAddressChange = (event) => {
        const {name, value} = event.target;
        setDetails({...details, address: {...details.address, [name]: value}});
    }

    const setExtra = (extra, choice) => setDetails({...details, extras: {...details.extras, [extra]: choice}});

    const toggleExtra = (extra) => {
        if (!(extra in details.extras)) return setExtra(extra, ""); // Added, but nothing chosen yet
        const {[extra]: removed, ...others} = details.extras;
        setDetails({...details, extras: others});
    }

    const handleSubmit = async (event) => {
        event.preventDefault();
        const problem = findProblem(details);
        setError(problem);
        if (problem) return;

        setChecking(true);
        try {
            const {area} = await checkArea(details.address);
            onNext(area);
        } catch (problem) {
            setError(problem.message);
            setChecking(false);
        }
    }

    const usingOwn = [details.detergent, ...Object.values(details.extras)].includes(own);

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

        <h2>Pickup address</h2>
        <p>We serve Springfield and nearby towns in Missouri. Pickups outside the city limits
            add ${prices.surrounding} to the order. We'll check your address when you press Next.</p>
        <div>
            <label htmlFor="street">Street address</label>
            <input id="street" name="street" autoComplete="address-line1" maxLength={100} required
                placeholder="123 S Main Ave"
                value={details.address.street} onChange={handleAddressChange} />
        </div>
        <div>
            <label htmlFor="unit">Apartment or unit (optional)</label>
            <input id="unit" name="unit" autoComplete="address-line2" maxLength={30}
                value={details.address.unit} onChange={handleAddressChange} />
        </div>
        <div className="city-and-zip">
            <div>
                <label htmlFor="city">City</label>
                <input id="city" name="city" autoComplete="address-level2" maxLength={50} required
                    value={details.address.city} onChange={handleAddressChange} />
            </div>
            <div>
                <label htmlFor="zip">ZIP code</label>
                <input id="zip" name="zip" autoComplete="postal-code" inputMode="numeric" maxLength={5} required
                    value={details.address.zip} onChange={handleAddressChange} />
            </div>
        </div>

        <h2>Your laundry</h2>
        <div>
            <label htmlFor="bags">13 gallon bags</label>
            <input id="bags" name="bags" type="number" min={1} max={maxBags} required aria-describedby="bag-rules"
                value={details.bags} onChange={handleChange} />
            <p id="bag-rules" className="field-note">Bags can't have rips or tears, and can't be overstuffed.
                Every bag must be tied closed.</p>
        </div>
        <fieldset>
            <legend>Detergent</legend>
            <ProductChoices name="detergent" choices={[...detergents, ...premiumDetergents]} own={own}
                getPrice={(choice) => (premiumDetergents.includes(choice) ? prices.extra : 0)} value={details.detergent}
                onChoose={(choice) => setDetails({...details, detergent: choice})} />
        </fieldset>
        <fieldset>
            <legend>Extras (+${prices.extra} each, per bag)</legend>
            {extras.map((extra) => {
                const added = extra.name in details.extras;
                return (<div key={extra.name}>
                    <label>
                        <input type="checkbox" checked={added} onChange={() => toggleExtra(extra.name)} />
                        {extra.name}
                    </label>
                    {added && (
                        <div className="extra-choices" role="radiogroup" aria-label={`${extra.name} options`}>
                            {extra.note && <p className="field-note">{extra.note}</p>}
                            <ProductChoices name={extra.name} choices={extra.choices} own={own} getPrice={() => prices.extra}
                                value={details.extras[extra.name]} onChoose={(choice) => setExtra(extra.name, choice)} />
                        </div>
                    )}
                </div>);
            })}
        </fieldset>
        {usingOwn && <p className="field-note">Leave the products you're supplying next to your bags.</p>}
        <div>
            <label htmlFor="notes">Notes</label>
            <p id="wash-settings" className="field-note">We wash in cold water on a normal cycle unless you ask
                for something else here.</p>
            <textarea id="notes" name="notes" maxLength={500} rows={4} aria-describedby="wash-settings"
                placeholder="Any special wash settings you prefer? For example, warm water or a delicate cycle."
                value={details.notes} onChange={handleChange} />
        </div>

        {error && <p role="alert">{error}</p>}
        <div className="checkout-buttons">
            <button type="button" onClick={onBack}>Back</button>
            <button type="submit" disabled={checking}>{checking ? "Checking address..." : "Next"}</button>
        </div>
    </form>);
}
