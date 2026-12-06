// Colour themes. The app is styled with design tokens (CSS variables), so a theme only swaps the palette.
const KEY = 'jln.theme';

function hsl(h, s, l) {
  s /= 100; l /= 100;
  const k = (n) => (n + h / 30) % 12;
  const a = s * Math.min(l, 1 - l);
  const f = (n) => l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)));
  const x = (v) => Math.round(v * 255).toString(16).padStart(2, '0');
  return '#' + x(f(0)) + x(f(8)) + x(f(4));
}

// Build a full palette from two hues: "deep" (headings, buttons, hero) and "bright" (accents, links).
function palette({ deep, bright, tint = deep, sat = 55, dark = false }) {
  const p = {
    '--color-forest-950': hsl(deep, sat, 10), '--color-forest-900': hsl(deep, sat, 16), '--color-forest-800': hsl(deep, sat, 21),
    '--color-forest-700': hsl(deep, sat, 26), '--color-forest-600': hsl(deep, sat, 32),
    '--color-leaf-600': hsl(bright, 52, 36), '--color-leaf-500': hsl(bright, 50, 46), '--color-leaf-400': hsl(bright, 52, 58),
    '--color-leaf-200': hsl(bright, 55, 82), '--color-leaf-100': hsl(bright, 60, 91), '--color-leaf-50': hsl(bright, 55, 96),
  };
  if (!dark) {
    Object.assign(p, {
      '--color-cream': hsl(tint, 38, 97), '--color-sand': hsl(tint, 28, 94), '--color-line': hsl(tint, 22, 87),
      '--color-ink': hsl(deep, 32, 11), '--color-muted': hsl(deep, 10, 38),
    });
  } else {
    Object.assign(p, {
      '--color-forest-950': hsl(deep, 40, 7), '--color-forest-900': hsl(deep, 38, 12), '--color-forest-800': hsl(deep, 36, 19),
      '--color-forest-700': hsl(deep, 36, 25), '--color-forest-600': hsl(deep, 36, 31),
      '--color-leaf-600': hsl(bright, 55, 62), '--color-leaf-200': hsl(bright, 35, 28), '--color-leaf-100': hsl(bright, 30, 20), '--color-leaf-50': hsl(bright, 30, 15),
      '--color-cream': hsl(tint, 22, 8), '--color-sand': hsl(tint, 18, 13), '--color-line': hsl(tint, 14, 22),
      '--color-ink': hsl(tint, 20, 92), '--color-muted': hsl(tint, 10, 66), '--surface': hsl(tint, 18, 11),
    });
  }
  return p;
}

export const THEMES = [
  { id: 'classic', name: 'Classic Green', note: 'The original JLn AgriHub look', vars: {}, swatch: ['#123d24', '#6cb33a', '#efbb47', '#fbf8f1'], color: '#123d24' },
  { id: 'savanna', name: 'Savanna', note: 'Warm earth and harvest gold', vars: palette({ deep: 28, bright: 34, tint: 38, sat: 50 }) },
  { id: 'ocean', name: 'Ocean', note: 'Deep blue and fresh teal', vars: palette({ deep: 208, bright: 188, sat: 58 }) },
  { id: 'terracotta', name: 'Terracotta', note: 'Clay red and sunset orange', vars: palette({ deep: 10, bright: 22, tint: 24, sat: 48 }) },
  { id: 'royal', name: 'Royal Plum', note: 'Rich purple with berry accents', vars: palette({ deep: 276, bright: 322, sat: 40 }) },
  { id: 'slate', name: 'Slate', note: 'Calm, neutral and professional', vars: palette({ deep: 215, bright: 215, sat: 18 }) },
  { id: 'night', name: 'Night', note: 'Dark mode that is easy on the eyes', dark: true, vars: palette({ deep: 150, bright: 100, tint: 150, dark: true }) },
].map((th) => ({
  ...th,
  color: th.color || th.vars['--color-forest-900'],
  swatch: th.swatch || [th.vars['--color-forest-900'], th.vars['--color-leaf-500'], '#efbb47', th.vars['--color-cream']],
}));

export function getThemeId() {
  try { return localStorage.getItem(KEY); } catch { return null; }
}

let current = null;
export function applyTheme(id) {
  const th = THEMES.find((x) => x.id === id) || THEMES[0];
  const root = document.documentElement;
  if (current) for (const k of Object.keys(current.vars)) root.style.removeProperty(k);
  root.style.removeProperty('--surface');
  for (const [k, v] of Object.entries(th.vars)) root.style.setProperty(k, v);
  if (th.dark) root.setAttribute('data-dark', ''); else root.removeAttribute('data-dark');
  root.setAttribute('data-theme', th.id);
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute('content', th.color);
  current = th;
  return th;
}

export function setTheme(id) {
  try { localStorage.setItem(KEY, id); } catch { /* private mode */ }
  applyTheme(id);
  window.dispatchEvent(new Event('jln:theme'));
}

// Apply the visitor's own choice first; otherwise the site default chosen by the administrator.
export function initTheme(siteDefault) {
  applyTheme(getThemeId() || siteDefault || 'classic');
}
