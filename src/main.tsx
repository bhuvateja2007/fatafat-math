import { createRoot } from 'react-dom/client';
import { registerSW } from 'virtual:pwa-register';
import App from './App.tsx';
import './index.css';

// Register service worker immediately on boot (does not block on external font stylesheets)
if (typeof window !== 'undefined' && 'serviceWorker' in navigator) {
  registerSW({
    immediate: true,
    onRegisterError() {
      // Non-fatal in environments that restrict service workers (e.g. sandboxed iframes)
    },
  });
}

createRoot(document.getElementById('root')!).render(<App />);
