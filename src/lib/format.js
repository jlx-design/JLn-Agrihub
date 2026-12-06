export function money(n, currency = 'GHS') {
  const v = Number(n || 0);
  try {
    return new Intl.NumberFormat('en-GH', { style: 'currency', currency, maximumFractionDigits: v % 1 ? 2 : 0 }).format(v);
  } catch {
    return 'GH₵ ' + v.toFixed(2);
  }
}

export function num(n) {
  const v = Number(n || 0);
  return v % 1 ? v.toFixed(2).replace(/\.?0+$/, '') : String(v);
}

export function date(d, opts) {
  if (!d) return '';
  return new Date(d).toLocaleDateString(undefined, opts || { day: 'numeric', month: 'short', year: 'numeric' });
}

export function timeAgo(d) {
  if (!d) return '';
  const s = Math.max(1, Math.floor((Date.now() - new Date(d).getTime()) / 1000));
  if (s < 60) return 'now';
  const m = Math.floor(s / 60); if (m < 60) return m + 'm';
  const h = Math.floor(m / 60); if (h < 24) return h + 'h';
  const days = Math.floor(h / 24); if (days < 7) return days + 'd';
  return date(d, { day: 'numeric', month: 'short' });
}

export function initials(name = '') {
  return name.trim().split(/\s+/).slice(0, 2).map((p) => p[0]?.toUpperCase() || '').join('') || '?';
}

export const phoneOk = (p) => /^[0-9+ ()-]{7,20}$/.test((p || '').trim());
export const emailOk = (e) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test((e || '').trim());
