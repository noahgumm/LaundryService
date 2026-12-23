import NavBar from './components/Navbar';
import Intro from './pages/sections/Intro';
import HowItWorks from './pages/sections/HowItWorks';
import Pricing from './pages/sections/Pricing';
import Faq from './pages/sections/Faq';
import Terms from './pages/sections/Terms';
import Booking from "./pages/Booking"
import './styles/App.css';

import { useState } from 'react';

function App() {
  const [pageID, setPageID] = useState(0);

  const setPageIDHook = (ID) => setPageID(ID);

  if(pageID === 0){
      return (
      <div className="App">
        <NavBar />
        <Intro pageIDHook = {setPageIDHook}/>
        <HowItWorks />
        <Pricing />
        <Faq />
        <Terms />
      </div>
    );
  } else if(pageID === 1) {
    return (
      <div className="App">
        <Booking pageIDHook = {setPageIDHook}/>
      </div>
    );
  }
}

export default App;
