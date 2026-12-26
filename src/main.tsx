import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './App';
import { installButtonFx } from './lib/fx';
import './styles/base.css';
import './styles/home.css';
import './styles/modals.css';
import './styles/admin.css';

installButtonFx();

createRoot(document.getElementById('root') as HTMLElement).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
