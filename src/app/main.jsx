import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import App from '@/app/App';
import ErrorBoundary from '@/shared/components/ErrorBoundary';
import '@/shared/styles/global.css';

// Last line of defence (e.g. the login page). Signed-in pages also have one inside the layout,
// so the top bar and tabs stay usable when a single page fails.
ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <BrowserRouter>
      <ErrorBoundary>
        <App />
      </ErrorBoundary>
    </BrowserRouter>
  </React.StrictMode>
);
