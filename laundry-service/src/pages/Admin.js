import { useState } from "react";
import "../styles/bookingstyles.css"
import { getOrders, changeOrder, fromDateString } from "../api/bookings";

const paymentText = {
    none: "No card on this order",
    card_saved: "Card saved, no hold yet",
    held: "Hold placed",
    declined: "CARD DECLINED",
};

export default function Admin() {
    const [password, setPassword] = useState("");
    const [orders, setOrders] = useState(null);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState("");

    const run = async (action) => {
        setBusy(true);
        setError("");
        try {
            setOrders((await action()).orders);
        } catch (problem) {
            setError(problem.message);
            // The order may have changed even if this step failed, so show the latest.
            if (orders) await getOrders(password).then((latest) => setOrders(latest.orders)).catch(() => {});
        } finally {
            setBusy(false);
        }
    }

    const change = (order, action, question) => {
        if (window.confirm(question)) run(() => changeOrder(password, order.id, action));
    }

    if (!orders) {
        return (<form className="checkout" onSubmit={(event) => { event.preventDefault(); run(() => getOrders(password)); }}>
            <h1>Orders</h1>
            {error && <p role="alert">{error}</p>}
            <label htmlFor="password">Password</label>
            <input id="password" type="password" autoComplete="current-password" required
                value={password} onChange={(event) => setPassword(event.target.value)} />
            <button disabled={busy}>Sign in</button>
        </form>);
    }

    return (<div className="checkout">
        <h1>Orders</h1>
        <button onClick={() => run(() => getOrders(password))} disabled={busy}>Refresh</button>
        {error && <p role="alert">{error}</p>}
        {orders.length === 0 && <p>No open orders.</p>}
        {orders.map((order) => (
            <div key={order.id} className="order">
                <h2>#{order.id}: {order.name}</h2>
                <p>Pickup {fromDateString(order.pickup_date).toLocaleDateString()},
                    drop-off {fromDateString(order.dropoff_date).toLocaleDateString()}</p>
                <p>{order.address}</p>
                <p>{order.phone}, {order.email}</p>
                <p>Bags: {order.bags}</p>
                {order.extras.map((option) => <p key={option}>{option}</p>)}
                {order.notes && <p>Notes: {order.notes}</p>}
                <p>${order.total_dollars}. {paymentText[order.payment_status]} {order.card_label} {order.payment_error}</p>
                <button disabled={busy} onClick={() => change(order, "deliver", order.payment_status === "none"
                    ? `Mark #${order.id} delivered? There's no card to charge.`
                    : `Mark #${order.id} delivered and charge $${order.total_dollars}?`)}>Delivered</button>
                {order.payment_status === "declined" && (
                    <button disabled={busy} onClick={() => change(order, "retry",
                        `Try the card for #${order.id} again?`)}>Try card again</button>
                )}
                <button disabled={busy} onClick={() => change(order, "cancel",
                    `Cancel #${order.id}? This can't be undone.`)}>Cancel order</button>
            </div>
        ))}
    </div>);
}
