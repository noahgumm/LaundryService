import "../styles/navbarstyles.css"

export default function NavBar() {
        return <nav className="navbar">
            <a className="brand" href="#intro">
                <img src="/logo.svg" alt="" width="44" height="44" />
                <span>Springfield MObile Laundry</span>
            </a>
            <div className="nav-links">
                <a href="#intro">Home</a>
                <a href="#how-it-works">How It Works</a>
                <a href="#pricing">Pricing</a>
                <a href="#terms">Terms</a>
            </div>
        </nav>;
}
