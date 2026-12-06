import { useState } from 'react';
import { Check } from 'lucide-react';
import { useI18n, LANGUAGES, LANG_SEEN_KEY } from '../lib/i18n';
import { Logo, cx } from './ui';

// Original JLn AgriHub feature: choose a language on the first visit.
export default function LanguageGate() {
  const { lang, setLang, t } = useI18n();
  const [open, setOpen] = useState(() => { try { return !localStorage.getItem(LANG_SEEN_KEY); } catch { return false; } });
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-[70] bg-forest-900 hero-pattern text-cream overflow-y-auto" role="dialog" aria-modal="true" aria-label={t('gate.title')}>
      <div className="min-h-full max-w-md mx-auto px-5 py-8 flex flex-col">
        <Logo size={44} light />
        <h1 className="mt-8 text-3xl font-extrabold">{t('gate.title')}</h1>
        <p className="text-cream/80 mt-1">{t('gate.subtitle')}</p>
        <div className="mt-6 space-y-2 flex-1">
          {LANGUAGES.map((l) => (
            <button key={l.code} onClick={() => setLang(l.code)} aria-pressed={lang === l.code}
              className={cx('w-full flex items-center justify-between rounded-2xl px-4 h-14 text-left font-semibold transition', lang === l.code ? 'bg-gold-400 text-forest-950' : 'bg-white/10 hover:bg-white/15')}>
              <span>{l.native}<span className="block text-xs font-normal opacity-75">{l.name}</span></span>
              {lang === l.code && <Check className="h-5 w-5" />}
            </button>
          ))}
        </div>
        <button onClick={() => { setLang(lang); setOpen(false); }} className="mt-6 h-13 rounded-2xl bg-leaf-500 text-forest-950 font-bold text-lg">{t('common.continue')}</button>
      </div>
    </div>
  );
}
