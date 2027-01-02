import "../../styles/pricingstyles.css"

export default function Pricing({pageIDHook}) {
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
                            <td><strong>13 gallon bag loads</strong> Wash, dry, and fold, with our standard detergent included. Bags must be tied closed, with no rips or tears.</td>
                            <td>$35</td>
                        </tr>
                        <tr>
                            <td><strong>Same day drop off</strong> Get your order back the day we pick it up.</td>
                            <td>+$5</td>
                        </tr>
                        <tr>
                            <td><strong>Wash extras</strong> Stain treatment, scent beads, fabric softener, or Diva Glamorous Wash detergent. Each one is priced per bag, or free if you supply your own.</td>
                            <td>+$2</td>
                        </tr>
                        <tr>
                            <td><strong>Surrounding area pickup</strong> For addresses outside the Springfield city limits. Added once per order.</td>
                            <td>+$10</td>
                        </tr>
                    </tbody>
                </table>
                <button className="scheduleButton" onClick={() => pageIDHook(1)}>Schedule Pickup</button>
            </div>
        </div>;
}
