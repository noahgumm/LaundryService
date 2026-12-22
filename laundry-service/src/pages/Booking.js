import { useState } from "react";
import DatePicker from "react-datepicker";
import "react-datepicker/dist/react-datepicker.css"

export default function Booking({pageIDHook}) {
    const [dateRange, setDateRange] = useState([null, null]);
    const [pickupDate, dropoffDate] = dateRange;

    const handleDateChange = (update) => {
        setDateRange(update);}

    return (<div>
        <div>
        <label>Pickup & Drop-off Dates:</label>
        <DatePicker
            selectsRange={true}
            startDate={pickupDate}
            endDate={dropoffDate}
            onChange={handleDateChange}
            minDate={new Date()} // Blocks past dates from being booked
            shouldCloseOnSelect={false} // Keeps popup open until drop-off is picked
            isClearable={true}
            placeholderText="Select pickup and drop-off"
            dateFormat="MMM d, yyyy"
        />

        {pickupDate && (
            <p>Pickup: {pickupDate.toLocaleDateString()}</p>
        )}
        {dropoffDate && (
            <p>Drop-off: {dropoffDate.toLocaleDateString()}</p>
        )}
        </div>
        <button onClick={() => pageIDHook(0)}>Back</button>
        <button onClick={() => pageIDHook(2)}>Next</button>
    </div>);
}