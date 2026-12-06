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

export function I18nProvider({ children }) {
  const [lang, setLangState] = useState(initial);
  useEffect(() => { document.documentElement.lang = lang === 'fat' ? 'ak' : lang; }, [lang]);
  const setLang = useCallback((code) => {
    if (!DICTS[code]) return;
    setLangState(code);
    try { localStorage.setItem(KEY, code); } catch { /* ignore */ }
  }, []);
  const t = useCallback((key, vars) => {
    let s = DICTS[lang]?.[key] ?? en[key] ?? key;
    if (vars) for (const [k, v] of Object.entries(vars)) s = s.replaceAll('{' + k + '}', v);
    return s;
  }, [lang]);
  const value = useMemo(() => ({ lang, setLang, t }), [lang, setLang, t]);
  return <I18nCtx.Provider value={value}>{children}</I18nCtx.Provider>;
}

export const useI18n = () => useContext(I18nCtx);
export const useT = () => useContext(I18nCtx).t;
export const hasLang = (code) => !!DICTS[code];
