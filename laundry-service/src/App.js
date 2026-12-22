import NavBar from './components/Navbar';
import Intro from './pages/sections/Intro';
import Pricing from './pages/sections/Pricing';
import BookSection from './pages/sections/BookSection';
import Booking from "./pages/Booking"
import CheckoutDetails from './pages/CheckoutDetails';
import CheckoutFinal from './pages/CheckoutFInal';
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
        <Pricing />
        <BookSection pageIDHook = {setPageIDHook}/>
      </div>
    );
  } else if(pageID === 1) {
    return (
      <div>
        <Booking pageIDHook = {setPageIDHook}/>
      </div>
    );
  } else if(pageID === 2) {
      return (
        <div>
          <CheckoutDetails />
        </div>
      );
  } else if(pageID === 3) {
      return (
        <div>
          <CheckoutFinal />
        </div>
      );
  }

}

export default App;
