import './fonts/ui';
import '@mantine/core/styles.css';
import '@mantine/notifications/styles.css';
import './styles/viewport.css';
import { MantineProvider } from '@mantine/core';
import { ModalsProvider } from '@mantine/modals';
import { Notifications } from '@mantine/notifications';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './App';
import { registerAppServiceWorker } from './lib/appUpdate';
import { installInstallPromptCapture } from './lib/installPrompt';
import { installPageZoomBlock } from './lib/preventPageZoom';
import { installScrollRestoreAfterKeyboard } from './lib/restoreScrollAfterKeyboard';
import { installStaleChunkReload } from './lib/staleChunk';
import { theme } from './theme';

// Before React mounts: `beforeinstallprompt` can fire early, and a stale chunk can fail at once.
installStaleChunkReload();
installInstallPromptCapture();
registerAppServiceWorker();
// Phone behaviour: no page zoom on iOS, and no page left scrolled after the keyboard closes.
installPageZoomBlock();
installScrollRestoreAfterKeyboard();

const root = document.getElementById('root');
if (root === null) {
  throw new Error('Missing #root element');
}

createRoot(root).render(
  <StrictMode>
    <MantineProvider theme={theme} forceColorScheme="light">
      <Notifications />
      <ModalsProvider>
        <App />
      </ModalsProvider>
    </MantineProvider>
  </StrictMode>,
);
