import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { SettingsProvider } from '@/store/settings';
import { NewTab } from './NewTab';
import '@/styles/tokens.css';
import '@/styles/base.css';
import '@/styles/glass.css';
import '@/ui/controls.css';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <SettingsProvider>
      <NewTab />
    </SettingsProvider>
  </StrictMode>,
);
