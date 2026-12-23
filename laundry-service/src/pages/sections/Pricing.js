import "../../styles/pricingstyles.css"

export default function Pricing() {
        return <div className="section" id="pricing">
            <h2>Pricing</h2>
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
        </div>;
}
