import { createRoot } from 'react-dom/client';
import App from './App';
import { applyTheme, getThemeId } from './lib/theme';
import { bootSettings } from './lib/settings';

applyTheme(getThemeId() || 'classic');
bootSettings();

createRoot(document.getElementById('root')).render(<App />);

if ('serviceWorker' in navigator && location.protocol === 'https:') {
  window.addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));
}
