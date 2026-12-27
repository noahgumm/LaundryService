import React from 'react';
import ReactDOM from 'react-dom/client';
import './styles/index.css';
import App from './App';
import Admin from './pages/Admin';
import ErrorBoundary from './components/ErrorBoundary';
import reportWebVitals from './reportWebVitals';

// Some links, like ones in Facebook posts, open the site without https. Browsers turn off features
// that booking and Square need there, so switch to the secure address.
if (process.env.NODE_ENV === 'production' && window.location.protocol === 'http:' && !window.isSecureContext) {
  window.location.replace(window.location.href.replace('http:', 'https:'));
}

// Your orders page: the site address followed by /#admin
const Page = window.location.hash === '#admin' ? Admin : App;

const root = ReactDOM.createRoot(document.getElementById('root'));
root.render(
  <React.StrictMode>
    <ErrorBoundary>
      <Page />
    </ErrorBoundary>
  </React.StrictMode>
);

// If you want to start measuring performance in your app, pass a function
// to log results (for example: reportWebVitals(console.log))
// or send to an analytics endpoint. Learn more: https://bit.ly/CRA-vitals
reportWebVitals();
