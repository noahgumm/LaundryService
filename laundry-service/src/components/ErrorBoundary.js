import { Component } from "react";

// If something breaks, React removes the whole page. This shows a way forward instead of a blank screen.
export default class ErrorBoundary extends Component {
    state = {broken: false};

    static getDerivedStateFromError() {
        return {broken: true};
    }

    render() {
        if (!this.state.broken) return this.props.children;
        return (<div className="checkout">
            <h1>Something went wrong</h1>
            <p role="alert">Please refresh the page. If that doesn't help, open springfieldmobilelaundry.com in
                your phone's browser, or email us
                at <a href="mailto:springfieldmobilelaundry@gmail.com">springfieldmobilelaundry@gmail.com</a>.</p>
        </div>);
    }
}
