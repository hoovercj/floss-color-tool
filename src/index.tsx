import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import 'bootstrap/dist/css/bootstrap.min.css';
import './index.css';

// Older builds registered a caching service worker; make sure it is gone.
navigator.serviceWorker?.getRegistrations().then(registrations => {
    registrations.forEach(registration => registration.unregister());
}).catch(() => undefined);

createRoot(document.getElementById('root')!).render(
    <StrictMode>
        <App />
    </StrictMode>
);
