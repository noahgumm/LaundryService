import "../../styles/booksectionstyles.css"

export default function BookSection({pageIDHook}) {
        return <div className="section" id="booking-section">
            <p>Schedule a pickup for as early as tomorrow! Book by 10PM for next day pickup.</p>
            <button className="scheduleButton" onClick={() => pageIDHook(1)}>Book Now!</button>
        </div>;
}