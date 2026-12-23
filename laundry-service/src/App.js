import NavBar from './components/Navbar';
import Intro from './pages/sections/Intro';
import HowItWorks from './pages/sections/HowItWorks';
import Pricing from './pages/sections/Pricing';
import Terms from './pages/sections/Terms';
import Booking from "./pages/Booking"
import Admin from "./pages/Admin"
import './styles/App.css';

import { useState } from 'react';

function App() {
  const [pageID, setPageID] = useState(0);

  const setPageIDHook = (ID) => setPageID(ID);

  // Your orders page: the site address followed by /#admin
  if(window.location.hash === '#admin') {
    return <Admin />;
  }

  if(pageID === 0){
      return (
      <div className="App">
        <NavBar />
        <Intro pageIDHook = {setPageIDHook}/>
        <HowItWorks />
        <Pricing />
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
