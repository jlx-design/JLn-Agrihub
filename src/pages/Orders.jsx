import { useEffect, useMemo, useState } from 'react';
import { ClipboardList, MessageCircle, Phone, MapPin, CalendarDays, Info, Truck, Store, CheckCircle2 } from 'lucide-react';
import { useT } from '../lib/i18n';
import { useSession } from '../lib/session';
import { Link, navigate } from '../lib/router';
import { neon, q } from '../lib/neon';
import { money, num, date } from '../lib/format';
import { SELLER_MOVES, BUYER_MOVES, STATUSES } from '../lib/config';
import { Button, Card, Empty, ErrorBox, Field, Input, Loading, Modal, PageHeader, Select, StatusBadge, Textarea, useToast, cx, LinkButton } from '../components/ui';
import { OrderRow } from './FarmHub';
import { refreshCounts } from '../components/Layout';

export default function Orders() {
  const t = useT();
  const { user, isSeller } = useSession();
  const [items, setItems] = useState(null);
  const [filter, setFilter] = useState('active');
  const [error, setError] = useState(null);
  const load = async () => {
    setError(null);
    try { setItems(await q(neon.from('enquiries').select('*').eq('buyer_id', user.id).order('created_at', { ascending: false }).limit(200))); } catch (e) { setError(e); }
  };
  useEffect(() => { load(); }, []);
  const groups = useMemo(() => {
    const all = items || [];
    return {
      active: all.filter((o) => !['completed', 'cancelled', 'rejected'].includes(o.status)),
      done: all.filter((o) => ['completed', 'cancelled', 'rejected'].includes(o.status)),
    };
  }, [items]);
  return (
    <div className="max-w-3xl mx-auto px-4 pt-5">
      <PageHeader title={t('orders.title')} subtitle={t('orders.subtitle')} />
      {isSeller && <Link to="/farm/orders" className="block mb-4"><Card className="p-3 flex items-center gap-3 bg-leaf-50 border-leaf-200"><Store className="h-5 w-5 text-forest-700" /><span className="text-sm font-semibold text-forest-900 flex-1">{t('orders.sellerLink')}</span></Card></Link>}
      <ErrorBox error={error} onRetry={load} />
      {!items ? <Loading /> : (
        <>
          <div className="flex gap-2 mb-4">
            {[['active', t('orders.inProgress')], ['done', t('orders.closed')]].map(([k, label]) => (
              <button key={k} onClick={() => setFilter(k)} className={cx('h-9 px-4 rounded-full text-sm font-semibold border', filter === k ? 'bg-forest-800 text-cream border-forest-800' : 'bg-white border-line')}>{label} ({groups[k].length})</button>
            ))}
          </div>
          {groups[filter].length === 0 ? <Card><Empty icon={ClipboardList} title={t('orders.none')} text={t('orders.noneBuyer')} action={<LinkButton href="#/market">{t('home.explore')}</LinkButton>} /></Card>
            : <div className="space-y-3">{groups[filter].map((o) => <OrderRow key={o.id} o={o} />)}</div>}
        </>
      )}
    </div>
  );
}

const STEPS = ['pending', 'accepted', 'confirmed', 'processing', 'completed'];

export function OrderDetail({ params }) {
  const t = useT();
  const toast = useToast();
  const { user, isAdmin } = useSession();
  const [o, setO] = useState(null);
  const [events, setEvents] = useState([]);
  const [error, setError] = useState(null);
  const [act, setAct] = useState(null);
  const [edit, setEdit] = useState(false);

  const load = async () => {
    setError(null);
    try {
      const rows = await q(neon.from('enquiries').select('*').eq('id', params.id).limit(1));
      if (!rows[0]) { setO(false); return; }
      setO(rows[0]);
      setEvents(await q(neon.from('enquiry_events').select('*').eq('enquiry_id', params.id).order('created_at')));
      neon.from('notifications').update({ read_at: new Date().toISOString() }).is('read_at', null).eq('link', '/orders/' + params.id).then(refreshCounts);
    } catch (e) { setError(e); }
  };
  useEffect(() => { load(); }, [params.id]);

  if (error) return <div className="max-w-3xl mx-auto p-4"><ErrorBox error={error} onRetry={load} /></div>;
  if (o === null) return <Loading />;
  if (o === false) return <Empty icon={ClipboardList} title={t('order.notFound')} />;

  const amSeller = o.seller_user_id === user.id;
  const amBuyer = o.buyer_id === user.id;
  const moves = amSeller ? SELLER_MOVES[o.status] || [] : amBuyer ? BUYER_MOVES[o.status] || [] : [];
  const price = Number(o.agreed_price ?? o.unit_price);
  const other = amSeller ? o.buyer_id : o.seller_user_id;
  const stepIdx = STEPS.indexOf(['ready_for_collection', 'dispatched'].includes(o.status) ? 'processing' : o.status === 'negotiating' ? 'pending' : o.status);
  const closed = ['rejected', 'cancelled'].includes(o.status);

  return (
    <div className="max-w-3xl mx-auto px-4 pt-5">
      <PageHeader title={t('order.title', { ref: o.ref })} subtitle={date(o.created_at)} back={amSeller ? '/farm/orders' : '/orders'} action={<StatusBadge status={o.status} />} />

      {!closed && (
        <Card className="p-4 mb-4">
          <ol className="flex items-center gap-1" aria-label={t('order.progress')}>
            {STEPS.map((s, i) => (
              <li key={s} className="flex-1 flex flex-col items-center gap-1 text-center">
                <span className={cx('h-2 w-full rounded-full', i <= stepIdx ? 'bg-leaf-500' : 'bg-line')} />
                <span className={cx('text-[10px] sm:text-xs font-semibold', i <= stepIdx ? 'text-forest-900' : 'text-muted')}>{t('status.' + s)}</span>
              </li>
            ))}
          </ol>
        </Card>
      )}

      <div className="grid gap-4 md:grid-cols-[1.4fr_1fr]">
        <div className="space-y-4">
          <Card className="p-4">
            <Link to={o.product_id ? '/product/' + o.product_id : '#'} className="font-bold text-lg text-forest-900 hover:underline">{o.product_name}</Link>
            <dl className="mt-3 grid grid-cols-2 gap-3 text-sm">
              <div><dt className="text-muted text-xs">{t('order.quantity')}</dt><dd className="font-semibold">{num(o.quantity)} {o.unit}</dd></div>
              <div><dt className="text-muted text-xs">{t('order.listedPrice')}</dt><dd className="font-semibold">{money(o.unit_price)} / {o.unit}</dd></div>
              {o.agreed_price != null && <div><dt className="text-muted text-xs">{t('order.agreedPrice')}</dt><dd className="font-semibold text-leaf-600">{money(o.agreed_price)} / {o.unit}</dd></div>}
              <div><dt className="text-muted text-xs">{t('order.estTotal')}</dt><dd className="font-extrabold text-forest-900">{money(price * Number(o.quantity))}</dd></div>
            </dl>
            <div className="mt-3 rounded-xl bg-sand/60 p-3 text-xs text-muted flex gap-2"><Info className="h-4 w-4 shrink-0" />{t('order.notPaid')}</div>
          </Card>

          <Card className="p-4 space-y-2 text-sm">
            <h2 className="font-bold text-forest-900 mb-1">{t('order.delivery')}</h2>
            <div className="flex gap-2">{o.delivery_method === 'delivery' ? <Truck className="h-4 w-4 text-muted" /> : <Store className="h-4 w-4 text-muted" />}{t('delivery.' + o.delivery_method)}</div>
            {o.delivery_address && <div className="flex gap-2"><MapPin className="h-4 w-4 text-muted shrink-0" />{o.delivery_address}</div>}
            {(o.preferred_date || o.delivery_slot) && <div className="flex gap-2"><CalendarDays className="h-4 w-4 text-muted" />{[o.preferred_date && date(o.preferred_date), o.delivery_slot && t('slot.' + o.delivery_slot)].filter(Boolean).join(' · ')}</div>}
            {(amSeller || isAdmin) && <div className="flex gap-2"><Phone className="h-4 w-4 text-muted" /><a href={'tel:' + o.buyer_phone} className="font-semibold text-forest-800">{o.buyer_name} · {o.buyer_phone}</a></div>}
            {o.note && <div className="rounded-xl bg-leaf-50 p-3"><div className="text-xs text-muted">{t('order.buyerNote')}</div>{o.note}</div>}
            {o.seller_note && <div className="rounded-xl bg-gold-100/60 p-3"><div className="text-xs text-muted">{t('order.sellerNote')}</div>{o.seller_note}</div>}
          </Card>

          {(moves.length > 0 || (amBuyer && ['pending', 'negotiating'].includes(o.status))) && (
            <Card className="p-4">
              <h2 className="font-bold text-forest-900 mb-3">{t('order.actions')}</h2>
              <div className="flex flex-wrap gap-2">
                {moves.map((m) => (
                  <Button key={m} variant={['rejected', 'cancelled'].includes(m) ? 'outlineDanger' : m === 'negotiating' ? 'secondary' : 'primary'} onClick={() => setAct(m)}>{t('action.' + m)}</Button>
                ))}
                {amBuyer && ['pending', 'negotiating'].includes(o.status) && <Button variant="secondary" onClick={() => setEdit(true)}>{t('order.editRequest')}</Button>}
              </div>
              {amBuyer && o.status === 'pending' && <p className="text-xs text-muted mt-3">{t('order.waitingSeller')}</p>}
            </Card>
          )}
          {amBuyer && o.status === 'completed' && <ReviewBox o={o} />}
          {isAdmin && !amSeller && !amBuyer && <AdminStatus o={o} onDone={load} />}
        </div>

        <div className="space-y-4">
          {other && <Button variant="secondary" className="w-full" onClick={() => navigate('/messages/' + other + '?order=' + o.id)}><MessageCircle className="h-5 w-5" />{amSeller ? t('order.messageBuyer') : t('order.messageSeller')}</Button>}
          <Card className="p-4">
            <h2 className="font-bold text-forest-900 mb-3">{t('order.history')}</h2>
            <ol className="relative border-l-2 border-leaf-200 ml-2 space-y-4">
              {events.map((e) => (
                <li key={e.id} className="pl-4 relative">
                  <span className="absolute -left-[7px] top-1 h-3 w-3 rounded-full bg-leaf-500" />
                  <div className="text-sm font-semibold text-forest-900">{t('status.' + e.to_status)}</div>
                  <div className="text-xs text-muted">{t('order.by.' + (e.actor_role || 'buyer'))} · {new Date(e.created_at).toLocaleString()}</div>
                  {e.note && <div className="text-xs mt-1 text-ink/80">{e.note}</div>}
                </li>
              ))}
            </ol>
          </Card>
        </div>
      </div>
      {act && <ActionModal o={o} move={act} amSeller={amSeller} onClose={() => setAct(null)} onDone={() => { setAct(null); toast(t('order.updated')); load(); }} />}
      {edit && <EditRequest o={o} onClose={() => setEdit(false)} onDone={() => { setEdit(false); toast(t('common.saved')); load(); }} />}
    </div>
  );
}

function ActionModal({ o, move, amSeller, onClose, onDone }) {
  const t = useT();
  const [price, setPrice] = useState(o.agreed_price != null ? String(o.agreed_price) : String(o.unit_price));
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState(null);
  const withPrice = amSeller && ['accepted', 'negotiating'].includes(move);
  const save = async () => {
    setBusy(true); setErr(null);
    const patch = { status: move };
    if (withPrice) {
      if (!(Number(price) >= 0) || price === '') { setBusy(false); return setErr(t('val.price')); }
      patch.agreed_price = Number(price);
    }
    if (amSeller && note.trim()) patch.seller_note = note.trim();
    try { await q(neon.from('enquiries').update(patch).eq('id', o.id)); onDone(); } catch (e) { setErr(e); } finally { setBusy(false); }
  };
  return (
    <Modal open onClose={onClose} title={t('action.' + move)} footer={<><Button variant="secondary" onClick={onClose}>{t('common.cancel')}</Button><Button loading={busy} onClick={save} variant={['rejected', 'cancelled'].includes(move) ? 'danger' : 'primary'}>{t('common.confirm')}</Button></>}>
      <div className="space-y-4">
        <p className="text-sm text-ink/85">{t('actionHelp.' + move)}</p>
        {withPrice && <Field label={t('order.agreedPriceUnit', { unit: o.unit })} hint={t('order.agreedHint')}><Input type="number" min="0" step="0.01" value={price} onChange={(e) => setPrice(e.target.value)} /></Field>}
        {amSeller && <Field label={t('order.noteToBuyer')}><Textarea rows={3} maxLength={1000} value={note} onChange={(e) => setNote(e.target.value)} placeholder={t('order.notePh')} /></Field>}
        <ErrorBox error={err} />
      </div>
    </Modal>
  );
}

function EditRequest({ o, onClose, onDone }) {
  const t = useT();
  const [v, setV] = useState({ quantity: String(o.quantity), delivery_method: o.delivery_method, delivery_address: o.delivery_address || '', preferred_date: o.preferred_date || '', note: o.note || '' });
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState(null);
  const save = async () => {
    if (!(Number(v.quantity) > 0)) return setErr(t('val.quantity'));
    if (v.delivery_method === 'delivery' && v.delivery_address.trim().length < 5) return setErr(t('val.address'));
    setBusy(true); setErr(null);
    try {
      await q(neon.from('enquiries').update({ quantity: Number(v.quantity), delivery_method: v.delivery_method, delivery_address: v.delivery_address.trim() || null, preferred_date: v.preferred_date || null, note: v.note.trim() || null }).eq('id', o.id));
      onDone();
    } catch (e) { setErr(e); } finally { setBusy(false); }
  };
  return (
    <Modal open onClose={onClose} title={t('order.editRequest')} footer={<><Button variant="secondary" onClick={onClose}>{t('common.cancel')}</Button><Button loading={busy} onClick={save}>{t('common.save')}</Button></>}>
      <div className="space-y-3">
        <Field label={t('enquiry.quantity', { unit: o.unit })}><Input type="number" min="0" step="any" value={v.quantity} onChange={(e) => setV({ ...v, quantity: e.target.value })} /></Field>
        <Field label={t('enquiry.method')}><Select value={v.delivery_method} onChange={(e) => setV({ ...v, delivery_method: e.target.value })}><option value="pickup">{t('delivery.pickup')}</option><option value="delivery">{t('delivery.delivery')}</option></Select></Field>
        {v.delivery_method === 'delivery' && <Field label={t('form.address')}><Textarea rows={2} value={v.delivery_address} onChange={(e) => setV({ ...v, delivery_address: e.target.value })} /></Field>}
        <Field label={t('enquiry.date')}><Input type="date" value={v.preferred_date} onChange={(e) => setV({ ...v, preferred_date: e.target.value })} /></Field>
        <Field label={t('enquiry.note')}><Textarea rows={3} value={v.note} onChange={(e) => setV({ ...v, note: e.target.value })} /></Field>
        <ErrorBox error={err} />
      </div>
    </Modal>
  );
}

function AdminStatus({ o, onDone }) {
  const t = useT();
  const toast = useToast();
  const [s, setS] = useState(o.status);
  const [busy, setBusy] = useState(false);
  const save = async () => {
    setBusy(true);
    try { await q(neon.from('enquiries').update({ status: s }).eq('id', o.id)); toast(t('order.updated')); onDone(); } catch (e) { toast(t(e.message), 'error'); } finally { setBusy(false); }
  };
  return (
    <Card className="p-4 border-gold-400/50">
      <h2 className="font-bold text-forest-900 mb-2 flex items-center gap-2"><CheckCircle2 className="h-5 w-5 text-gold-500" />{t('admin.overrideStatus')}</h2>
      <div className="flex gap-2"><Select value={s} onChange={(e) => setS(e.target.value)}>{STATUSES.map((x) => <option key={x} value={x}>{t('status.' + x)}</option>)}</Select><Button loading={busy} onClick={save} disabled={s === o.status}>{t('common.save')}</Button></div>
      <p className="text-xs text-muted mt-2">{t('admin.overrideNote')}</p>
    </Card>
  );
}

function ReviewBox({ o }) {
  const t = useT();
  const toast = useToast();
  const [existing, setExisting] = useState(undefined);
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState('');
  const [busy, setBusy] = useState(false);
  useEffect(() => { q(neon.from('reviews').select('*').eq('enquiry_id', o.id).limit(1)).then((r) => setExisting(r[0] || null)).catch(() => setExisting(null)); }, [o.id]);
  if (existing === undefined) return null;
  if (existing) return <Card className="p-4"><h2 className="font-bold text-forest-900">{t('review.yours')}</h2><div className="mt-1 text-gold-500 text-lg">{'★'.repeat(existing.rating)}<span className="text-line">{'★'.repeat(5 - existing.rating)}</span></div>{existing.comment && <p className="text-sm mt-1">{existing.comment}</p>}</Card>;
  const save = async () => {
    if (!rating) return toast(t('review.pick'), 'error');
    setBusy(true);
    try { const r = await q(neon.from('reviews').insert({ enquiry_id: o.id, seller_id: o.seller_id, author_name: o.buyer_name, rating, comment: comment.trim() || null }).select('*')); setExisting(r[0]); toast(t('review.thanks')); } catch (e) { toast(t(e.message), 'error'); } finally { setBusy(false); }
  };
  return (
    <Card className="p-4">
      <h2 className="font-bold text-forest-900">{t('review.title')}</h2>
      <div className="flex gap-1 mt-2" role="radiogroup" aria-label={t('review.title')}>
        {[1, 2, 3, 4, 5].map((i) => <button key={i} type="button" role="radio" aria-checked={rating === i} onClick={() => setRating(i)} className={cx('text-3xl leading-none', i <= rating ? 'text-gold-400' : 'text-line')} aria-label={i + ' / 5'}>★</button>)}
      </div>
      <Textarea rows={2} className="mt-3" maxLength={1000} placeholder={t('review.placeholder')} value={comment} onChange={(e) => setComment(e.target.value)} />
      <Button className="mt-3" loading={busy} onClick={save}>{t('review.submit')}</Button>
    </Card>
  );
}
