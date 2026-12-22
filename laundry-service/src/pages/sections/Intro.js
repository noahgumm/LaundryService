import "../../styles/introstyles.css"

export default function Intro({pageIDHook}) {
        return <div className="section" id="intro">
            <h1>Springfield MObile Laundry Services</h1>
            <p>Mobile Laundry Service Operating out of Springfield, MO</p>
            <p>Offers same day laundry pickup and dropoff on demand!*</p>

            <button className="scheduleButton" onClick={() => pageIDHook(1)}>Schedule Pickup</button>
        </div>;
}