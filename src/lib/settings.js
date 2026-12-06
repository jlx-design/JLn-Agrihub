import { useEffect, useState } from 'react';
import { neon } from './neon';
import { initTheme, getThemeId } from './theme';

let cache = null;
export async function loadSettings(force) {
  if (cache && !force) return cache;
  try {
    const { data } = await neon.from('app_settings').select('key,value');
    cache = Object.fromEntries((data || []).map((r) => [r.key, r.value]));
  } catch { cache = cache || {}; }
  return cache;
}

export function useSettings() {
  const [s, setS] = useState(cache || {});
  useEffect(() => {
    let live = true;
    loadSettings().then((v) => { if (live) setS(v); });
    const on = () => loadSettings(true).then((v) => live && setS(v));
    window.addEventListener('jln:settings', on);
    return () => { live = false; window.removeEventListener('jln:settings', on); };
  }, []);
  return s;
}

// Called once at startup.
export async function bootSettings() {
  if (getThemeId()) return;
  const s = await loadSettings();
  initTheme(s.theme?.default);
}
