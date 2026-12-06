import { useEffect, useState } from 'react';
import { useT } from '../lib/i18n';
import { useSession } from '../lib/session';
import { navigate } from '../lib/router';
import { neon, q } from '../lib/neon';
import { UNITS } from '../lib/config';
import { Button, Card, ErrorBox, Field, Input, Loading, PageHeader, Select, Textarea, useToast } from '../components/ui';
import { ImagesPicker, RegionSelect } from '../components/forms';
import { useCategories } from '../components/market';

export default function ListingForm({ params }) {
  const t = useT();
  const toast = useToast();
  const { seller, profile } = useSession();
  const cats = useCategories();
  const editing = !!params.id;
  const [v, setV] = useState(null);
  const [errs, setErrs] = useState({});
  const [err, setErr] = useState(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!editing) {
      setV({ kind: seller?.seller_type === 'supplier' ? 'product' : 'product', name: '', description: '', category: '', price: '', unit: 'kg', min_order: '1', quantity_available: '', region: seller?.region || '', images: [], status: 'active' });
      return;
    }
    q(neon.from('products').select('*').eq('id', params.id).limit(1)).then((rows) => {
      if (!rows[0]) { setErr('listing.notFound'); setV(false); return; }
      const p = rows[0];
      setV({ ...p, price: String(p.price), min_order: String(p.min_order), quantity_available: String(p.quantity_available), description: p.description || '' });
    }).catch((e) => { setErr(e); setV(false); });
  }, [params.id]);

  if (!editing && profile?.role !== 'admin' && seller?.verification_status !== 'verified') {
    return <div className="max-w-2xl mx-auto p-4"><Card className="p-6 text-center"><h1 className="t-h2 text-forest-900">{t('verify.gateTitle')}</h1><p className="text-muted mt-2">{t('verify.gateText')}</p><Button className="mt-4" onClick={() => navigate('/farm')}>{t('verify.backToFarm')}</Button></Card></div>;
  }
  if (v === null) return <Loading />;
  if (v === false) return <div className="max-w-2xl mx-auto p-4"><ErrorBox error={err} /></div>;
  const set = (k) => (e) => setV({ ...v, [k]: e.target.value });
  const service = v.kind === 'service';
  const catOptions = cats.filter((c) => (service ? c.kind === 'service' : c.kind === 'product'));

  const submit = async (e) => {
    e.preventDefault();
    const x = {};
    if (v.name.trim().length < 2) x.name = t('val.listingName');
    if (!v.category) x.category = t('val.category');
    if (!(Number(v.price) >= 0) || v.price === '') x.price = t('val.price');
    if (!v.unit.trim()) x.unit = t('val.required');
    if (!(Number(v.min_order) > 0)) x.min_order = t('val.quantity');
    if (!service && (!(Number(v.quantity_available) >= 0) || v.quantity_available === '')) x.quantity_available = t('val.quantity');
    setErrs(x);
    if (Object.keys(x).length) { window.scrollTo({ top: 0, behavior: 'smooth' }); return; }
    setBusy(true); setErr(null);
    const payload = {
      seller_id: seller.id, kind: v.kind, name: v.name.trim(), description: v.description.trim() || null, category: v.category,
      price: Number(v.price), unit: v.unit.trim(), min_order: Number(v.min_order), quantity_available: service ? 0 : Number(v.quantity_available),
      region: v.region || seller.region, images: v.images,
      status: v.status === 'paused' ? 'paused' : (service || Number(v.quantity_available) > 0 ? 'active' : 'sold_out'),
    };
    try {
      let id = params.id;
      if (editing) await q(neon.from('products').update(payload).eq('id', id));
      else id = (await q(neon.from('products').insert(payload).select('id')))[0].id;
      toast(editing ? t('listing.updated') : t('listing.published'));
      navigate('/product/' + id, { replace: true });
    } catch (e2) { setErr(e2); } finally { setBusy(false); }
  };

  return (
    <div className="max-w-2xl mx-auto px-4 pt-5">
      <PageHeader title={editing ? t('listing.edit') : t('listing.add')} subtitle={t('listing.formHint')} back="/farm/listings" />
      <form onSubmit={submit} className="space-y-4" noValidate>
        <Card className="p-4 space-y-4">
          <Field label={t('listing.type')}>
            <div className="grid grid-cols-2 gap-2">
              {['product', 'service'].map((k) => (
                <button key={k} type="button" onClick={() => setV({ ...v, kind: k, category: '' })} aria-pressed={v.kind === k}
                  className={'h-11 rounded-xl border-2 font-semibold ' + (v.kind === k ? 'border-leaf-500 bg-leaf-50 text-forest-900' : 'border-line bg-white text-muted')}>{t('listing.kind.' + k)}</button>
              ))}
            </div>
          </Field>
          <Field label={t('listing.photos')} hint={t('listing.photosHint')}><ImagesPicker value={v.images} onChange={(images) => setV({ ...v, images })} /></Field>
          <Field label={t('listing.name')} error={errs.name} required><Input value={v.name} onChange={set('name')} maxLength={120} placeholder={service ? t('listing.namePhService') : t('listing.namePh')} /></Field>
          <Field label={t('filter.category')} error={errs.category} required>
            <Select value={v.category} onChange={set('category')}><option value="">{t('form.choose')}</option>{catOptions.map((c) => <option key={c.id} value={c.id}>{t('cat.' + c.id)}</option>)}</Select>
          </Field>
          <Field label={t('product.description')} hint={t('listing.descHint')}><Textarea rows={5} maxLength={4000} value={v.description} onChange={set('description')} /></Field>
        </Card>
        <Card className="p-4 space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <Field label={t('listing.price')} error={errs.price} required><Input type="number" inputMode="decimal" min="0" step="0.01" value={v.price} onChange={set('price')} /></Field>
            <Field label={t('listing.unit')} error={errs.unit} required>
              <Input list="units" value={v.unit} onChange={set('unit')} maxLength={30} />
              <datalist id="units">{UNITS.map((u) => <option key={u} value={u} />)}</datalist>
            </Field>
          </div>
          <div className="grid grid-cols-2 gap-3">
            {!service && <Field label={t('listing.qty')} error={errs.quantity_available} required><Input type="number" inputMode="decimal" min="0" step="any" value={v.quantity_available} onChange={set('quantity_available')} /></Field>}
            <Field label={t('product.minOrder')} error={errs.min_order} required><Input type="number" inputMode="decimal" min="0" step="any" value={v.min_order} onChange={set('min_order')} /></Field>
          </div>
          <Field label={t('form.region')}><RegionSelect value={v.region} onChange={(region) => setV({ ...v, region })} /></Field>
          <label className="flex items-center gap-3 rounded-xl bg-sand/60 p-3 cursor-pointer">
            <input type="checkbox" className="h-5 w-5 accent-forest-700" checked={v.status === 'paused'} onChange={(e) => setV({ ...v, status: e.target.checked ? 'paused' : 'active' })} />
            <span className="text-sm"><span className="font-semibold">{t('listing.saveHidden')}</span><span className="block text-muted text-xs">{t('listing.saveHiddenHint')}</span></span>
          </label>
        </Card>
        <ErrorBox error={err} />
        <div className="flex gap-2 sticky bottom-20 lg:bottom-4">
          <Button variant="secondary" size="lg" onClick={() => history.back()}>{t('common.cancel')}</Button>
          <Button type="submit" size="lg" className="flex-1 shadow-float" loading={busy}>{editing ? t('common.saveChanges') : t('listing.publish')}</Button>
        </div>
      </form>
    </div>
  );
}
