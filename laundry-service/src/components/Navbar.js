import MObile from "./MObile";
import "../styles/navbarstyles.css"

export default function NavBar() {
        return <nav className="navbar">
            <a className="brand" href="#intro" aria-label="Springfield MObile Laundry, home">
                <img src="/logo.svg" alt="" width="44" height="44" />
                <span className="brand-name">Springfield <MObile /> Laundry</span>
            </a>
            <div className="nav-links">
                <a href="#intro">Home</a>
                <a href="#how-it-works">How It Works</a>
                <a href="#pricing">Pricing</a>
                <a href="#faq">FAQ</a>
                <a href="#terms">Terms</a>
            </div>
        </nav>;
}
