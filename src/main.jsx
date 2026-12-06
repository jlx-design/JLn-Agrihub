import { createRoot } from 'react-dom/client';
import App from './App';
import { applyTheme, getThemeId } from './lib/theme';
import { bootSettings } from './lib/settings';

applyTheme(getThemeId() || 'classic');
bootSettings();

createRoot(document.getElementById('root')).render(<App />);

// Keep installed copies (home-screen app) up to date: check for a new version
// when the app opens, comes back to the foreground, and every 30 minutes. When a
// new version has been installed, reload once so the user gets it straight away.
if ('serviceWorker' in navigator && location.protocol === 'https:') {
  let reloading = false;
  const hadController = !!navigator.serviceWorker.controller;
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (!hadController || reloading) return;
    reloading = true;
    window.location.reload();
  });
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).then((reg) => {
      const check = () => reg.update().catch(() => {});
      document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') check(); });
      window.addEventListener('online', check);
      setInterval(check, 30 * 60 * 1000);
    }).catch(() => {});
  });
}
