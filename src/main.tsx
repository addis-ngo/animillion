import React from 'react';
import { createRoot } from 'react-dom/client';
import './styles/game.css';
import { AccountProvider } from './context/AccountContext';
import { App } from './App';

createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <AccountProvider>
      <App />
    </AccountProvider>
  </React.StrictMode>,
);
