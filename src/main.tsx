import { createRoot } from 'react-dom/client';
import { registerSW } from 'virtual:pwa-register';
import App from './App.tsx';
import './index.css';

// Immediately check for and activate the latest app shell on PC and mobile installs
registerSW({
  immediate: true,
  onRegisteredSW(_swUrl, registration) {
    if (registration) {
      registration.update().catch(() => {
        // Offline or preview sandbox — keep running cached app
      });
    }
  },
});

createRoot(document.getElementById('root')!).render(<App />);
