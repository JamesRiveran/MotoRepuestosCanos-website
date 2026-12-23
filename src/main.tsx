import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './app/App';
import { installStaleChunkReload } from './app/stale-chunk-reload';
import { captureWebKitTransitionOverride } from './catalog/hooks/webkit-transition-override';
import './styles/global.css';

installStaleChunkReload();
captureWebKitTransitionOverride();

const container = document.getElementById('root');
if (!container) throw new Error('No se encontró el elemento #root');

createRoot(container).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
