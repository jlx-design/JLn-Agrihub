import { useMemo, useState } from 'react';
import { ShoppingCart, Trash2, Minus, Plus, Info, Store } from 'lucide-react';
import { useT } from '../lib/i18n';
import { useSession } from '../lib/session';
import { useCart } from '../lib/cart';
import { Link, navigate } from '../lib/router';
import { neon, q } from '../lib/neon';
import { money, num, phoneOk } from '../lib/format';
import { Button, Card, Empty, ErrorBox, Field, Img, Input, LinkButton, PageHeader, Select, Textarea, useToast } from '../components/ui';
import { catImage } from '../components/market';

export const SLOTS = ['morning', 'afternoon', 'evening'];

export default function Cart() {
  const t = useT();
  const toast = useToast();
  const { user, profile } = useSession();
  const { items, setQty, remove, clear } = useCart();
  const [step, setStep] = useState('cart');
  const [v, setV] = useState({ buyer_name: profile?.full_name || '', buyer_phone: profile?.phone || '', delivery_method: 'pickup', delivery_address: profile?.delivery_address || '', preferred_date: '', delivery_slot: '', note: '' });
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState(null);

  const groups = useMemo(() => {
    const m = new Map();
    for (const it of items) { const k = it.seller_id || 'x'; if (!m.has(k)) m.set(k, { name: it.seller_name, items: [] }); m.get(k).items.push(it); }
    return [...m.values()];
  }, [items]);
  const total = items.reduce((s, i) => s + i.price * i.quantity, 0);

  if (!items.length) return <div className="max-w-3xl mx-auto px-4 pt-5"><PageHeader title={t('cart.title')} /><Card><Empty icon={ShoppingCart} title={t('cart.empty')} text={t('cart.emptyText')} action={<LinkButton href="#/market">{t('home.explore')}</LinkButton>} /></Card></div>;

  const send = async (e) => {
    e.preventDefault();
    if (!user) return navigate('/signin?next=' + encodeURIComponent('/cart'));
    if (!profile) return navigate('/welcome?next=' + encodeURIComponent('/cart'));
    if (v.buyer_name.trim().length < 2) return setErr(t('val.name'));
    if (!phoneOk(v.buyer_phone)) return setErr(t('val.phone'));
    if (v.delivery_method === 'delivery' && v.delivery_address.trim().length < 5) return setErr(t('val.address'));
    for (const i of items) if (!(i.quantity >= i.min_order)) return setErr(t('val.minOrder', { n: num(i.min_order), unit: i.unit }) + ' — ' + i.name);
    setBusy(true); setErr(null);
    const done = []; const failed = [];
    for (const i of items) {
      try {
        await q(neon.from('enquiries').insert({
          product_id: i.id, seller_id: i.seller_id, seller_user_id: i.seller_user_id || 'x', product_name: i.name, unit: i.unit, unit_price: i.price,
          quantity: i.quantity, buyer_name: v.buyer_name.trim(), buyer_phone: v.buyer_phone.trim(), delivery_method: v.delivery_method,
          delivery_address: v.delivery_address.trim() || null, preferred_date: v.preferred_date || null, delivery_slot: v.delivery_slot || null, note: v.note.trim() || null,
        }));
        done.push(i.id);
      } catch (e2) { failed.push(i.name + ': ' + t(e2.message)); }
    }
    clear(done);
    setBusy(false);
    if (failed.length) setErr(failed.join('\n'));
    if (done.length) { toast(t('cart.sent', { n: done.length })); if (!failed.length) navigate('/orders'); }
  };

  return (
    <div className="max-w-3xl mx-auto px-4 pt-5">
      <PageHeader title={t('cart.title')} subtitle={t('cart.subtitle')} />
      {step === 'cart' ? (
        <div className="space-y-4">
          {groups.map((g) => (
            <Card key={g.name} className="p-4">
              <div className="flex items-center gap-2 mb-2 text-sm font-bold text-forest-900"><Store className="h-4 w-4 text-leaf-600" />{g.name || t('cart.seller')}</div>
              <ul className="divide-y divide-line/70">
                {g.items.map((i) => (
                  <li key={i.id} className="py-3 flex gap-3">
                    <Link to={'/product/' + i.id} className="shrink-0"><Img src={i.image || catImage(i.category)} className="h-16 w-16 rounded-xl" /></Link>
                    <div className="flex-1 min-w-0">
                      <div className="font-semibold text-forest-900 truncate">{i.name}</div>
                      <div className="text-xs text-muted">{money(i.price)} / {i.unit}</div>
                      <div className="mt-2 flex items-center gap-2">
                        <button className="h-8 w-8 rounded-full border border-line flex items-center justify-center" onClick={() => setQty(i.id, Math.max(i.min_order, i.quantity - 1))} aria-label={t('cart.less')}><Minus className="h-4 w-4" /></button>
                        <input type="number" min={i.min_order} step="any" value={i.quantity} onChange={(e) => setQty(i.id, Number(e.target.value))} className="w-16 h-8 rounded-lg border border-line text-center text-sm" aria-label={t('order.quantity')} />
                        <button className="h-8 w-8 rounded-full border border-line flex items-center justify-center" onClick={() => setQty(i.id, i.max != null ? Math.min(i.max, i.quantity + 1) : i.quantity + 1)} aria-label={t('cart.more')}><Plus className="h-4 w-4" /></button>
                        <span className="text-xs text-muted">{i.unit}</span>
                      </div>
                    </div>
                    <div className="text-right"><div className="font-bold text-forest-900">{money(i.price * i.quantity)}</div><button onClick={() => remove(i.id)} className="mt-2 text-muted hover:text-red-600" aria-label={t('common.remove')}><Trash2 className="h-4 w-4" /></button></div>
                  </li>
                ))}
              </ul>
            </Card>
          ))}
          <Card className="p-4">
            <div className="flex justify-between font-bold text-forest-900"><span>{t('order.estTotal')}</span><span>{money(total)}</span></div>
            <p className="text-xs text-muted mt-2 flex gap-1.5"><Info className="h-4 w-4 shrink-0" />{t('cart.note')}</p>
            <Button size="lg" className="w-full mt-4" onClick={() => (user ? setStep('details') : navigate('/signin?next=' + encodeURIComponent('/cart')))}>{t('cart.continue')}</Button>
          </Card>
        </div>
      ) : (
        <form onSubmit={send} className="space-y-4" noValidate>
          <Card className="p-4 space-y-3">
            <div className="grid sm:grid-cols-2 gap-3">
              <Field label={t('form.yourName')} required><Input value={v.buyer_name} onChange={(e) => setV({ ...v, buyer_name: e.target.value })} /></Field>
              <Field label={t('form.phone')} required><Input type="tel" value={v.buyer_phone} onChange={(e) => setV({ ...v, buyer_phone: e.target.value })} /></Field>
            </div>
            <Field label={t('enquiry.method')}><Select value={v.delivery_method} onChange={(e) => setV({ ...v, delivery_method: e.target.value })}><option value="pickup">{t('delivery.pickup')}</option><option value="delivery">{t('delivery.delivery')}</option></Select></Field>
            {v.delivery_method === 'delivery' && <Field label={t('form.address')} required><Textarea rows={2} value={v.delivery_address} onChange={(e) => setV({ ...v, delivery_address: e.target.value })} /></Field>}
            <div className="grid grid-cols-2 gap-3">
              <Field label={t('enquiry.date')}><Input type="date" min={new Date().toISOString().slice(0, 10)} value={v.preferred_date} onChange={(e) => setV({ ...v, preferred_date: e.target.value })} /></Field>
              <Field label={t('enquiry.slot')}><Select value={v.delivery_slot} onChange={(e) => setV({ ...v, delivery_slot: e.target.value })}><option value="">—</option>{SLOTS.map((s) => <option key={s} value={s}>{t('slot.' + s)}</option>)}</Select></Field>
            </div>
            <Field label={t('enquiry.note')}><Textarea rows={2} value={v.note} onChange={(e) => setV({ ...v, note: e.target.value })} /></Field>
          </Card>
          <ErrorBox error={err} />
          <div className="flex gap-2"><Button variant="secondary" size="lg" onClick={() => setStep('cart')}>{t('common.back')}</Button><Button type="submit" size="lg" className="flex-1" loading={busy}>{t('cart.send', { n: items.length })}</Button></div>
          <p className="text-xs text-muted">{t('product.noPaymentNote')}</p>
        </form>
      )}
    </div>
  );
}
