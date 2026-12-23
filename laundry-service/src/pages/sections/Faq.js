import "../../styles/faqstyles.css"

// Written the way people search. Keep the answers in step with Pricing.js and Terms.js.
const questions = [
    ["How much does laundry pickup and delivery cost in Springfield, MO?",
        "$35 for each 13 gallon bag, with pickup and delivery included. Same day delivery adds $5 to the order. Stain treatment, scent beads, and fabric softener are $2 each, per bag."],
    ["Do you offer same day laundry service?",
        "Yes. Book by 10PM the night before and leave your bags out before 8AM. We'll have your clean laundry back on your porch by 10PM that day."],
    ["What areas do you serve?",
        "We pick up and deliver within the city of Springfield, Missouri."],
    ["How much laundry fits in a 13 gallon bag?",
        "It's the size of a standard tall kitchen trash bag. If your laundry doesn't fit in one, just add another bag when you book."],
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
