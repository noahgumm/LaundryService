import "../../styles/pricingstyles.css"

export default function Pricing() {
        return <div className="section" id="pricing">
            <div className="price-sign">
                <h2>Pricing</h2>
                <table>
                    <thead>
                        <tr>
                            <th scope="col">Service</th>
                            <th scope="col">Price</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td><strong>13 gallon bag loads</strong> Standard wash and dry. One 13 gallon bag worth of fabrics.</td>
                            <td>$35</td>
                        </tr>
                        <tr>
                            <td><strong>Same day drop off</strong> Get your order back the day we pick it up.</td>
                            <td>+$5</td>
                        </tr>
                        <tr>
                            <td><strong>Wash extras</strong> Stain treatment, scent beads, or fabric softener. Each one is priced per bag.</td>
                            <td>+$2</td>
                        </tr>
                    </tbody>
                </table>
            </div>
        </div>;
}
