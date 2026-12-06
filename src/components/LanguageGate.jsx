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
    <div className="fixed inset-0 z-[70] bg-cream text-ink overflow-y-auto" role="dialog" aria-modal="true" aria-label={t('gate.title')}>
      <div className="min-h-full max-w-md mx-auto px-5 py-8 flex flex-col">
        <Logo size={40} />
        <h1 className="t-h1 mt-8 text-ink">{t('gate.title')}</h1>
        <p className="t-small text-muted mt-1.5">{t('gate.subtitle')}</p>
        <div className="mt-6 space-y-2 flex-1">
          {LANGUAGES.map((l) => {
            const on = lang === l.code;
            return (
              <button key={l.code} onClick={() => setLang(l.code)} aria-pressed={on}
                className={cx('w-full flex items-center justify-between rounded-2xl px-4 h-14 text-left border transition',
                  on ? 'bg-gold-100 border-gold-400 shadow-sm' : 'bg-white border-line hover:border-gold-400/60')}>
                <span className="leading-tight">
                  <span className="block text-[15px] font-semibold text-ink">{l.native}</span>
                  <span className="block text-xs text-muted mt-0.5">{l.name}</span>
                </span>
                {on && <span className="h-6 w-6 rounded-full bg-gold-500 text-white flex items-center justify-center"><Check className="h-4 w-4" /></span>}
              </button>
            );
          })}
        </div>
        <button onClick={() => { setLang(lang); setOpen(false); }} className="mt-6 h-12 rounded-2xl bg-ink text-white text-[15px] font-semibold">{t('common.continue')}</button>
      </div>
    </div>
  );
}
