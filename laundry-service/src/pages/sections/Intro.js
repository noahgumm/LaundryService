import MObile from "../../components/MObile";
import Washer from "../../components/Washer";
import "../../styles/introstyles.css"

export default function Intro({pageIDHook}) {
        return <div className="section" id="intro">
            <div className="section-inner intro-layout">
                <div className="intro-text">
                    <h1>Springfield <MObile /> Laundry</h1>
                    <p className="intro-lead">Laundry pickup and delivery in Springfield, MO. We pick up from your porch and bring it back clean, even the same day.</p>
                    <button className="scheduleButton" onClick={() => pageIDHook(1)}>Schedule Pickup</button>
                    <p><strong>Serving Springfield and the surrounding area.</strong><br />
                        Pickups start as early as tomorrow. Book by 10PM for next day pickup.</p>
                </div>
                <div className="intro-art"><Washer /></div>
            </div>
        </div>;
}
