import { useEffect, useState } from 'react';
import { MapPin, MessageCircle, ShoppingBag, Pencil, Package, Info, Store, Phone } from 'lucide-react';
import { useT } from '../lib/i18n';
import { useSession } from '../lib/session';
import { Link, navigate } from '../lib/router';
import { neon, q } from '../lib/neon';
import { money, num, phoneOk, date } from '../lib/format';
import { Avatar, Badge, Button, Card, Empty, ErrorBox, Field, Img, Input, Loading, Modal, PageHeader, Select, Textarea, Verified, useToast, cx } from '../components/ui';
import { FavButton, ProductGrid, PRODUCT_SELECT, AddToCart, catImage, Stars } from '../components/market';
import { SLOTS } from './Cart';

export default function ProductPage({ params }) {
  const t = useT();
  const { user, profile } = useSession();
  const [p, setP] = useState(null);
  const [related, setRelated] = useState([]);
  const [error, setError] = useState(null);
  const [img, setImg] = useState(0);
  const [ask, setAsk] = useState(false);

  const load = async () => {
    setError(null);
    try {
      const rows = await q(neon.from('products').select('*, seller:sellers(*)').eq('id', params.id).limit(1));
      if (!rows[0]) { setP(false); return; }
      setP(rows[0]); setImg(0);
      const rel = await q(neon.from('products').select(PRODUCT_SELECT).eq('category', rows[0].category).eq('moderation', 'approved').eq('status', 'active').neq('id', rows[0].id).limit(4));
      setRelated(rel);
    } catch (e) { setError(e); }
  };
  useEffect(() => { setP(null); load(); }, [params.id]);

  if (error) return <div className="max-w-3xl mx-auto p-4"><ErrorBox error={error} onRetry={load} /></div>;
  if (p === null) return <Loading />;
  if (p === false) return <Empty icon={Package} title={t('product.notFound')} text={t('product.notFoundText')} action={<Button onClick={() => navigate('/market')}>{t('nav.marketplace')}</Button>} />;

  const s = p.seller;
  const mine = user && p.user_id === user.id;
  const available = p.status === 'active' && p.moderation === 'approved' && (p.kind === 'service' || Number(p.quantity_available) > 0);
  const imgs = p.images?.length ? p.images : [catImage(p.category)];
  const goAuth = () => navigate('/signin?next=' + encodeURIComponent('/product/' + p.id));

  return (
    <div className="max-w-6xl mx-auto px-4 pt-4">
      <PageHeader title="" back="/market" action={<FavButton id={p.id} className="border border-line" />} />
      <div className="grid gap-6 lg:grid-cols-2 -mt-3">
        <div>
          <div className="relative rounded-3xl overflow-hidden bg-white border border-line/60 aspect-square sm:aspect-[4/3]">
            <Img src={imgs[img]} alt={p.name} className="h-full w-full" />
            {p.moderation === 'hidden' && <span className="absolute left-3 top-3"><Badge tone="red">{t('product.hidden')}</Badge></span>}
          </div>
          {imgs.length > 1 && (
            <div className="mt-3 flex gap-2 overflow-x-auto no-scrollbar">
              {imgs.map((src, i) => (
                <button key={i} onClick={() => setImg(i)} aria-label={t('product.photo', { n: i + 1 })} className={cx('h-16 w-16 shrink-0 rounded-xl overflow-hidden border-2', i === img ? 'border-leaf-500' : 'border-transparent')}>
                  <Img src={src} className="h-full w-full" />
                </button>
              ))}
            </div>
          )}
        </div>

        <div>
          <div className="flex flex-wrap gap-2 mb-2">
            <Badge tone="green">{t('cat.' + p.category)}</Badge>
            {p.kind === 'service' && <Badge tone="gold">{t('product.service')}</Badge>}
            {!available && <Badge tone="gray">{p.status === 'paused' ? t('listing.paused') : t('product.soldOut')}</Badge>}
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-forest-900 tracking-tight">{p.name}</h1>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-3xl font-extrabold text-forest-800">{money(p.price)}</span>
            <span className="text-muted">/ {p.unit}</span>
          </div>
          <div className="mt-4 grid grid-cols-2 gap-2 text-sm">
            {p.kind === 'product' && <Card className="p-3"><div className="text-muted text-xs">{t('product.quantity')}</div><div className="font-bold text-forest-900">{num(p.quantity_available)} {p.unit}</div></Card>}
            <Card className="p-3"><div className="text-muted text-xs">{t('product.minOrder')}</div><div className="font-bold text-forest-900">{num(p.min_order)} {p.unit}</div></Card>
            <Card className="p-3"><div className="text-muted text-xs">{t('product.location')}</div><div className="font-bold text-forest-900 flex items-center gap-1"><MapPin className="h-4 w-4" />{p.region}</div></Card>
            <Card className="p-3"><div className="text-muted text-xs">{t('product.listed')}</div><div className="font-bold text-forest-900">{date(p.created_at)}</div></Card>
          </div>

          {p.description && <div className="mt-5"><h2 className="font-bold text-forest-900 mb-1">{t('product.description')}</h2><p className="text-ink/85 whitespace-pre-line leading-relaxed">{p.description}</p></div>}

          <div className="mt-6 grid sm:grid-cols-3 gap-2">
            {mine ? (
              <Button size="lg" className="flex-1" onClick={() => navigate('/farm/listings/' + p.id + '/edit')}><Pencil className="h-5 w-5" />{t('listing.edit')}</Button>
            ) : (
              <>
                {available && <AddToCart p={p} label={t('cart.add')} className="flex-1" />}
                <Button size="lg" variant={available ? 'secondary' : 'primary'} className="flex-1" disabled={!available} onClick={() => (user ? (profile ? setAsk(true) : navigate('/welcome')) : goAuth())}><ShoppingBag className="h-5 w-5" />{t('product.request')}</Button>
                <Button size="lg" variant="secondary" className="flex-1" onClick={() => (user ? navigate('/messages/' + s.user_id) : goAuth())}><MessageCircle className="h-5 w-5" />{t('product.contact')}</Button>
              </>
            )}
          </div>
          <p className="mt-3 text-xs text-muted flex gap-1.5"><Info className="h-4 w-4 shrink-0" />{t('product.noPaymentNote')}</p>

          {s && (
            <Link to={'/seller/' + s.id} className="block mt-6">
              <Card className="p-4 flex items-center gap-3 hover:bg-leaf-50 transition">
                <Avatar src={s.photo_url} name={s.name} size={52} />
                <div className="min-w-0 flex-1">
                  <div className="font-bold text-forest-900 flex items-center gap-2"><span className="truncate">{s.name}</span><Verified status={s.verification_status} compact /></div>
                  <div className="text-xs text-muted">{t('role.' + (s.seller_type === 'supplier' ? 'supplier' : 'farmer'))} · {s.location_label || s.region}</div>
                  {s.review_count > 0 && <Stars value={s.rating} count={s.review_count} size={12} />}
                  {s.verification_status !== 'verified' && <div className="text-[11px] text-muted mt-0.5">{t('seller.notVerifiedYet')}</div>}
                </div>
                <Store className="h-5 w-5 text-muted" />
              </Card>
            </Link>
          )}
          {s?.contact_phone && <a href={'tel:' + s.contact_phone} className="mt-2 inline-flex items-center gap-2 text-sm font-semibold text-forest-800"><Phone className="h-4 w-4" />{s.contact_phone}</a>}
        </div>
      </div>

      {related.length > 0 && (
        <section className="mt-10">
          <h2 className="text-xl font-extrabold text-forest-900 mb-4">{t('product.related')}</h2>
          <ProductGrid items={related} />
        </section>
      )}

      {ask && <EnquiryForm product={p} onClose={() => setAsk(false)} />}
    </div>
  );
}

function EnquiryForm({ product, onClose }) {
  const t = useT();
  const toast = useToast();
  const { profile } = useSession();
  const [v, setV] = useState({
    quantity: String(product.min_order || 1), buyer_name: profile?.full_name || '', buyer_phone: profile?.phone || '',
    delivery_method: 'pickup', delivery_address: profile?.delivery_address || '', preferred_date: '', delivery_slot: '', note: '',
  });
  const [errs, setErrs] = useState({});
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState(null);
  const set = (k) => (e) => setV({ ...v, [k]: e.target.value });
  const qty = Number(v.quantity);

  const submit = async (e) => {
    e.preventDefault();
    const x = {};
    if (!(qty > 0)) x.quantity = t('val.quantity');
    else if (qty < Number(product.min_order)) x.quantity = t('val.minOrder', { n: num(product.min_order), unit: product.unit });
    else if (product.kind === 'product' && qty > Number(product.quantity_available)) x.quantity = t('val.maxQty', { n: num(product.quantity_available), unit: product.unit });
    if (v.buyer_name.trim().length < 2) x.buyer_name = t('val.name');
    if (!phoneOk(v.buyer_phone)) x.buyer_phone = t('val.phone');
    if (v.delivery_method === 'delivery' && v.delivery_address.trim().length < 5) x.delivery_address = t('val.address');
    setErrs(x);
    if (Object.keys(x).length) return;
    setBusy(true); setErr(null);
    try {
      const [row] = await q(neon.from('enquiries').insert({
        product_id: product.id, seller_id: product.seller_id, seller_user_id: product.user_id,
        product_name: product.name, unit: product.unit, unit_price: product.price,
        quantity: qty, buyer_name: v.buyer_name.trim(), buyer_phone: v.buyer_phone.trim(), delivery_method: v.delivery_method,
        delivery_address: v.delivery_address.trim() || null, preferred_date: v.preferred_date || null, delivery_slot: v.delivery_slot || null, note: v.note.trim() || null,
      }).select('id'));
      toast(t('enquiry.sent'));
      navigate('/orders/' + row.id);
    } catch (e2) { setErr(e2); } finally { setBusy(false); }
  };

  return (
    <Modal open onClose={onClose} title={t('enquiry.title')}
      footer={<><Button variant="secondary" onClick={onClose}>{t('common.cancel')}</Button><Button type="submit" form="enq" loading={busy}>{t('enquiry.send')}</Button></>}>
      <form id="enq" onSubmit={submit} className="space-y-4" noValidate>
        <div className="rounded-2xl bg-leaf-50 border border-leaf-200 p-3 flex gap-3 items-center">
          <Img src={product.images?.[0]} className="h-14 w-14 rounded-xl" />
          <div className="min-w-0"><div className="font-bold text-forest-900 truncate">{product.name}</div><div className="text-sm text-muted">{money(product.price)} / {product.unit}</div></div>
        </div>
        <Field label={t('enquiry.quantity', { unit: product.unit })} error={errs.quantity} required>
          <Input type="number" inputMode="decimal" min={product.min_order} step="any" value={v.quantity} onChange={set('quantity')} />
        </Field>
        {qty > 0 && <div className="text-sm text-muted -mt-2">{t('enquiry.estimate')}: <strong className="text-forest-900">{money(qty * Number(product.price))}</strong> <span className="text-xs">({t('enquiry.estimateNote')})</span></div>}
        <div className="grid sm:grid-cols-2 gap-3">
          <Field label={t('form.yourName')} error={errs.buyer_name} required><Input value={v.buyer_name} onChange={set('buyer_name')} autoComplete="name" /></Field>
          <Field label={t('form.phone')} error={errs.buyer_phone} required><Input type="tel" value={v.buyer_phone} onChange={set('buyer_phone')} autoComplete="tel" placeholder="024 000 0000" /></Field>
        </div>
        <Field label={t('enquiry.method')}>
          <Select value={v.delivery_method} onChange={set('delivery_method')}>
            <option value="pickup">{t('delivery.pickup')}</option>
            <option value="delivery">{t('delivery.delivery')}</option>
          </Select>
        </Field>
        {v.delivery_method === 'delivery' && <Field label={t('form.address')} error={errs.delivery_address} required><Textarea rows={2} value={v.delivery_address} onChange={set('delivery_address')} /></Field>}
        <div className="grid grid-cols-2 gap-3">
          <Field label={t('enquiry.date')}><Input type="date" min={new Date().toISOString().slice(0, 10)} value={v.preferred_date} onChange={set('preferred_date')} /></Field>
          <Field label={t('enquiry.slot')}><Select value={v.delivery_slot} onChange={set('delivery_slot')}><option value="">—</option>{SLOTS.map((x) => <option key={x} value={x}>{t('slot.' + x)}</option>)}</Select></Field>
        </div>
        <Field label={t('enquiry.note')} hint={t('enquiry.noteHint')}><Textarea rows={3} maxLength={1000} value={v.note} onChange={set('note')} /></Field>
        <ErrorBox error={err} />
        <p className="text-xs text-muted">{t('product.noPaymentNote')}</p>
      </form>
    </Modal>
  );
}
