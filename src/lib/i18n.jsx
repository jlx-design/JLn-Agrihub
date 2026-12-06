import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import en from '../locales/en';
import ak from '../locales/ak';
import fat from '../locales/fat';
import gaa from '../locales/gaa';
import ee from '../locales/ee';
import dag from '../locales/dag';
import ha from '../locales/ha';

export const LANGUAGES = [
  { code: 'en', name: 'English', native: 'English' },
  { code: 'ak', name: 'Twi (Asante)', native: 'Twi' },
  { code: 'fat', name: 'Fante', native: 'Mfantse' },
  { code: 'gaa', name: 'Ga', native: 'Gã' },
  { code: 'ee', name: 'Ewe', native: 'Eʋegbe' },
  { code: 'dag', name: 'Dagbani', native: 'Dagbanli' },
  { code: 'ha', name: 'Hausa', native: 'Hausa' },
];

const DICTS = { en, ak, fat, gaa, ee, dag, ha };
const KEY = 'jln.lang';

const I18nCtx = createContext({ lang: 'en', t: (k) => k, setLang: () => {} });

function initial() {
  try {
    const saved = localStorage.getItem(KEY);
    if (saved && DICTS[saved]) return saved;
  } catch { /* storage unavailable */ }
  return 'en';
}

// Admin-edited strings from the database override the built-in language files.
const overrides = {};
export async function loadOverrides() {
  try {
    const { neon } = await import('./neon');
    const { data } = await neon.from('translations').select('language,key,text').limit(10000);
    for (const k of Object.keys(overrides)) delete overrides[k];
    (data || []).forEach((r) => { (overrides[r.language] = overrides[r.language] || {})[r.key] = r.text; });
  } catch { /* offline: built-in strings still work */ }
}
export const builtIn = DICTS;
export const LANG_SEEN_KEY = 'jln.langChosen';

export function I18nProvider({ children }) {
  const [lang, setLangState] = useState(initial);
  const [rev, setRev] = useState(0);
  useEffect(() => { document.documentElement.lang = lang === 'fat' ? 'ak' : lang; }, [lang]);
  useEffect(() => {
    const go = () => loadOverrides().then(() => setRev((r) => r + 1));
    go();
    window.addEventListener('jln:translations', go);
    return () => window.removeEventListener('jln:translations', go);
  }, []);
  const setLang = useCallback((code) => {
    if (!DICTS[code]) return;
    setLangState(code);
    try { localStorage.setItem(KEY, code); localStorage.setItem(LANG_SEEN_KEY, '1'); } catch { /* ignore */ }
  }, []);
  const t = useCallback((key, vars) => {
    // Fante falls back to Twi (closely related) before English.
    const near = lang === 'fat' ? 'ak' : null;
    let s = overrides[lang]?.[key] ?? DICTS[lang]?.[key] ?? (near ? overrides[near]?.[key] ?? DICTS[near]?.[key] : undefined) ?? overrides.en?.[key] ?? en[key] ?? key;
    if (vars) for (const [k, v] of Object.entries(vars)) s = s.replaceAll('{' + k + '}', v);
    return s;
  }, [lang, rev]);
  const value = useMemo(() => ({ lang, setLang, t }), [lang, setLang, t]);
  return <I18nCtx.Provider value={value}>{children}</I18nCtx.Provider>;
}

export const useI18n = () => useContext(I18nCtx);
export const useT = () => useContext(I18nCtx).t;
export const hasLang = (code) => !!DICTS[code];
