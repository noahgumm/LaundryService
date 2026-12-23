import "../../styles/introstyles.css"

export default function Intro({pageIDHook}) {
        return <div className="section" id="intro">
            <h1>Springfield MObile Laundry</h1>
            <p>Mobile Laundry Service Operating out of Springfield, MO</p>
            <p>Schedule your sameday pickup and dropoff today!</p>
            <p>Pickups start as early as tomorrow. Book by 10PM for next day pickup.</p>

            <button className="scheduleButton" onClick={() => pageIDHook(1)}>Schedule Pickup</button>
        </div>;
}