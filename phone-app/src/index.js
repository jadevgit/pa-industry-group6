import React from 'react';
import ReactDOM from 'react-dom/client';
import './index.css';
import App from './App';
import reportWebVitals from './reportWebVitals';
import { applyTextSize, getTextSize } from './services/textSize';
import { initAccessibility } from './services/accessibility';
import { applyTheme, getTheme } from './services/theme';
import { shouldUseDesktopSite, DESKTOP_SITE_URL } from './services/device';

// Use the text size chosen in Settings
applyTextSize(getTextSize());
initAccessibility();
applyTheme(getTheme());

// Computers go to the desktop version (your friend's site); phones get this app
if (shouldUseDesktopSite()) {
  window.location.replace(DESKTOP_SITE_URL);
} else {
  const root = ReactDOM.createRoot(document.getElementById('root'));
  root.render(
    <React.StrictMode>
      <App />
    </React.StrictMode>
  );
}

// If you want to start measuring performance in your app, pass a function
// to log results (for example: reportWebVitals(console.log))
// or send to an analytics endpoint. Learn more: https://bit.ly/CRA-vitals
reportWebVitals();
