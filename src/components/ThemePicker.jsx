import { useEffect, useState } from 'react';
import { Palette, Check } from 'lucide-react';
import { THEMES, getThemeId, setTheme } from '../lib/theme';
import { useSettings } from '../lib/settings';
import { useT } from '../lib/i18n';
import { Modal, cx } from './ui';

export function useThemeId() {
  const settings = useSettings();
  const [id, setId] = useState(getThemeId());
  useEffect(() => {
    const on = () => setId(getThemeId());
    window.addEventListener('jln:theme', on);
    return () => window.removeEventListener('jln:theme', on);
  }, []);
  return id || settings.theme?.default || 'classic';
}

export function ThemeGrid({ value, onPick, compact }) {
  return (
    <div className={cx('grid gap-3', compact ? 'grid-cols-2' : 'grid-cols-1 sm:grid-cols-2')}>
      {THEMES.map((th) => {
        const on = value === th.id;
        return (
          <button key={th.id} type="button" onClick={() => onPick(th.id)} aria-pressed={on}
            className={cx('text-left rounded-2xl border p-3 transition bg-white', on ? 'border-leaf-600 ring-2 ring-leaf-200' : 'border-line hover:border-leaf-400')}>
            <div className="flex h-10 rounded-xl overflow-hidden border border-line/70">
              {th.swatch.map((c, i) => <span key={i} className="flex-1" style={{ background: c }} />)}
            </div>
            <div className="mt-2 flex items-center justify-between gap-2">
              <div className="min-w-0"><div className="text-[13px] font-semibold text-forest-900 truncate">{th.name}</div>{!compact && <div className="text-[11px] text-muted truncate">{th.note}</div>}</div>
              {on && <Check className="h-4 w-4 text-leaf-600 shrink-0" />}
            </div>
          </button>
        );
      })}
    </div>
  );
}

export function ThemeButton({ className, light, label }) {
  const t = useT();
  const [open, setOpen] = useState(false);
  const id = useThemeId();
  return (
    <>
      <button type="button" onClick={() => setOpen(true)} aria-label={t('theme.title')} className={cx(label ? 'h-11 px-4 rounded-xl gap-2 text-[13px] font-semibold' : 'h-10 w-10 rounded-full', 'flex items-center justify-center', light ? 'hover:bg-white/10 text-cream' : 'hover:bg-sand text-forest-900', className)}>
        <Palette className="h-5 w-5" />{label}
      </button>
      <Modal open={open} onClose={() => setOpen(false)} title={t('theme.title')}>
        <p className="text-sm text-muted mb-3">{t('theme.text')}</p>
        <ThemeGrid value={id} onPick={(x) => setTheme(x)} />
      </Modal>
    </>
  );
}
