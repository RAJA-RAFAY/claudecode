import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { SettingsProvider } from '@/store/settings';
import { Settings } from '@/features/settings/Settings';
import { Wallpaper } from '@/ui/Wallpaper';
import '@/styles/tokens.css';
import '@/styles/base.css';
import '@/styles/glass.css';
import '@/ui/controls.css';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <SettingsProvider>
      {/* The settings window floats over the user's own wallpaper, so every
          material change is visible against the real backdrop. */}
      <Wallpaper />
      <Settings />
    </SettingsProvider>
  </StrictMode>,
);
