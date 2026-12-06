import { useEffect, useState } from 'react';
import { GraduationCap, Search, Clock, Info, BookOpen } from 'lucide-react';
import { useT } from '../lib/i18n';
import { Link } from '../lib/router';
import { neon, q } from '../lib/neon';
import { ARTICLE_CATEGORIES } from '../lib/config';
import { date } from '../lib/format';
import { Card, Chips, Empty, ErrorBox, Img, Input, Loading, PageHeader, Skeleton } from '../components/ui';

function inline(text) {
  const parts = text.split(/(\*\*[^*]+\*\*)/g);
  return parts.map((p, i) => (p.startsWith('**') && p.endsWith('**') ? <strong key={i}>{p.slice(2, -2)}</strong> : p));
}

// Minimal, safe markdown renderer (headings, lists, bold, paragraphs). No HTML is injected.
export function Markdown({ text }) {
  const blocks = [];
  const lines = (text || '').split('\n');
  let list = null;
  const flush = () => { if (list) { blocks.push(list); list = null; } };
  lines.forEach((raw) => {
    const line = raw.trimEnd();
    const im = line.match(/^!\[(.*?)\]\((\S+?)(?:\s+"(.*)")?\)$/);
    if (im) { flush(); blocks.push({ t: 'img', alt: im[1], src: im[2], cap: im[3] || '' }); }
    else if (/^##\s+/.test(line)) { flush(); blocks.push({ t: 'h2', v: line.replace(/^##\s+/, '') }); }
    else if (/^###\s+/.test(line)) { flush(); blocks.push({ t: 'h3', v: line.replace(/^###\s+/, '') }); }
    else if (/^[-*]\s+/.test(line)) { if (!list || list.t !== 'ul') { flush(); list = { t: 'ul', v: [] }; } list.v.push(line.replace(/^[-*]\s+/, '')); }
    else if (/^\d+\.\s+/.test(line)) { if (!list || list.t !== 'ol') { flush(); list = { t: 'ol', v: [] }; } list.v.push(line.replace(/^\d+\.\s+/, '')); }
    else if (!line.trim()) flush();
    else { flush(); blocks.push({ t: 'p', v: line }); }
  });
  flush();
  return (
    <div className="prose-agri">
      {blocks.map((b, i) => {
        if (b.t === 'img') return (
          <figure key={i} className="my-4 rounded-2xl overflow-hidden border border-line bg-white">
            <img src={b.src} alt={b.alt} loading="lazy" referrerPolicy="no-referrer" decoding="async" className="w-full aspect-[4/3] sm:aspect-[16/10] object-cover bg-sand" onError={(e) => { e.currentTarget.closest('figure').style.display = 'none'; }} />
            {b.cap && <figcaption className="px-3 py-2 text-xs text-muted">{b.cap}</figcaption>}
          </figure>
        );
        if (b.t === 'h2') return <h2 key={i}>{b.v}</h2>;
        if (b.t === 'h3') return <h3 key={i}>{b.v}</h3>;
        if (b.t === 'ul') return <ul key={i}>{b.v.map((x, j) => <li key={j}>{inline(x)}</li>)}</ul>;
        if (b.t === 'ol') return <ol key={i}>{b.v.map((x, j) => <li key={j}>{inline(x)}</li>)}</ol>;
        return <p key={i}>{inline(b.v)}</p>;
      })}
    </div>
  );
}

export default function Academy({ query }) {
  const t = useT();
  const [items, setItems] = useState(null);
  const [cat, setCat] = useState(query.cat || '');
  const [text, setText] = useState(query.q || '');
  const [error, setError] = useState(null);
  const load = async () => {
    setError(null);
    try { setItems(await q(neon.from('articles').select('slug,title,summary,category,read_minutes,cover_url,created_at,language').eq('published', true).order('created_at', { ascending: false }))); } catch (e) { setError(e); setItems([]); }
  };
  useEffect(() => { load(); }, []);
  const s = text.trim().toLowerCase();
  const shown = (items || []).filter((a) => (!cat || a.category === cat) && (!s || (a.title + ' ' + (a.summary || '')).toLowerCase().includes(s)));
  return (
    <div className="max-w-6xl mx-auto px-4 pt-5">
      <div className="rounded-3xl bg-forest-900 text-cream p-6 sm:p-8 hero-pattern mb-5">
        <GraduationCap className="h-9 w-9 text-gold-400" />
        <h1 className="t-h1 mt-2">{t('academy.title')}</h1>
        <p className="text-cream/80 mt-1 max-w-xl">{t('academy.subtitle')}</p>
        <div className="relative mt-4 max-w-lg">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-5 w-5 text-muted" aria-hidden />
          <Input value={text} onChange={(e) => setText(e.target.value)} placeholder={t('academy.search')} className="pl-11 h-12 rounded-2xl" aria-label={t('academy.search')} />
        </div>
      </div>
      <Chips items={[{ value: '', label: t('common.all') }, ...ARTICLE_CATEGORIES.map((c) => ({ value: c, label: t('acat.' + c) }))]} value={cat} onChange={setCat} />
      <div className="mt-3 rounded-2xl bg-gold-100/70 border border-gold-400/40 p-3 text-xs text-ink/80 flex gap-2"><Info className="h-4 w-4 shrink-0 text-gold-600" />{t('academy.disclaimer')}</div>
      <ErrorBox error={error} onRetry={load} />
      <div className="mt-5">
        {items === null ? <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{[1, 2, 3].map((i) => <Skeleton key={i} className="h-52" />)}</div>
          : shown.length === 0 ? <Card><Empty icon={BookOpen} title={t('academy.none')} /></Card> : (
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {shown.map((a) => (
                <Link key={a.slug} to={'/academy/' + a.slug}>
                  <Card className="overflow-hidden h-full hover:-translate-y-0.5 transition">
                    {a.cover_url ? <Img src={a.cover_url} className="h-36 w-full" /> : <div className="h-24 bg-gradient-to-br from-leaf-100 to-gold-100 flex items-center justify-center"><BookOpen className="h-8 w-8 text-forest-700" /></div>}
                    <div className="p-4">
                      <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-wide text-leaf-600">{t('acat.' + a.category)}<span className="text-muted normal-case font-normal inline-flex items-center gap-1"><Clock className="h-3 w-3" />{t('academy.minutes', { n: a.read_minutes })}</span></div>
                      <h2 className="font-bold text-forest-900 mt-1 leading-snug">{a.title}</h2>
                      <p className="text-sm text-muted mt-1 line-clamp-3">{a.summary}</p>
                    </div>
                  </Card>
                </Link>
              ))}
            </div>
          )}
      </div>
    </div>
  );
}

export function Article({ params }) {
  const t = useT();
  const [a, setA] = useState(null);
  const [error, setError] = useState(null);
  useEffect(() => {
    q(neon.from('articles').select('*').eq('slug', params.slug).limit(1)).then((r) => setA(r[0] || false)).catch(setError);
  }, [params.slug]);
  if (error) return <div className="max-w-3xl mx-auto p-4"><ErrorBox error={error} /></div>;
  if (a === null) return <Loading />;
  if (a === false) return <Empty icon={BookOpen} title={t('academy.notFound')} />;
  return (
    <article className="max-w-3xl mx-auto px-4 pt-5">
      <PageHeader title="" back="/academy" />
      <div className="-mt-3">
        <span className="text-xs font-semibold uppercase tracking-wide text-leaf-600">{t('acat.' + a.category)}</span>
        <h1 className="t-h1 text-forest-900 mt-1">{a.title}</h1>
        <div className="text-sm text-muted mt-1">{date(a.updated_at)} · {t('academy.minutes', { n: a.read_minutes })}</div>
        {a.cover_url && !(a.body || '').trim().startsWith('![') && <Img src={a.cover_url} className="mt-4 w-full h-56 rounded-3xl" />}
        {a.summary && <p className="mt-4 text-lg text-ink/85">{a.summary}</p>}
        <Card className="p-5 sm:p-7 mt-5"><Markdown text={a.body} /></Card>
        <div className="mt-4 rounded-2xl bg-gold-100/70 border border-gold-400/40 p-3 text-xs text-ink/80 flex gap-2"><Info className="h-4 w-4 shrink-0 text-gold-600" />{t('academy.disclaimer')}</div>
      </div>
    </article>
  );
}
