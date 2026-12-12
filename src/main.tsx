import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';

// Fonts with full support for Yorùbá, Igbo and Hausa letters (ẹ, ọ, ṣ, ụ, ɓ, ɗ, ƙ …).
import '@fontsource-variable/inter';
import '@fontsource-variable/noto-serif-display';
import 'bootstrap-icons/font/bootstrap-icons.css';
import './styles/theme.scss';

// Sets up translations; the chosen language is loaded before the first render.
import { i18nReady } from './i18n';

import App from './App';

void i18nReady.then(() => {
  createRoot(document.getElementById('root')!).render(
    <StrictMode>
      <App />
    </StrictMode>,
  );
});
