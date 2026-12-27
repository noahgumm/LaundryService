import NavBar from './components/Navbar';
import Intro from './pages/sections/Intro';
import HowItWorks from './pages/sections/HowItWorks';
import Pricing from './pages/sections/Pricing';
import Faq from './pages/sections/Faq';
import Terms from './pages/sections/Terms';
import Booking from "./pages/Booking"
import './styles/App.css';

import { useEffect, useState } from 'react';

// 0 is the front page. 1, 2, and 3 are the booking steps. Each one gets its own place in the
// browser's history, so the phone's Back button goes back one step instead of leaving the site.
const pageFromHistory = () => (typeof window === "undefined" ? 0 : window.history.state?.pageID || 0);

function App() {
  const [pageID, setPageID] = useState(pageFromHistory);

  useEffect(() => {
    const handleHistory = () => setPageID(pageFromHistory());
    window.addEventListener("popstate", handleHistory);
    return () => window.removeEventListener("popstate", handleHistory);
  }, []);

  useEffect(() => {
    if (pageID > 0) window.scrollTo(0, 0);
  }, [pageID]);

  const setPageIDHook = (ID) => {
    if (ID > pageID) {
      window.history.pushState({pageID: ID}, "");
      setPageID(ID);
    } else if (ID < pageID) {
      window.history.go(ID - pageID); // handleHistory takes it from there
    }
  };

  if(pageID === 0){
      return (
      <div className="App">
        <NavBar />
        <Intro pageIDHook = {setPageIDHook}/>
        <HowItWorks />
        <Pricing pageIDHook = {setPageIDHook}/>
        <Faq />
        <Terms />
      </div>
    );
  }
  return (
    <div className="App">
      <Booking pageID = {pageID} pageIDHook = {setPageIDHook}/>
    </div>
  );
}

export default App;
