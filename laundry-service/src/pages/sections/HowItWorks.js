import "../../styles/howitworksstyles.css"

// Just the quick version. The detailed rules are in Terms.js.
export default function HowItWorks() {
        return <div className="section" id="how-it-works">
            <div className="section-inner">
                <h2>How it works</h2>
                <ol className="clothesline">
                    <li><strong>Schedule</strong> Pick your days here on the website.</li>
                    <li><strong>Set it out</strong> Tie your bags closed and leave them on your front porch before 8AM.</li>
                    <li><strong>Get it back clean</strong> Your clothes are washed, dried, folded, and back on your porch on the day you picked.</li>
                </ol>
                <div className="why-us">
                    <h2>Why choose Springfield Mobile Laundry Services?</h2>
                    <ul>
                        <li>Our services are speedy!</li>
                        <li>Small owner-operated business run by Noah, a Springfield local!</li>
                        <li>Services are secure. You aren't charged until your drop off is confirmed!</li>
                    </ul>
                </div>
            </div>
        </div>;
}
