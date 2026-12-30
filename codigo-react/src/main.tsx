import 'antd/dist/reset.css';
import '@fontsource-variable/familjen-grotesk';
import '@fontsource-variable/hanken-grotesk';
import './theme/global.css';
import './theme/controles.css';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './app/App';
import { aplicarTokens } from './theme/tokens';

aplicarTokens();
createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
