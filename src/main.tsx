import { createRoot } from 'react-dom/client';
import { registerSW } from 'virtual:pwa-register';
import App from './App.tsx';
import './index.css';

// Register service worker immediately on boot in production builds,
// and clean up any stale dev service workers during local/preview development.
if (typeof window !== 'undefined' && 'serviceWorker' in navigator) {
  if (import.meta.env.PROD) {
    registerSW({
      immediate: true,
      onRegisterError() {
        // Non-fatal in environments that restrict service workers (e.g. sandboxed iframes)
      },
    });
  } else {
    navigator.serviceWorker
      .getRegistrations()
      .then((registrations) => {
        registrations.forEach((registration) => {
          void registration.unregister();
        });
      })
      .catch(() => {
        // Ignore in restricted environments
      });
    if ('caches' in window) {
      caches
        .keys()
        .then((keys) => {
          keys.forEach((key) => {
            void caches.delete(key);
          });
        })
        .catch(() => {
          // Ignore in restricted environments
        });
    }
  }
}

createRoot(document.getElementById('root')!).render(<App />);
