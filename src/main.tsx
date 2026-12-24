import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource/vazirmatn/arabic-400.css';
import '@fontsource/vazirmatn/arabic-500.css';
import '@fontsource/vazirmatn/arabic-600.css';
import '@fontsource/vazirmatn/arabic-700.css';
import '@fontsource/vazirmatn/arabic-800.css';
import App from './App';
import { I18nProvider } from './i18n/I18nContext';
import { ThemeProvider } from './theme/ThemeContext';
import './index.css';

// Reclaim localStorage quota from legacy oversized or removed keys once on startup
try {
  for (const key of ['stash:v1:cached-builds', 'stash:v1:tips-fa', 'stash:v1:notes']) {
    if (window.localStorage.getItem(key) !== null) {
      window.localStorage.removeItem(key);
    }
  }
} catch {
  // Ignore storage access errors in private mode
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ThemeProvider>
      <I18nProvider>
        <App />
      </I18nProvider>
    </ThemeProvider>
  </StrictMode>,
);
