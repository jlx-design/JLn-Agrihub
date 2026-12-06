import { createContext, useContext, useEffect, useState } from 'react';

// Small hash router: works on GitHub Pages without server rewrites.
function read() {
  const raw = window.location.hash.replace(/^#/, '') || '/';
  const [path, qs = ''] = raw.split('?');
  return { path: path || '/', query: Object.fromEntries(new URLSearchParams(qs)) };
}

const RouterCtx = createContext(read());

export function RouterProvider({ children }) {
  const [loc, setLoc] = useState(read);
  useEffect(() => {
    // Support links that arrive without a hash (e.g. /JLn-Agrihub/market)
    if (!window.location.hash && window.location.search.includes('token=')) {
      window.location.replace('#/reset' + window.location.search);
    }
    const on = () => { setLoc(read()); window.scrollTo(0, 0); };
    window.addEventListener('hashchange', on);
    return () => window.removeEventListener('hashchange', on);
  }, []);
  return <RouterCtx.Provider value={loc}>{children}</RouterCtx.Provider>;
}

export const useRoute = () => useContext(RouterCtx);

export function navigate(to, { replace = false } = {}) {
  const hash = '#' + (to.startsWith('/') ? to : '/' + to);
  if (replace) window.location.replace(hash);
  else window.location.hash = hash;
}

export function href(to) {
  return '#' + (to.startsWith('/') ? to : '/' + to);
}

export function Link({ to, className, children, onClick, ...rest }) {
  return (
    <a href={href(to)} className={className} onClick={onClick} {...rest}>
      {children}
    </a>
  );
}

// Match "/product/:id" style patterns.
export function match(pattern, path) {
  const p = pattern.split('/').filter(Boolean);
  const s = path.split('/').filter(Boolean);
  if (p.length !== s.length) return null;
  const params = {};
  for (let i = 0; i < p.length; i++) {
    if (p[i].startsWith(':')) params[p[i].slice(1)] = decodeURIComponent(s[i]);
    else if (p[i] !== s[i]) return null;
  }
  return params;
}

export function withQuery(path, query) {
  const qs = new URLSearchParams(Object.entries(query).filter(([, v]) => v !== '' && v != null)).toString();
  return qs ? path + '?' + qs : path;
}
