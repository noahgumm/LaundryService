import "../../styles/faqstyles.css"

// Written the way people search. Keep the answers in step with Pricing.js and Terms.js.
const questions = [
    ["What is a mobile laundry service?",
        "We come to you, so you don't need a washer or a trip to the laundromat. We pick up your laundry from your porch in Springfield, wash, dry, and fold it, and deliver it back to your door."],
    ["Do you offer wash and fold in Springfield, MO?",
        "Yes. Every order is washed, dried, and folded, and it's all included in the $35 bag price."],
    ["How much does laundry pickup and delivery cost in Springfield, MO?",
        "$35 for each 13 gallon bag, with pickup and delivery included. Same day delivery adds $5 to the order. Stain treatment, scent beads, fabric softener, and Diva Glamorous Wash detergent are $2 each, per bag. Pickups outside the Springfield city limits add $10 to the order."],
    ["Do you offer same day laundry service?",
        "Yes. Book by 10PM the night before and leave your bags out before 8AM. We'll have your clean laundry back on your porch by 10PM that day."],
    ["What areas do you serve?",
        "We offer laundry pickup and delivery in Springfield, Missouri, and nearby towns up to about 15 miles from downtown, such as Battlefield, Nixa, Ozark, Republic, Rogersville, Strafford, and Willard. Pickups outside the city limits add $10 to the order. We check your address when you book, so you'll see the full price first."],
    ["How much laundry fits in a 13 gallon bag?",
        "It's the size of a standard tall kitchen trash bag. If your laundry doesn't fit in one, just add another bag when you book. Bags can't be ripped, torn, or overstuffed, and each one must be tied closed."],
    ["What detergent and wash settings do you use?",
        "We use All Free Clear Liquid Laundry Detergent, cold water, and a normal cycle unless you ask for something else. For $2 more per bag, you can switch to Tyler Candle Company Diva Glamorous Wash. You can also choose your scent beads and fabric softener when you book, or supply your own products at no extra charge."],
    ["Is there anything you can't wash?",
        "Yes. We can't take dry clean only items, anything hazardous, or anything with bugs or parasites, such as bed bugs, fleas, lice, or roaches."],
    ["Do I need to be home for pickup or delivery?",
        "No. Leave your bags on your front porch, and we'll leave your clean laundry in the same place."],
    ["When do I pay?",
        "After your laundry is delivered. You enter your card when you book, we place a hold the day before pickup, and Square processes the payment."],
];

export default function Faq() {
        return <div className="section" id="faq">
            <div className="section-inner faq-layout">
                <div>
                    <h2>Common questions</h2>
                    <p>Need something else? Email us at <a href="mailto:springfieldmobilelaundry@gmail.com">springfieldmobilelaundry@gmail.com</a>.</p>
                </div>
                <div>
                    {questions.map(([question, answer], index) => (
                        <details key={question} open={index === 0}>
                            <summary><h3>{question}</h3></summary>
                            <p>{answer}</p>
                        </details>
                    ))}
                </div>
            </div>
        </div>;
}
