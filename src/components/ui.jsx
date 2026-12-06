import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { BadgeCheck, ImageOff, Loader2, X, AlertTriangle, ChevronLeft } from 'lucide-react';
import { useT } from '../lib/i18n';
import { initials } from '../lib/format';

export const cx = (...a) => a.filter(Boolean).join(' ');

const BTN = {
  primary: 'bg-forest-800 text-cream hover:bg-forest-700 shadow-sm',
  gold: 'bg-gold-400 text-forest-950 hover:bg-gold-500 shadow-sm',
  secondary: 'bg-white text-forest-900 border border-line hover:bg-sand',
  soft: 'bg-leaf-100 text-forest-800 hover:bg-leaf-200',
  ghost: 'text-forest-800 hover:bg-leaf-100',
  danger: 'bg-red-600 text-white hover:bg-red-700',
  outlineDanger: 'border border-red-200 text-red-700 bg-white hover:bg-red-50',
};
const SIZE = { sm: 'h-8 px-3 text-xs rounded-lg', md: 'h-10 px-4 text-[13px] rounded-xl', lg: 'h-11 px-5 text-sm rounded-xl', icon: 'h-10 w-10 rounded-full' };

export function Button({ variant = 'primary', size = 'md', className, loading, disabled, children, type = 'button', ...rest }) {
  return (
    <button type={type} disabled={disabled || loading}
      className={cx('inline-flex items-center justify-center gap-2 font-semibold leading-none whitespace-nowrap transition active:scale-[.98] disabled:opacity-50 disabled:pointer-events-none select-none', BTN[variant], SIZE[size], className)}
      {...rest}>
      {loading && <Loader2 className="h-4 w-4 animate-spin shrink-0" aria-hidden />}
      {children}
    </button>
  );
}

export function LinkButton({ variant = 'primary', size = 'md', className, children, ...rest }) {
  return (
    <a className={cx('inline-flex items-center justify-center gap-2 font-semibold leading-none whitespace-nowrap transition active:scale-[.98]', BTN[variant], SIZE[size], className)} {...rest}>
      {children}
    </a>
  );
}

export function Card({ className, children, ...rest }) {
  return <div className={cx('bg-white rounded-2xl shadow-card border border-line/60', className)} {...rest}>{children}</div>;
}

const inputBase = 'w-full rounded-xl border border-line bg-white px-3.5 text-[14px] leading-normal text-ink placeholder:text-muted focus:border-leaf-500 focus:ring-2 focus:ring-leaf-200 outline-none transition disabled:bg-sand';

export function Input({ className, ...rest }) { return <input className={cx(inputBase, 'h-10', className)} {...rest} />; }
export function Textarea({ className, rows = 4, ...rest }) { return <textarea rows={rows} className={cx(inputBase, 'py-2.5 leading-relaxed', className)} {...rest} />; }
export function Select({ className, children, ...rest }) {
  return <select className={cx(inputBase, 'h-10 pr-8 appearance-none bg-[url("data:image/svg+xml,%3Csvg xmlns=%27http://www.w3.org/2000/svg%27 width=%2712%27 height=%278%27%3E%3Cpath d=%27M1 1l5 5 5-5%27 stroke=%27%235d6b61%27 stroke-width=%271.6%27 fill=%27none%27/%3E%3C/svg%3E")] bg-no-repeat bg-[right_0.9rem_center]', className)} {...rest}>{children}</select>;
}

export function Field({ label, hint, error, required, children, className }) {
  return (
    <label className={cx('block', className)}>
      {label && <span className="block text-[13px] font-medium text-forest-900 mb-1.5 leading-snug">{label}{required && <span className="text-red-600"> *</span>}</span>}
      {children}
      {error ? <span className="block text-sm text-red-600 mt-1" role="alert">{error}</span>
        : hint ? <span className="block text-xs text-muted mt-1">{hint}</span> : null}
    </label>
  );
}

const TONES = {
  green: 'bg-leaf-100 text-forest-800', gold: 'bg-gold-100 text-gold-600', gray: 'bg-sand text-muted',
  red: 'bg-red-50 text-red-700', blue: 'bg-sky-50 text-sky-700', dark: 'bg-forest-900 text-cream',
};
export function Badge({ tone = 'green', className, children }) {
  return <span className={cx('inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold leading-5 whitespace-nowrap', TONES[tone], className)}>{children}</span>;
}

const STATUS_TONE = {
  pending: 'gold', accepted: 'green', rejected: 'red', negotiating: 'blue', confirmed: 'green', processing: 'blue',
  ready_for_collection: 'green', dispatched: 'blue', completed: 'dark', cancelled: 'gray',
};
export function StatusBadge({ status }) {
  const t = useT();
  return <Badge tone={STATUS_TONE[status] || 'gray'}>{t('status.' + status)}</Badge>;
}

export function Verified({ status, compact }) {
  const t = useT();
  if (status !== 'verified') return null;
  return (
    <span className="inline-flex items-center gap-1 text-leaf-600 font-semibold text-xs" title={t('seller.verified')}>
      <BadgeCheck className="h-4 w-4" aria-hidden />{!compact && t('seller.verified')}
    </span>
  );
}

export function Spinner({ className }) { return <Loader2 className={cx('h-5 w-5 animate-spin text-leaf-600', className)} aria-label="Loading" />; }

export function Loading({ label }) {
  const t = useT();
  return <div className="flex flex-col items-center justify-center gap-3 py-16 text-muted"><Spinner className="h-7 w-7" /><span className="text-sm">{label || t('common.loading')}</span></div>;
}

export function Skeleton({ className }) { return <div className={cx('animate-pulse rounded-xl bg-sand', className)} />; }

export function Empty({ icon: Icon, title, text, action }) {
  return (
    <div className="flex flex-col items-center text-center px-6 py-12">
      {Icon && <div className="h-16 w-16 rounded-full bg-leaf-100 flex items-center justify-center mb-4"><Icon className="h-8 w-8 text-forest-700" aria-hidden /></div>}
      <h3 className="t-h3 text-forest-900">{title}</h3>
      {text && <p className="t-small text-muted mt-1.5 max-w-sm">{text}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export function ErrorBox({ error, onRetry }) {
  const t = useT();
  if (!error) return null;
  const msg = typeof error === 'string' ? error : error.message;
  return (
    <div className="flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-3.5 text-sm text-red-800" role="alert">
      <AlertTriangle className="h-5 w-5 shrink-0 mt-0.5" aria-hidden />
      <div className="flex-1">{t(msg)}</div>
      {onRetry && <button className="font-semibold underline" onClick={onRetry}>{t('common.retry')}</button>}
    </div>
  );
}

export function Avatar({ src, name, size = 40, className }) {
  const [bad, setBad] = useState(false);
  const style = { width: size, height: size };
  if (src && !bad) return <img src={src} alt="" style={style} onError={() => setBad(true)} className={cx('rounded-full object-cover bg-sand shrink-0', className)} />;
  return <div style={style} className={cx('rounded-full bg-forest-800 text-cream font-bold flex items-center justify-center shrink-0', className)} aria-hidden><span style={{ fontSize: size * 0.38 }}>{initials(name)}</span></div>;
}

export function Img({ src, alt = '', className }) {
  const [bad, setBad] = useState(false);
  if (!src || bad) return <div className={cx('flex items-center justify-center bg-gradient-to-br from-leaf-100 to-sand text-forest-700/50', className)}><ImageOff className="h-8 w-8" aria-hidden /></div>;
  return <img src={src} alt={alt} loading="lazy" decoding="async" onError={() => setBad(true)} className={cx('object-cover bg-sand', className)} />;
}

export function Logo({ size = 36, withText = true, light, className }) {
  return (
    <span className={cx('inline-flex items-center gap-2.5', className)}>
      <img src="icons/logo-192.webp" width={size} height={size} alt="" className="rounded-[22%] shadow-sm" style={{ width: size, height: size }} />
      {withText && <span className={cx('font-normal tracking-tight leading-none whitespace-nowrap', light ? 'text-cream' : 'text-forest-900')} style={{ fontSize: Math.round(size * 0.47), letterSpacing: '-0.02em' }}>JLn <span className={cx('font-bold', light ? 'text-gold-400' : 'text-leaf-600')}>AgriHub</span></span>}
    </span>
  );
}

export function PageHeader({ title, subtitle, back, action }) {
  return (
    <div className="flex items-start gap-3 mb-5">
      {back && <button onClick={() => (history.length > 1 ? history.back() : (window.location.hash = back))} className="h-10 w-10 shrink-0 rounded-full bg-white border border-line flex items-center justify-center hover:bg-sand" aria-label="Back"><ChevronLeft className="h-5 w-5" /></button>}
      <div className="flex-1 min-w-0">
        {title && <h1 className="t-h1 text-forest-900">{title}</h1>}
        {subtitle && <p className="t-small text-muted mt-1">{subtitle}</p>}
      </div>
      {action}
    </div>
  );
}

export function Chips({ items, value, onChange, className }) {
  return (
    <div className={cx('flex gap-2 overflow-x-auto no-scrollbar -mx-4 px-4 pb-1', className)}>
      {items.map((it) => (
        <button key={it.value} onClick={() => onChange(it.value)} aria-pressed={value === it.value}
          className={cx('shrink-0 h-8 px-3.5 rounded-full text-xs font-medium whitespace-nowrap border transition inline-flex items-center gap-1.5',
            value === it.value ? 'bg-forest-800 text-cream border-forest-800' : 'bg-white text-forest-900 border-line hover:border-leaf-400')}>
          {it.icon}{it.label}
        </button>
      ))}
    </div>
  );
}

export function Tabs({ tabs, value, onChange }) {
  return (
    <div className="flex gap-1 overflow-x-auto no-scrollbar bg-sand/70 p-1 rounded-2xl mb-5" role="tablist">
      {tabs.map((tb) => (
        <button key={tb.value} role="tab" aria-selected={value === tb.value} onClick={() => onChange(tb.value)}
          className={cx('shrink-0 flex-1 min-w-max h-9 px-3.5 rounded-xl text-xs sm:text-[13px] font-semibold whitespace-nowrap transition inline-flex items-center justify-center gap-1.5',
            value === tb.value ? 'bg-white text-forest-900 shadow-sm' : 'text-muted hover:text-forest-900')}>
          {tb.label}{tb.count ? <span className="ml-1 rounded-full bg-gold-400 text-forest-950 text-[11px] px-1.5">{tb.count}</span> : null}
        </button>
      ))}
    </div>
  );
}

export function Modal({ open, onClose, title, children, footer }) {
  useEffect(() => {
    if (!open) return;
    const k = (e) => e.key === 'Escape' && onClose?.();
    document.addEventListener('keydown', k);
    document.body.style.overflow = 'hidden';
    return () => { document.removeEventListener('keydown', k); document.body.style.overflow = ''; };
  }, [open, onClose]);
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center" role="dialog" aria-modal="true" aria-label={title}>
      <div className="absolute inset-0 bg-forest-950/50" onClick={onClose} />
      <div className="relative w-full sm:max-w-lg max-h-[92dvh] overflow-y-auto bg-cream rounded-t-3xl sm:rounded-3xl shadow-float fade-up safe-bottom">
        <div className="sticky top-0 bg-cream/95 backdrop-blur flex items-center justify-between px-5 pt-4 pb-3 border-b border-line/60 z-10">
          <h2 className="t-h3 text-forest-900">{title}</h2>
          <button onClick={onClose} className="h-9 w-9 rounded-full hover:bg-sand flex items-center justify-center" aria-label="Close"><X className="h-5 w-5" /></button>
        </div>
        <div className="px-5 py-4">{children}</div>
        {footer && <div className="sticky bottom-0 bg-cream/95 backdrop-blur px-5 py-3 border-t border-line/60 flex gap-2 justify-end">{footer}</div>}
      </div>
    </div>
  );
}

const ToastCtx = createContext(() => {});
export function ToastProvider({ children }) {
  const [items, setItems] = useState([]);
  const push = useCallback((msg, tone = 'ok') => {
    const id = Math.random().toString(36).slice(2);
    setItems((x) => [...x, { id, msg, tone }]);
    setTimeout(() => setItems((x) => x.filter((i) => i.id !== id)), 3800);
  }, []);
  return (
    <ToastCtx.Provider value={push}>
      {children}
      <div className="fixed z-[60] left-0 right-0 top-3 flex flex-col items-center gap-2 pointer-events-none px-4" aria-live="polite">
        {items.map((i) => (
          <div key={i.id} className={cx('pointer-events-auto fade-up rounded-2xl px-4 py-3 text-sm font-semibold shadow-float max-w-md w-full sm:w-auto',
            i.tone === 'error' ? 'bg-red-600 text-white' : 'bg-forest-900 text-cream')}>{i.msg}</div>
        ))}
      </div>
    </ToastCtx.Provider>
  );
}
export const useToast = () => useContext(ToastCtx);

export function Stat({ label, value, icon: Icon, tone = 'green' }) {
  return (
    <Card className="p-4">
      <div className="flex items-center gap-3">
        {Icon && <div className={cx('h-10 w-10 rounded-xl flex items-center justify-center', tone === 'gold' ? 'bg-gold-100 text-gold-600' : 'bg-leaf-100 text-forest-700')}><Icon className="h-5 w-5" aria-hidden /></div>}
        <div className="min-w-0">
          <div className="text-base sm:text-lg font-bold text-forest-900 leading-tight tabular-nums truncate">{value}</div>
          <div className="t-caption text-muted truncate">{label}</div>
        </div>
      </div>
    </Card>
  );
}
