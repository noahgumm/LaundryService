import "../../styles/termsstyles.css"

// Shown on the main page and again at checkout. Keep it in step with the booking
// rules in supabase/functions/bookings/rules.ts and the prices in Pricing.js.
export function TermsText() {
    return (<>
        <h3>Booking</h3>
        <ul>
            <li>We serve Springfield, MO, and the surrounding area, up to about 15 miles from downtown. Pickups outside the Springfield city limits add $10 to the order.</li>
            <li>Your address is checked when you book. We can't take orders outside our service area.</li>
            <li>Pickups can be booked up to 60 days ahead. Book by 10PM for pickup the next day.</li>
            <li>Pickups are limited each day. A booking is confirmed once you get an order number.</li>
        </ul>
        <h3>Pickup and drop off</h3>
        <ul>
            <li>Leave your bags on your front porch before 8AM on your pickup day. If they aren't out when we arrive, your order is canceled.</li>
            <li>You choose the drop off day, up to 5 days after pickup.</li>
            <li>Same day drop off orders are left on your front porch by 10PM.</li>
        </ul>
        <h3>Your bags</h3>
        <ul>
            <li>Use 13 gallon bags with no rips or tears.</li>
            <li>Don't overstuff them. Every bag must be tied closed.</li>
            <li>Keep items that need stain treatment separate from the rest of your laundry.</li>
        </ul>
        <h3>How we wash</h3>
        <ul>
            <li>We use cold water and a normal wash cycle unless you ask for something else in your order notes.</li>
            <li>You can supply your own detergent, stain remover, scent beads, or fabric softener. Leave them next to your bags. There's no charge for an extra when you supply the product.</li>
        </ul>
        <h3>What we can't wash</h3>
        <ul>
            <li>Dry clean only items.</li>
            <li>Anything hazardous, or soiled with something hazardous.</li>
            <li>Anything with bugs or parasites, such as bed bugs, fleas, lice, or roaches.</li>
        </ul>
        <h3>Prices and payment</h3>
        <ul>
            <li>Prices are listed on our main page. You see your total before you place your order.</li>
            <li>Payments are processed by Square. Your card is saved with Square for this order only.</li>
            <li>We place a hold for your total the day before pickup. If you book for the next day, the hold is placed right away.</li>
            <li>Your card is charged after your laundry is dropped off. If the hold has run out by then, we charge the saved card for the same total.</li>
            <li>If your card is declined, we'll email you. We may not be able to pick up until it's sorted out.</li>
            <li>Your saved card is removed once your order is charged or canceled.</li>
        </ul>
        <h3>Changes and cancellations</h3>
        <ul>
            <li>You can cancel for free any time before your pickup. There are no cancellation fees.</li>
            <li>To cancel or change an order, reply to your confirmation email or write to springfieldmobilelaundry@gmail.com.</li>
            <li>When we cancel an order, you aren't charged and we release any hold. Your bank decides how soon it disappears from your account.</li>
        </ul>
        <h3>Lost or damaged items</h3>
        <ul>
            <li>If we lose or damage your clothes, we'll refund the full price of your order.</li>
            <li>Report any problem within 2 days of your drop off by replying to your confirmation email.</li>
        </ul>
        <h3>Your information</h3>
        <ul>
            <li>We use your name, address, email and phone number to handle your order. We contact you by email.</li>
            <li>Your card number goes straight to Square. We never see or store the full number.</li>
        </ul>
    </>);
}

export default function Terms() {
        return <div className="section" id="terms">
            <div className="section-inner">
                <h2>Terms and Conditions</h2>
                <div className="terms-columns"><TermsText /></div>
            </div>
        </div>;
}
