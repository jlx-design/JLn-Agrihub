import { useEffect, useMemo, useRef, useState } from 'react';
import { MessageCircle, Send, ChevronLeft, ClipboardList } from 'lucide-react';
import { useT } from '../lib/i18n';
import { useSession } from '../lib/session';
import { Link, navigate } from '../lib/router';
import { neon, q } from '../lib/neon';
import { timeAgo } from '../lib/format';
import { Avatar, Card, Empty, ErrorBox, Loading, cx, useToast } from '../components/ui';
import { refreshCounts } from '../components/Layout';

const nameCache = new Map();
async function loadNames(ids) {
  const need = ids.filter((id) => !nameCache.has(id));
  if (need.length) {
    const rows = await q(neon.from('public_profiles').select('id,full_name,avatar_url,role').in('id', need));
    rows.forEach((r) => nameCache.set(r.id, r));
    need.forEach((id) => !nameCache.has(id) && nameCache.set(id, { id, full_name: '—' }));
  }
  return Object.fromEntries(ids.map((id) => [id, nameCache.get(id)]));
}

export default function Messages({ params, query }) {
  const t = useT();
  const { user } = useSession();
  const [convos, setConvos] = useState(null);
  const [error, setError] = useState(null);
  const other = params.userId;

  const load = async () => {
    try {
      const rows = await q(neon.from('messages').select('id,sender_id,recipient_id,body,read_at,created_at').or(`sender_id.eq.${user.id},recipient_id.eq.${user.id}`).order('created_at', { ascending: false }).limit(400));
      const map = new Map();
      for (const m of rows) {
        const o = m.sender_id === user.id ? m.recipient_id : m.sender_id;
        if (!map.has(o)) map.set(o, { other: o, last: m, unread: 0 });
        if (m.recipient_id === user.id && !m.read_at) map.get(o).unread++;
      }
      const list = [...map.values()];
      const names = await loadNames(list.map((c) => c.other));
      setConvos(list.map((c) => ({ ...c, person: names[c.other] })));
    } catch (e) { setError(e); }
  };
  useEffect(() => {
    load();
    const id = setInterval(() => !document.hidden && load(), 20000);
    return () => clearInterval(id);
  }, []);

  return (
    <div className="max-w-5xl mx-auto px-4 pt-5">
      <div className={cx('grid gap-4 md:grid-cols-[320px_1fr]', other ? '' : '')}>
        <div className={cx(other && 'hidden md:block')}>
          <h1 className="text-2xl font-extrabold text-forest-900 mb-4">{t('messages.title')}</h1>
          <ErrorBox error={error} onRetry={load} />
          {!convos ? <Loading /> : convos.length === 0 ? (
            <Card><Empty icon={MessageCircle} title={t('messages.none')} text={t('messages.noneText')} /></Card>
          ) : (
            <Card className="divide-y divide-line/70 overflow-hidden">
              {convos.map((c) => (
                <Link key={c.other} to={'/messages/' + c.other} className={cx('flex items-center gap-3 p-3 hover:bg-leaf-50', other === c.other && 'bg-leaf-50')}>
                  <Avatar src={c.person?.avatar_url} name={c.person?.full_name} size={44} />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2"><span className="font-semibold text-forest-900 truncate flex-1">{c.person?.full_name}</span><span className="text-[11px] text-muted shrink-0">{timeAgo(c.last.created_at)}</span></div>
                    <div className={cx('text-sm truncate', c.unread ? 'text-forest-900 font-semibold' : 'text-muted')}>{c.last.sender_id === user.id ? t('messages.you') + ': ' : ''}{c.last.body}</div>
                  </div>
                  {c.unread > 0 && <span className="h-5 min-w-5 px-1 rounded-full bg-gold-400 text-[11px] font-bold flex items-center justify-center">{c.unread}</span>}
                </Link>
              ))}
            </Card>
          )}
        </div>
        <div className={cx(!other && 'hidden md:block')}>
          {other ? <Thread other={other} orderId={query.order} onActivity={load} /> : (
            <Card className="h-full min-h-80 flex items-center justify-center"><Empty icon={MessageCircle} title={t('messages.pick')} /></Card>
          )}
        </div>
      </div>
    </div>
  );
}

function Thread({ other, orderId, onActivity }) {
  const t = useT();
  const toast = useToast();
  const { user } = useSession();
  const [msgs, setMsgs] = useState(null);
  const [person, setPerson] = useState(null);
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const end = useRef();

  const load = async () => {
    try {
      const rows = await q(neon.from('messages').select('*').or(`and(sender_id.eq.${user.id},recipient_id.eq.${other}),and(sender_id.eq.${other},recipient_id.eq.${user.id})`).order('created_at').limit(500));
      setMsgs(rows);
      if (rows.some((m) => m.recipient_id === user.id && !m.read_at)) {
        await neon.from('messages').update({ read_at: new Date().toISOString() }).eq('recipient_id', user.id).eq('sender_id', other).is('read_at', null);
        await neon.from('notifications').update({ read_at: new Date().toISOString() }).eq('kind', 'message').is('read_at', null).eq('link', '/messages/' + other);
        refreshCounts(); onActivity?.();
      }
    } catch (e) { setError(e); }
  };
  useEffect(() => {
    setMsgs(null); setError(null);
    loadNames([other]).then((n) => setPerson(n[other])).catch(() => {});
    load();
    const id = setInterval(() => !document.hidden && load(), 8000);
    return () => clearInterval(id);
  }, [other]);
  useEffect(() => { end.current?.scrollIntoView({ block: 'end' }); }, [msgs?.length]);

  const send = async (e) => {
    e.preventDefault();
    const body = text.trim();
    if (!body) return;
    setBusy(true);
    try {
      await q(neon.from('messages').insert({ recipient_id: other, body, enquiry_id: orderId || null }));
      setText(''); load(); onActivity?.();
    } catch (e2) { toast(t(e2.message), 'error'); } finally { setBusy(false); }
  };

  const groups = useMemo(() => {
    const out = [];
    for (const m of msgs || []) {
      const day = new Date(m.created_at).toDateString();
      if (!out.length || out[out.length - 1].day !== day) out.push({ day, items: [] });
      out[out.length - 1].items.push(m);
    }
    return out;
  }, [msgs]);

  return (
    <Card className="flex flex-col h-[calc(100dvh-11rem)] lg:h-[calc(100dvh-8rem)] overflow-hidden">
      <div className="flex items-center gap-3 p-3 border-b border-line/70">
        <button onClick={() => navigate('/messages')} className="md:hidden h-9 w-9 rounded-full hover:bg-sand flex items-center justify-center" aria-label={t('common.back')}><ChevronLeft className="h-5 w-5" /></button>
        <Avatar src={person?.avatar_url} name={person?.full_name} size={40} />
        <div className="min-w-0"><div className="font-bold text-forest-900 truncate">{person?.full_name || '…'}</div>{person?.role && <div className="text-xs text-muted">{t('role.' + person.role)}</div>}</div>
      </div>
      {orderId && <Link to={'/orders/' + orderId} className="mx-3 mt-3 rounded-xl bg-leaf-50 border border-leaf-200 p-2.5 text-sm font-semibold text-forest-800 flex items-center gap-2"><ClipboardList className="h-4 w-4" />{t('messages.aboutOrder')}</Link>}
      <div className="flex-1 overflow-y-auto p-3 space-y-3 bg-cream/50">
        <ErrorBox error={error} />
        {!msgs ? <Loading /> : msgs.length === 0 ? <p className="text-center text-sm text-muted py-10">{t('messages.start')}</p> : groups.map((g) => (
          <div key={g.day} className="space-y-1.5">
            <div className="text-center text-[11px] text-muted my-2">{new Date(g.day).toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'short' })}</div>
            {g.items.map((m) => {
              const mine = m.sender_id === user.id;
              return (
                <div key={m.id} className={cx('flex', mine ? 'justify-end' : 'justify-start')}>
                  <div className={cx('max-w-[80%] rounded-2xl px-3.5 py-2 text-[15px] whitespace-pre-wrap break-words', mine ? 'bg-forest-800 text-cream rounded-br-md' : 'bg-white border border-line rounded-bl-md')}>
                    {m.body}
                    <div className={cx('text-[10px] mt-0.5 text-right', mine ? 'text-cream/60' : 'text-muted')}>{new Date(m.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}{mine && m.read_at ? ' · ' + t('messages.seen') : ''}</div>
                  </div>
                </div>
              );
            })}
          </div>
        ))}
        <div ref={end} />
      </div>
      <form onSubmit={send} className="p-2.5 border-t border-line/70 flex gap-2 bg-white">
        <textarea value={text} onChange={(e) => setText(e.target.value)} rows={1} maxLength={2000} placeholder={t('messages.placeholder')} aria-label={t('messages.placeholder')}
          onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey && window.innerWidth > 768) { e.preventDefault(); send(e); } }}
          className="flex-1 resize-none rounded-2xl border border-line bg-cream/60 px-3.5 py-2.5 text-[15px] outline-none focus:ring-2 focus:ring-leaf-200 max-h-32" />
        <button disabled={busy || !text.trim()} className="h-11 w-11 shrink-0 rounded-full bg-forest-800 text-cream flex items-center justify-center disabled:opacity-40" aria-label={t('messages.send')}><Send className="h-5 w-5" /></button>
      </form>
    </Card>
  );
}
