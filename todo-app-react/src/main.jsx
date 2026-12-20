import './layers.css';
import './index.css';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.jsx';

if (typeof window !== 'undefined' && 'serviceWorker' in navigator) {
  const hadController = Boolean(navigator.serviceWorker.controller);
  let isReloading = false;

  // When a newly deployed service worker takes over an existing installed PWA,
  // reload once so Android/desktop users stop running stale cached JS/CSS.
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (!hadController || isReloading) return;
    isReloading = true;
    window.location.reload();
  });

  const checkForAppUpdate = () => {
    navigator.serviceWorker
      .getRegistration('/')
      .then((reg) => reg?.update())
      .catch(() => {});
  };

  window.addEventListener('load', () => {
    checkForAppUpdate();
    window.setInterval(checkForAppUpdate, 15 * 60 * 1000);
  });

  // Check for updates whenever the user returns to the installed Android PWA from Recents.
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') {
      checkForAppUpdate();
    }
  });
}

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
