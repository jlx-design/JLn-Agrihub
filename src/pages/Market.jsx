import { useEffect, useState } from 'react';
import { Search, SlidersHorizontal, Store, X } from 'lucide-react';
import { useT } from '../lib/i18n';
import { navigate, withQuery } from '../lib/router';
import { neon, q } from '../lib/neon';
import { REGIONS } from '../lib/config';
import { Button, Chips, Empty, ErrorBox, Field, Input, Modal, Select, Card } from '../components/ui';
import { ProductGrid, ProductSkeletons, useCategories, CatIcon, PRODUCT_SELECT } from '../components/market';

const PAGE = 24;

export default function Market({ query }) {
  const t = useT();
  const cats = useCategories();
  const [items, setItems] = useState(null);
  const [more, setMore] = useState(false);
  const [error, setError] = useState(null);
  const [open, setOpen] = useState(false);
  const [text, setText] = useState(query.q || '');
  const f = {
    q: query.q || '', cat: query.cat || '', type: query.type || '', region: query.region || '',
    min: query.min || '', max: query.max || '', stock: query.stock || '', sort: query.sort || 'new',
  };
  const set = (patch) => navigate(withQuery('/market', { ...f, ...patch }), { replace: true });
  const active = ['cat', 'type', 'region', 'min', 'max', 'stock'].filter((k) => f[k]).length;

  const build = () => {
    let r = neon.from('products').select(PRODUCT_SELECT).eq('moderation', 'approved').neq('status', 'paused');
    if (f.q) r = r.or(`name.ilike.%${f.q.replace(/[,()%]/g, ' ')}%,description.ilike.%${f.q.replace(/[,()%]/g, ' ')}%`);
    if (f.cat) r = r.eq('category', f.cat);
    if (f.type) r = r.eq('kind', f.type);
    if (f.region) r = r.eq('region', f.region);
    if (f.min) r = r.gte('price', Number(f.min));
    if (f.max) r = r.lte('price', Number(f.max));
    if (f.stock) r = r.eq('status', 'active');
    if (f.sort === 'price_asc') r = r.order('price', { ascending: true });
    else if (f.sort === 'price_desc') r = r.order('price', { ascending: false });
    else r = r.order('created_at', { ascending: false });
    return r;
  };

  const load = async (append) => {
    setError(null);
    const from = append ? items.length : 0;
    try {
      const rows = await q(build().range(from, from + PAGE - 1));
      setItems(append ? [...items, ...rows] : rows);
      setMore(rows.length === PAGE);
    } catch (e) { setError(e); if (!append) setItems([]); }
  };
  useEffect(() => { setItems(null); load(false); setText(f.q); }, [JSON.stringify(f)]);

  const catChips = [{ value: '', label: t('common.all') }, ...cats.map((c) => ({ value: c.id, label: t('cat.' + c.id), icon: <CatIcon name={c.icon} className="h-4 w-4" /> }))];

  const filters = (
    <div className="space-y-4">
      <Field label={t('filter.type')}>
        <Select value={f.type} onChange={(e) => set({ type: e.target.value })}>
          <option value="">{t('filter.allTypes')}</option>
          <option value="product">{t('filter.products')}</option>
          <option value="service">{t('filter.services')}</option>
        </Select>
      </Field>
      <Field label={t('filter.category')}>
        <Select value={f.cat} onChange={(e) => set({ cat: e.target.value })}>
          <option value="">{t('common.all')}</option>
          {cats.map((c) => <option key={c.id} value={c.id}>{t('cat.' + c.id)}</option>)}
        </Select>
      </Field>
      <Field label={t('filter.region')}>
        <Select value={f.region} onChange={(e) => set({ region: e.target.value })}>
          <option value="">{t('filter.allRegions')}</option>
          {REGIONS.map((r) => <option key={r.name} value={r.name}>{r.name}</option>)}
        </Select>
      </Field>
      <div className="grid grid-cols-2 gap-3">
        <Field label={t('filter.minPrice')}><Input type="number" inputMode="decimal" min="0" value={f.min} onChange={(e) => set({ min: e.target.value })} placeholder="0" /></Field>
        <Field label={t('filter.maxPrice')}><Input type="number" inputMode="decimal" min="0" value={f.max} onChange={(e) => set({ max: e.target.value })} placeholder="—" /></Field>
      </div>
      <label className="flex items-center gap-3 rounded-xl bg-white border border-line p-3 cursor-pointer">
        <input type="checkbox" className="h-5 w-5 accent-forest-700" checked={!!f.stock} onChange={(e) => set({ stock: e.target.checked ? '1' : '' })} />
        <span className="text-sm font-semibold">{t('filter.inStock')}</span>
      </label>
      <Field label={t('filter.sort')}>
        <Select value={f.sort} onChange={(e) => set({ sort: e.target.value })}>
          <option value="new">{t('sort.new')}</option>
          <option value="price_asc">{t('sort.priceAsc')}</option>
          <option value="price_desc">{t('sort.priceDesc')}</option>
        </Select>
      </Field>
      {active > 0 && <Button variant="ghost" className="w-full" onClick={() => navigate('/market', { replace: true })}><X className="h-4 w-4" />{t('filter.clear')}</Button>}
    </div>
  );

  return (
    <div className="max-w-6xl mx-auto px-4 pt-5">
      <h1 className="text-2xl font-extrabold text-forest-900">{t('market.title')}</h1>
      <p className="text-sm text-muted">{t('market.subtitle')}</p>
      <div className="mt-4 flex gap-2">
        <form className="relative flex-1" onSubmit={(e) => { e.preventDefault(); set({ q: text.trim() }); }} role="search">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-5 w-5 text-muted" aria-hidden />
          <Input value={text} onChange={(e) => setText(e.target.value)} placeholder={t('market.search')} className="pl-11 h-12 rounded-2xl" aria-label={t('market.search')} />
        </form>
        <Button variant="secondary" className="h-12 lg:hidden relative" onClick={() => setOpen(true)} aria-label={t('filter.title')}>
          <SlidersHorizontal className="h-5 w-5" />{active > 0 && <span className="absolute -top-1 -right-1 h-5 w-5 rounded-full bg-gold-400 text-xs flex items-center justify-center">{active}</span>}
        </Button>
      </div>
      <Chips className="mt-4" items={catChips} value={f.cat} onChange={(v) => set({ cat: v })} />
      <div className="mt-5 grid lg:grid-cols-[240px_1fr] gap-6">
        <aside className="hidden lg:block"><Card className="p-4 sticky top-20">{filters}</Card></aside>
        <div>
          <ErrorBox error={error} onRetry={() => load(false)} />
          {items === null ? <ProductSkeletons /> : items.length === 0 ? (
            <Empty icon={Store} title={t('market.empty')} text={active || f.q ? t('market.emptyFiltered') : t('market.emptyAll')}
              action={active || f.q ? <Button variant="secondary" onClick={() => navigate('/market')}>{t('filter.clear')}</Button> : null} />
          ) : (
            <>
              <div className="text-xs text-muted mb-3">{t('market.showing', { n: items.length })}</div>
              <ProductGrid items={items} />
              {more && <div className="flex justify-center mt-6"><Button variant="secondary" onClick={() => load(true)}>{t('common.loadMore')}</Button></div>}
            </>
          )}
        </div>
      </div>
      <Modal open={open} onClose={() => setOpen(false)} title={t('filter.title')} footer={<Button onClick={() => setOpen(false)} className="w-full">{t('filter.show')}</Button>}>{filters}</Modal>
    </div>
  );
}
