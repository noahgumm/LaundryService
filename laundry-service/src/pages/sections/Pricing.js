import "../../styles/pricingstyles.css"

export default function Pricing() {
        return <div className="section" id="pricing">
            <table>
                <thead>
                    <tr>
                        <th>Service</th>
                        <th>Pricing</th>
                        <th>Details</th>
                    </tr>
                </thead>
                <tbody>
                    <tr>
                        <td>13 gallon bag loads</td>
                        <td>$35</td>
                        <td>Standard wash and dry. One 13 gallon bag worth of fabrics</td>
                    </tr>
                    <tr>
                        <td>Same day drop off</td>
                        <td>+$5</td>
                        <td>Additional $5 charge for same day dropoff</td>
                    </tr>
                    <tr>
                        <td>Wash Extras</td>
                        <td>$2 per each</td>
                        <td>Stain treatment, scent beads, and fabric softener</td>
                    </tr>
                </tbody>
            </table>
            <h2>How it works</h2>
            <ul>
                <li>Schedule your pickup here on the website.</li>
                <li>Leave your clothes out on your porch before 8AM.</li>
                <li>Your clean clothes are left on your front porch the next day!</li>
                <li>Same day drop off orders will be left on the front porch by 10PM at the latest.</li>
                <li>Need to cancel or change your order? Reply to your confirmation email.</li>
            </ul>
            <h2>Why choose Springfield Mobile Laundry Services?</h2>
            <ul>
                <li>Our services are speedy!</li>
                <li>Small owner-operated business run by a Springfield local!</li>
                <li>Services are secure. You aren't charged until your drop off is confirmed!</li>
            </ul>
        </div>;
}