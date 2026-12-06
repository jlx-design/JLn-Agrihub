import { neon } from './neon';

// Privacy-friendly usage counting: a random anonymous id per browser, the page path, language and device size.
// No IP addresses, no page content, no personal details are stored.
function visitorId() {
  try {
    let v = localStorage.getItem('jln.vid');
    if (!v) { v = Math.random().toString(36).slice(2) + Date.now().toString(36); localStorage.setItem('jln.vid', v); }
    return v;
  } catch { return 'anon-' + Math.random().toString(36).slice(2, 10); }
}

let last = '';
export function trackView(path, lang) {
  const clean = String(path || '/').replace(/[0-9a-f]{8}-[0-9a-f-]{27}/gi, ':id').slice(0, 120);
  if (clean === last) return;
  last = clean;
  const w = window.innerWidth;
  const device = w < 640 ? 'mobile' : w < 1024 ? 'tablet' : 'desktop';
  neon.from('app_events').insert({ visitor: visitorId(), path: clean, lang: (lang || 'en').slice(0, 8), device }).then(() => {}, () => {});
}
