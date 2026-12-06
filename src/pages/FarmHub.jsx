import { useEffect, useMemo, useState } from 'react';
import { Upload, Plus, Package, ClipboardList, Sprout, Wallet, Eye, EyeOff, Pencil, Trash2, CheckCircle2, Circle, CalendarDays, Wheat, BadgeCheck, TrendingUp, AlertTriangle } from 'lucide-react';
import { useT } from '../lib/i18n';
import { useSession } from '../lib/session';
import { Link, navigate } from '../lib/router';
import { neon, q } from '../lib/neon';
import { money, num, date } from '../lib/format';
import { Badge, Button, Card, Empty, ErrorBox, Field, Img, Input, Loading, Modal, Select, Stat, StatusBadge, Tabs, Textarea, useToast, cx, LinkButton } from '../components/ui';
import WeatherCard from '../components/WeatherCard';

export default function FarmHub({ params }) {
  const t = useT();
  const { profile, seller, refresh } = useSession();
  const toast = useToast();
  const tab = params.tab || 'overview';
  const approved = profile?.role === 'admin' || seller?.verification_status === 'verified';
  const requestApproval = async () => {
    try { await q(neon.from('sellers').update({ verification_status: 'pending' }).eq('id', seller.id)); await refresh(); toast(t('verify.requested')); } catch (e) { toast(t(e.message), 'error'); }
  };
  const supplier = profile?.role === 'supplier' || seller?.seller_type === 'supplier';
  if (!seller) {
    return <Empty icon={Sprout} title={t('farm.noProfile')} text={t('farm.noProfileText')} action={<LinkButton href="#/profile">{t('farm.setUp')}</LinkButton>} />;
  }
  const tabs = [
    { value: 'overview', label: t('farm.tab.overview') },
    { value: 'listings', label: t('farm.tab.listings') },
    { value: 'orders', label: t('farm.tab.orders') },
    ...(supplier ? [] : [{ value: 'records', label: t('farm.tab.records') }]),
    { value: 'sales', label: t('farm.tab.sales') },
  ];
  return (
    <div className="max-w-6xl mx-auto px-4 pt-5">
      <div className="flex items-start justify-between gap-3 mb-4">
        <div className="min-w-0">
          <p className="text-sm text-muted">{supplier ? t('nav.myBusiness') : t('nav.myFarm')}</p>
          <h1 className="t-h1 text-forest-900 truncate">{seller.name}</h1>
          <div className="mt-1">{seller.verification_status === 'verified' ? <Badge tone="green"><BadgeCheck className="h-3.5 w-3.5" />{t('seller.verified')}</Badge> : <Badge tone={seller.verification_status === 'pending' ? 'gold' : 'gray'}>{t('verify.' + seller.verification_status)}</Badge>}</div>
        </div>
        {approved && <Button onClick={() => navigate('/farm/listings/new')} className="shrink-0"><Plus className="h-5 w-5" /><span className="hidden sm:inline">{t('listing.add')}</span></Button>}
      </div>
      {!approved && (
        <Card className="p-4 mb-4 flex items-start gap-3 bg-gold-100/60 border-gold-400/40">
          <BadgeCheck className="h-6 w-6 text-gold-600 shrink-0 mt-0.5" />
          <div className="flex-1 text-sm">
            <div className="t-h3 text-forest-900">{seller.verification_status === 'pending' ? t('verify.gatePendingTitle') : t('verify.gateTitle')}</div>
            <div className="text-muted mt-0.5">{seller.verification_status === 'pending' ? t('verify.gatePendingText') : t('verify.gateText')}</div>
            {seller.verification_status === 'rejected' && seller.verification_note && <div className="text-red-700 mt-1">{seller.verification_note}</div>}
            {['unverified', 'rejected'].includes(seller.verification_status) && <Button size="sm" className="mt-3" onClick={requestApproval}>{t('verify.requestApproval')}</Button>}
          </div>
        </Card>
      )}
      <Tabs tabs={tabs} value={tab} onChange={(v) => navigate(v === 'overview' ? '/farm' : '/farm/' + v, { replace: true })} />
      {tab === 'overview' && <Overview supplier={supplier} />}
      {tab === 'listings' && <Listings />}
      {tab === 'orders' && <SellerOrders />}
      {tab === 'records' && !supplier && <Records />}
      {tab === 'sales' && <Sales />}
    </div>
  );
}

function Overview({ supplier }) {
  const t = useT();
  const { user, seller } = useSession();
  const [d, setD] = useState(null);
  const [error, setError] = useState(null);
  const load = async () => {
    setError(null);
    try {
      const [listings, open, tasks] = await Promise.all([
        q(neon.from('products').select('id,status,moderation,quantity_available,kind,name').eq('seller_id', seller.id)),
        q(neon.from('enquiries').select('id,ref,product_name,quantity,unit,status,created_at,buyer_name').eq('seller_user_id', user.id).in('status', ['pending', 'negotiating', 'confirmed', 'processing', 'ready_for_collection', 'dispatched', 'accepted']).order('created_at', { ascending: false }).limit(5)),
        supplier ? Promise.resolve([]) : q(neon.from('farm_tasks').select('*').eq('done', false).order('due_date').limit(5)),
      ]);
      setD({ listings, open, tasks });
    } catch (e) { setError(e); }
  };
  useEffect(() => { load(); }, []);
  if (error) return <ErrorBox error={error} onRetry={load} />;
  if (!d) return <Loading />;
  const active = d.listings.filter((l) => l.status === 'active' && l.moderation === 'approved').length;
  const low = d.listings.filter((l) => l.kind === 'product' && l.status !== 'paused' && Number(l.quantity_available) <= 5);
  const pending = d.open.filter((o) => o.status === 'pending').length;
  return (
    <div className="grid gap-4 lg:grid-cols-[1.4fr_1fr]">
      <div className="space-y-4">
        <div className="grid grid-cols-3 gap-3">
          <Stat label={t('farm.activeListings')} value={active} icon={Package} />
          <Stat label={t('farm.newRequests')} value={pending} icon={ClipboardList} tone="gold" />
          <Stat label={t('farm.openOrders')} value={d.open.length} icon={TrendingUp} />
        </div>
        <Card className="p-4">
          <div className="flex items-center justify-between mb-3"><h2 className="t-h3 text-forest-900">{t('farm.latestRequests')}</h2><Link to="/farm/orders" className="text-sm font-semibold text-leaf-600">{t('common.seeAll')}</Link></div>
          {d.open.length === 0 ? <p className="text-sm text-muted py-4 text-center">{t('farm.noRequests')}</p> : (
            <ul className="divide-y divide-line/70">
              {d.open.map((o) => (
                <li key={o.id}><Link to={'/orders/' + o.id} className="flex items-center gap-3 py-3">
                  <div className="flex-1 min-w-0"><div className="font-semibold text-forest-900 truncate">{o.product_name}</div><div className="text-xs text-muted">{o.buyer_name} · {num(o.quantity)} {o.unit} · #{o.ref}</div></div>
                  <StatusBadge status={o.status} />
                </Link></li>
              ))}
            </ul>
          )}
        </Card>
        {low.length > 0 && (
          <Card className="p-4">
            <h2 className="font-bold text-forest-900 mb-2 flex items-center gap-2"><AlertTriangle className="h-5 w-5 text-gold-500" />{t('farm.lowStock')}</h2>
            <ul className="text-sm space-y-1">{low.map((l) => <li key={l.id}><Link to={'/farm/listings/' + l.id + '/edit'} className="flex justify-between gap-2 hover:underline"><span className="truncate">{l.name}</span><span className="text-muted shrink-0">{num(l.quantity_available)}</span></Link></li>)}</ul>
          </Card>
        )}
      </div>
      <div className="space-y-4">
        <WeatherCard region={seller.region} compact />
        {!supplier && (
          <Card className="p-4">
            <div className="flex items-center justify-between mb-2"><h2 className="t-h3 text-forest-900">{t('farm.todayTasks')}</h2><Link to="/farm/records" className="text-sm font-semibold text-leaf-600">{t('common.seeAll')}</Link></div>
            {d.tasks.length === 0 ? <p className="text-sm text-muted">{t('farm.noTasks')}</p> : (
              <ul className="space-y-2">{d.tasks.map((x) => <li key={x.id} className="flex items-center gap-2 text-sm"><Circle className="h-4 w-4 text-leaf-500" /><span className="flex-1 truncate">{x.title}</span><span className={cx('text-xs', new Date(x.due_date) < new Date(new Date().toDateString()) ? 'text-red-600' : 'text-muted')}>{date(x.due_date, { day: 'numeric', month: 'short' })}</span></li>)}</ul>
            )}
          </Card>
        )}
      </div>
    </div>
  );
}

function Listings() {
  const t = useT();
  const toast = useToast();
  const { seller } = useSession();
  const [items, setItems] = useState(null);
  const [error, setError] = useState(null);
  const load = async () => {
    setError(null);
    try { setItems(await q(neon.from('products').select('*').eq('seller_id', seller.id).order('created_at', { ascending: false }))); } catch (e) { setError(e); }
  };
  useEffect(() => { load(); }, []);
  const toggle = async (p) => {
    const status = p.status === 'paused' ? (Number(p.quantity_available) > 0 || p.kind === 'service' ? 'active' : 'sold_out') : 'paused';
    try { await q(neon.from('products').update({ status }).eq('id', p.id)); toast(status === 'paused' ? t('listing.pausedToast') : t('listing.activeToast')); load(); } catch (e) { toast(t(e.message), 'error'); }
  };
  const remove = async (p) => {
    if (!confirm(t('listing.confirmDelete'))) return;
    try { await q(neon.from('products').delete().eq('id', p.id)); toast(t('listing.deleted')); load(); } catch (e) { toast(t(e.message), 'error'); }
  };
  const [bulk, setBulk] = useState(false);
  if (error) return <ErrorBox error={error} onRetry={load} />;
  if (!items) return <Loading />;
  const bulkBtn = <Button size="sm" variant="secondary" onClick={() => setBulk(true)}><Upload className="h-4 w-4" />{t('bulk.button')}</Button>;
  const bulkModal = bulk && <BulkUpload onClose={() => setBulk(false)} onDone={() => { setBulk(false); load(); }} />;
  if (!items.length) return <><Card><Empty icon={Package} title={t('listing.none')} text={t('listing.noneText')} action={<div className="flex gap-2"><LinkButton href="#/farm/listings/new"><Plus className="h-4 w-4" />{t('listing.add')}</LinkButton>{bulkBtn}</div>} /></Card>{bulkModal}</>;
  return (
    <div className="space-y-3">
      <div className="flex justify-end">{bulkBtn}</div>
      {bulkModal}
      {items.map((p) => (
        <Card key={p.id} className="p-3 flex gap-3">
          <Link to={'/product/' + p.id} className="shrink-0"><Img src={p.images?.[0]} className="h-20 w-20 rounded-xl" /></Link>
          <div className="flex-1 min-w-0">
            <div className="flex items-start gap-2">
              <Link to={'/product/' + p.id} className="font-bold text-forest-900 flex-1 min-w-0 truncate">{p.name}</Link>
              {p.moderation === 'hidden' ? <Badge tone="red">{t('product.hidden')}</Badge> : <Badge tone={p.status === 'active' ? 'green' : p.status === 'paused' ? 'gray' : 'gold'}>{t('listing.status.' + p.status)}</Badge>}
            </div>
            <div className="text-sm text-forest-800 font-semibold">{money(p.price)} / {p.unit}</div>
            {p.kind === 'product' && <div className="text-xs text-muted">{t('product.available', { n: num(p.quantity_available), unit: p.unit })}</div>}
            {p.moderation === 'hidden' && p.moderation_note && <div className="text-xs text-red-700 mt-1">{p.moderation_note}</div>}
            <div className="mt-2 flex flex-wrap gap-1.5">
              <Button size="sm" variant="secondary" onClick={() => navigate('/farm/listings/' + p.id + '/edit')}><Pencil className="h-4 w-4" />{t('common.edit')}</Button>
              <Button size="sm" variant="secondary" onClick={() => toggle(p)}>{p.status === 'paused' ? <><Eye className="h-4 w-4" />{t('listing.resume')}</> : <><EyeOff className="h-4 w-4" />{t('listing.pause')}</>}</Button>
              <Button size="sm" variant="outlineDanger" onClick={() => remove(p)} aria-label={t('common.delete')}><Trash2 className="h-4 w-4" /></Button>
            </div>
          </div>
        </Card>
      ))}
    </div>
  );
}

export function OrderRow({ o, as }) {
  const t = useT();
  return (
    <Link to={'/orders/' + o.id} className="block">
      <Card className="p-4 hover:bg-leaf-50/60 transition">
        <div className="flex items-start gap-3">
          <div className="flex-1 min-w-0">
            <div className="font-bold text-forest-900 truncate">{o.product_name}</div>
            <div className="text-xs text-muted mt-0.5">#{o.ref} · {date(o.created_at)}</div>
            <div className="text-sm mt-1">{num(o.quantity)} {o.unit} · <span className="font-semibold">{money(Number(o.agreed_price ?? o.unit_price) * Number(o.quantity))}</span></div>
            {as === 'seller' && <div className="text-xs text-muted mt-0.5">{t('order.from', { name: o.buyer_name })}</div>}
          </div>
          <StatusBadge status={o.status} />
        </div>
      </Card>
    </Link>
  );
}

function SellerOrders() {
  const t = useT();
  const { user } = useSession();
  const [items, setItems] = useState(null);
  const [filter, setFilter] = useState('open');
  const [error, setError] = useState(null);
  const load = async () => {
    setError(null);
    try { setItems(await q(neon.from('enquiries').select('*').eq('seller_user_id', user.id).order('created_at', { ascending: false }).limit(200))); } catch (e) { setError(e); }
  };
  useEffect(() => { load(); }, []);
  const groups = useMemo(() => {
    const all = items || [];
    return {
      open: all.filter((o) => ['pending', 'negotiating', 'accepted'].includes(o.status)),
      active: all.filter((o) => ['confirmed', 'processing', 'ready_for_collection', 'dispatched'].includes(o.status)),
      done: all.filter((o) => ['completed', 'cancelled', 'rejected'].includes(o.status)),
    };
  }, [items]);
  if (error) return <ErrorBox error={error} onRetry={load} />;
  if (!items) return <Loading />;
  const list = groups[filter];
  return (
    <div>
      <div className="flex gap-2 mb-4 overflow-x-auto no-scrollbar">
        {[['open', t('orders.new')], ['active', t('orders.inProgress')], ['done', t('orders.closed')]].map(([k, label]) => (
          <button key={k} onClick={() => setFilter(k)} className={cx('h-9 px-4 rounded-full text-sm font-semibold border shrink-0', filter === k ? 'bg-forest-800 text-cream border-forest-800' : 'bg-white border-line')}>{label} ({groups[k].length})</button>
        ))}
      </div>
      {list.length === 0 ? <Card><Empty icon={ClipboardList} title={t('orders.none')} text={t('orders.noneSeller')} /></Card> : <div className="space-y-3">{list.map((o) => <OrderRow key={o.id} o={o} as="seller" />)}</div>}
    </div>
  );
}

function Sales() {
  const t = useT();
  const { user } = useSession();
  const [rows, setRows] = useState(null);
  const [error, setError] = useState(null);
  const load = async () => {
    setError(null);
    try { setRows(await q(neon.from('enquiries').select('*').eq('seller_user_id', user.id).eq('status', 'completed').order('updated_at', { ascending: false }))); } catch (e) { setError(e); }
  };
  useEffect(() => { load(); }, []);
  if (error) return <ErrorBox error={error} onRetry={load} />;
  if (!rows) return <Loading />;
  const value = (o) => Number(o.agreed_price ?? o.unit_price) * Number(o.quantity);
  const total = rows.reduce((s, o) => s + value(o), 0);
  const month = new Date().toISOString().slice(0, 7);
  const thisMonth = rows.filter((o) => (o.updated_at || '').startsWith(month)).reduce((s, o) => s + value(o), 0);
  const byProduct = Object.entries(rows.reduce((m, o) => { m[o.product_name] = (m[o.product_name] || 0) + value(o); return m; }, {})).sort((a, b) => b[1] - a[1]);
  return (
    <div className="space-y-4">
      <div className="rounded-2xl bg-gold-100/70 border border-gold-400/40 p-3 text-sm text-ink/80 flex gap-2"><Wallet className="h-5 w-5 text-gold-600 shrink-0" />{t('sales.note')}</div>
      <div className="grid grid-cols-3 gap-3">
        <Stat label={t('sales.total')} value={money(total)} icon={Wallet} tone="gold" />
        <Stat label={t('sales.month')} value={money(thisMonth)} icon={TrendingUp} />
        <Stat label={t('sales.count')} value={rows.length} icon={CheckCircle2} />
      </div>
      {rows.length === 0 ? <Card><Empty icon={Wallet} title={t('sales.none')} text={t('sales.noneText')} /></Card> : (
        <>
          <Card className="p-4">
            <h2 className="t-h3 text-forest-900 mb-3">{t('sales.byProduct')}</h2>
            <div className="space-y-2">{byProduct.map(([name, v]) => (
              <div key={name}><div className="flex justify-between text-sm"><span className="truncate">{name}</span><span className="font-semibold">{money(v)}</span></div><div className="h-2 rounded-full bg-sand mt-1"><div className="h-2 rounded-full bg-leaf-500" style={{ width: Math.max(4, (v / byProduct[0][1]) * 100) + '%' }} /></div></div>
            ))}</div>
          </Card>
          <Card className="p-0 overflow-hidden">
            <table className="w-full text-sm">
              <thead className="bg-sand/70 text-left text-xs text-muted"><tr><th className="p-3">{t('sales.date')}</th><th className="p-3">{t('sales.item')}</th><th className="p-3 text-right">{t('sales.value')}</th></tr></thead>
              <tbody className="divide-y divide-line/70">{rows.map((o) => (
                <tr key={o.id}><td className="p-3 whitespace-nowrap">{date(o.updated_at, { day: 'numeric', month: 'short' })}</td><td className="p-3"><Link to={'/orders/' + o.id} className="hover:underline">{o.product_name}</Link><div className="text-xs text-muted">{num(o.quantity)} {o.unit} · {o.buyer_name}</div></td><td className="p-3 text-right font-semibold">{money(value(o))}</td></tr>
              ))}</tbody>
            </table>
          </Card>
        </>
      )}
    </div>
  );
}

const TASK_KINDS = ['planting', 'irrigation', 'fertilizer', 'pest_control', 'weeding', 'harvest', 'market', 'other'];

function Records() {
  const t = useT();
  const toast = useToast();
  const [d, setD] = useState(null);
  const [error, setError] = useState(null);
  const [modal, setModal] = useState(null);
  const load = async () => {
    setError(null);
    try {
      const [crops, harvests, tasks] = await Promise.all([
        q(neon.from('crops').select('*').order('created_at', { ascending: false })),
        q(neon.from('harvests').select('*').order('harvested_on', { ascending: false }).limit(50)),
        q(neon.from('farm_tasks').select('*').order('done').order('due_date').limit(100)),
      ]);
      setD({ crops, harvests, tasks });
    } catch (e) { setError(e); }
  };
  useEffect(() => { load(); }, []);
  const toggleTask = async (x) => { try { await q(neon.from('farm_tasks').update({ done: !x.done }).eq('id', x.id)); load(); } catch (e) { toast(t(e.message), 'error'); } };
  const del = async (table, id) => { if (!confirm(t('common.confirmDelete'))) return; try { await q(neon.from(table).delete().eq('id', id)); load(); } catch (e) { toast(t(e.message), 'error'); } };
  if (error) return <ErrorBox error={error} onRetry={load} />;
  if (!d) return <Loading />;
  const today = new Date(new Date().toDateString());
  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <Card className="p-4">
        <div className="flex items-center justify-between mb-3"><h2 className="font-bold text-forest-900 flex items-center gap-2"><Sprout className="h-5 w-5 text-leaf-600" />{t('records.crops')}</h2><Button size="sm" variant="soft" onClick={() => setModal({ type: 'crop' })}><Plus className="h-4 w-4" />{t('common.add')}</Button></div>
        {d.crops.length === 0 ? <p className="text-sm text-muted">{t('records.noCrops')}</p> : (
          <ul className="space-y-2">{d.crops.map((c) => (
            <li key={c.id} className="rounded-xl border border-line p-3">
              <div className="flex items-start gap-2">
                <div className="flex-1 min-w-0"><div className="font-semibold text-forest-900">{c.name}{c.variety ? <span className="text-muted font-normal"> · {c.variety}</span> : null}</div>
                  <div className="text-xs text-muted">{[c.field_name, c.area ? num(c.area) + ' ' + t('area.' + c.area_unit) : null].filter(Boolean).join(' · ')}</div>
                  <div className="text-xs text-muted mt-0.5">{c.planted_on && t('records.planted', { date: date(c.planted_on) })}{c.expected_harvest && ' · ' + t('records.harvestBy', { date: date(c.expected_harvest) })}</div></div>
                <Badge tone={c.status === 'growing' ? 'green' : c.status === 'harvested' ? 'dark' : c.status === 'failed' ? 'red' : 'gray'}>{t('crop.' + c.status)}</Badge>
              </div>
              <div className="mt-2 flex gap-1.5">
                <Button size="sm" variant="secondary" onClick={() => setModal({ type: 'crop', row: c })}><Pencil className="h-3.5 w-3.5" /></Button>
                <Button size="sm" variant="secondary" onClick={() => setModal({ type: 'harvest', row: { crop_id: c.id, crop_name: c.name } })}><Wheat className="h-3.5 w-3.5" />{t('records.logHarvest')}</Button>
                <Button size="sm" variant="outlineDanger" onClick={() => del('crops', c.id)} aria-label={t('common.delete')}><Trash2 className="h-3.5 w-3.5" /></Button>
              </div>
            </li>
          ))}</ul>
        )}
      </Card>

      <Card className="p-4">
        <div className="flex items-center justify-between mb-3"><h2 className="font-bold text-forest-900 flex items-center gap-2"><CalendarDays className="h-5 w-5 text-leaf-600" />{t('records.tasks')}</h2><Button size="sm" variant="soft" onClick={() => setModal({ type: 'task' })}><Plus className="h-4 w-4" />{t('common.add')}</Button></div>
        {d.tasks.length === 0 ? <p className="text-sm text-muted">{t('records.noTasks')}</p> : (
          <ul className="space-y-1.5">{d.tasks.map((x) => (
            <li key={x.id} className="flex items-center gap-2 rounded-xl hover:bg-sand/60 px-2 py-1.5">
              <button onClick={() => toggleTask(x)} aria-label={x.done ? t('records.markUndone') : t('records.markDone')}>{x.done ? <CheckCircle2 className="h-5 w-5 text-leaf-600" /> : <Circle className="h-5 w-5 text-muted" />}</button>
              <div className={cx('flex-1 min-w-0 text-sm', x.done && 'line-through text-muted')}><div className="truncate">{x.title}</div><div className="text-xs text-muted">{t('task.' + x.kind)}</div></div>
              <span className={cx('text-xs shrink-0', !x.done && new Date(x.due_date) < today ? 'text-red-600 font-semibold' : 'text-muted')}>{date(x.due_date, { day: 'numeric', month: 'short' })}</span>
              <button onClick={() => del('farm_tasks', x.id)} className="text-muted hover:text-red-600" aria-label={t('common.delete')}><Trash2 className="h-4 w-4" /></button>
            </li>
          ))}</ul>
        )}
      </Card>

      <Card className="p-4 lg:col-span-2">
        <div className="flex items-center justify-between mb-3"><h2 className="font-bold text-forest-900 flex items-center gap-2"><Wheat className="h-5 w-5 text-gold-500" />{t('records.harvests')}</h2><Button size="sm" variant="soft" onClick={() => setModal({ type: 'harvest' })}><Plus className="h-4 w-4" />{t('common.add')}</Button></div>
        {d.harvests.length === 0 ? <p className="text-sm text-muted">{t('records.noHarvests')}</p> : (
          <div className="overflow-x-auto"><table className="w-full text-sm">
            <thead className="text-left text-xs text-muted"><tr><th className="py-2">{t('sales.date')}</th><th>{t('records.crop')}</th><th className="text-right">{t('records.quantity')}</th><th>{t('records.quality')}</th><th /></tr></thead>
            <tbody className="divide-y divide-line/70">{d.harvests.map((h) => (
              <tr key={h.id}><td className="py-2 whitespace-nowrap">{date(h.harvested_on)}</td><td>{h.crop_name}</td><td className="text-right font-semibold">{num(h.quantity)} {h.unit}</td><td className="text-muted">{h.quality}</td><td className="text-right"><button onClick={() => del('harvests', h.id)} className="text-muted hover:text-red-600" aria-label={t('common.delete')}><Trash2 className="h-4 w-4" /></button></td></tr>
            ))}</tbody>
          </table></div>
        )}
      </Card>
      {modal && <RecordModal modal={modal} crops={d.crops} onClose={() => setModal(null)} onSaved={() => { setModal(null); load(); toast(t('common.saved')); }} />}
    </div>
  );
}

function RecordModal({ modal, crops, onClose, onSaved }) {
  const t = useT();
  const { type, row } = modal;
  const editing = row?.id;
  const [v, setV] = useState(() => {
    if (type === 'crop') return { name: '', variety: '', field_name: '', area: '', area_unit: 'acres', planted_on: '', expected_harvest: '', status: 'growing', notes: '', ...row };
    if (type === 'harvest') return { crop_id: '', crop_name: '', harvested_on: new Date().toISOString().slice(0, 10), quantity: '', unit: 'kg', quality: '', notes: '', ...row };
    return { title: '', kind: 'other', due_date: new Date().toISOString().slice(0, 10), crop_id: '', notes: '' };
  });
  const [err, setErr] = useState(null);
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setV({ ...v, [k]: e.target.value });
  const save = async (e) => {
    e.preventDefault();
    setErr(null);
    const table = type === 'crop' ? 'crops' : type === 'harvest' ? 'harvests' : 'farm_tasks';
    let payload;
    if (type === 'crop') {
      if (!v.name.trim()) return setErr(t('val.required'));
      payload = { name: v.name.trim(), variety: v.variety || null, field_name: v.field_name || null, area: v.area === '' ? null : Number(v.area), area_unit: v.area_unit, planted_on: v.planted_on || null, expected_harvest: v.expected_harvest || null, status: v.status, notes: v.notes || null };
    } else if (type === 'harvest') {
      const crop = crops.find((c) => c.id === v.crop_id);
      const name = crop?.name || v.crop_name.trim();
      if (!name) return setErr(t('val.required'));
      if (!(Number(v.quantity) >= 0) || v.quantity === '') return setErr(t('val.quantity'));
      payload = { crop_id: v.crop_id || null, crop_name: name, harvested_on: v.harvested_on, quantity: Number(v.quantity), unit: v.unit, quality: v.quality || null, notes: v.notes || null };
    } else {
      if (!v.title.trim()) return setErr(t('val.required'));
      payload = { title: v.title.trim(), kind: v.kind, due_date: v.due_date, crop_id: v.crop_id || null, notes: v.notes || null };
    }
    setBusy(true);
    try {
      if (editing) await q(neon.from(table).update(payload).eq('id', row.id));
      else await q(neon.from(table).insert(payload));
      onSaved();
    } catch (e2) { setErr(e2); } finally { setBusy(false); }
  };
  const title = type === 'crop' ? (editing ? t('records.editCrop') : t('records.addCrop')) : type === 'harvest' ? t('records.logHarvest') : t('records.addTask');
  return (
    <Modal open onClose={onClose} title={title} footer={<><Button variant="secondary" onClick={onClose}>{t('common.cancel')}</Button><Button type="submit" form="rec" loading={busy}>{t('common.save')}</Button></>}>
      <form id="rec" onSubmit={save} className="space-y-3" noValidate>
        {type === 'crop' && <>
          <div className="grid grid-cols-2 gap-3"><Field label={t('records.crop')} required><Input value={v.name} onChange={set('name')} placeholder={t('records.cropPh')} /></Field><Field label={t('records.variety')}><Input value={v.variety || ''} onChange={set('variety')} /></Field></div>
          <div className="grid grid-cols-3 gap-3"><Field label={t('records.field')} className="col-span-3 sm:col-span-1"><Input value={v.field_name || ''} onChange={set('field_name')} /></Field><Field label={t('records.area')}><Input type="number" min="0" step="any" value={v.area ?? ''} onChange={set('area')} /></Field><Field label={t('records.unit')}><Select value={v.area_unit} onChange={set('area_unit')}>{['acres', 'hectares', 'plots'].map((u) => <option key={u} value={u}>{t('area.' + u)}</option>)}</Select></Field></div>
          <div className="grid grid-cols-2 gap-3"><Field label={t('records.plantedOn')}><Input type="date" value={v.planted_on || ''} onChange={set('planted_on')} /></Field><Field label={t('records.expectedHarvest')}><Input type="date" value={v.expected_harvest || ''} onChange={set('expected_harvest')} /></Field></div>
          <Field label={t('records.status')}><Select value={v.status} onChange={set('status')}>{['planned', 'growing', 'harvested', 'failed'].map((s) => <option key={s} value={s}>{t('crop.' + s)}</option>)}</Select></Field>
        </>}
        {type === 'harvest' && <>
          <Field label={t('records.crop')} required>
            {crops.length ? <Select value={v.crop_id || ''} onChange={set('crop_id')}><option value="">{t('records.otherCrop')}</option>{crops.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</Select> : null}
            {!v.crop_id && <Input className={crops.length ? 'mt-2' : ''} value={v.crop_name || ''} onChange={set('crop_name')} placeholder={t('records.cropPh')} />}
          </Field>
          <div className="grid grid-cols-3 gap-3"><Field label={t('sales.date')}><Input type="date" value={v.harvested_on} onChange={set('harvested_on')} /></Field><Field label={t('records.quantity')} required><Input type="number" min="0" step="any" value={v.quantity} onChange={set('quantity')} /></Field><Field label={t('records.unit')}><Input value={v.unit} onChange={set('unit')} /></Field></div>
          <Field label={t('records.quality')}><Input value={v.quality || ''} onChange={set('quality')} placeholder={t('records.qualityPh')} /></Field>
        </>}
        {type === 'task' && <>
          <Field label={t('records.taskTitle')} required><Input value={v.title} onChange={set('title')} /></Field>
          <div className="grid grid-cols-2 gap-3"><Field label={t('records.taskType')}><Select value={v.kind} onChange={set('kind')}>{TASK_KINDS.map((k) => <option key={k} value={k}>{t('task.' + k)}</option>)}</Select></Field><Field label={t('records.due')}><Input type="date" value={v.due_date} onChange={set('due_date')} /></Field></div>
          {crops.length > 0 && <Field label={t('records.crop')}><Select value={v.crop_id} onChange={set('crop_id')}><option value="">—</option>{crops.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</Select></Field>}
        </>}
        <Field label={t('records.notes')}><Textarea rows={2} value={v.notes || ''} onChange={set('notes')} /></Field>
        <ErrorBox error={err} />
      </form>
    </Modal>
  );
}

function parseCsv(text) {
  const rows = []; let row = []; let cur = ''; let quoted = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (quoted) { if (c === '"' && text[i + 1] === '"') { cur += '"'; i++; } else if (c === '"') quoted = false; else cur += c; }
    else if (c === '"') quoted = true;
    else if (c === ',') { row.push(cur); cur = ''; }
    else if (c === '\n' || c === '\r') { if (c === '\r' && text[i + 1] === '\n') i++; row.push(cur); cur = ''; if (row.some((x) => x.trim())) rows.push(row); row = []; }
    else cur += c;
  }
  row.push(cur); if (row.some((x) => x.trim())) rows.push(row);
  return rows;
}

function BulkUpload({ onClose, onDone }) {
  const t = useT();
  const toast = useToast();
  const { seller } = useSession();
  const [text, setText] = useState('name,category,price,unit,quantity,min_order,description\n');
  const [busy, setBusy] = useState(false);
  const [report, setReport] = useState(null);
  const file = async (e) => { const f = e.target.files?.[0]; if (f) setText(await f.text()); };
  const run = async () => {
    const rows = parseCsv(text);
    const head = (rows.shift() || []).map((h) => h.trim().toLowerCase());
    const idx = (n) => head.indexOf(n);
    if (idx('name') < 0 || idx('price') < 0 || idx('category') < 0) return setReport({ ok: 0, errors: [t('bulk.headerError')] });
    setBusy(true);
    let ok = 0; const errors = [];
    for (const [n, r] of rows.entries()) {
      const get = (k) => (idx(k) >= 0 ? (r[idx(k)] || '').trim() : '');
      const qty = Number(get('quantity') || 0);
      try {
        await q(neon.from('products').insert({
          seller_id: seller.id, kind: 'product', name: get('name'), category: get('category').toLowerCase(), price: Number(get('price')),
          unit: get('unit') || 'kg', quantity_available: qty, min_order: Number(get('min_order') || 1), description: get('description') || null,
          region: seller.region, status: qty > 0 ? 'active' : 'sold_out',
        }));
        ok++;
      } catch (e) { errors.push(t('bulk.row', { n: n + 2 }) + ': ' + t(e.message)); }
    }
    setBusy(false); setReport({ ok, errors });
    if (ok) toast(t('bulk.done', { n: ok }));
  };
  return (
    <Modal open onClose={report?.ok ? onDone : onClose} title={t('bulk.title')} footer={<><Button variant="secondary" onClick={report?.ok ? onDone : onClose}>{t('common.close')}</Button><Button loading={busy} onClick={run}>{t('bulk.import')}</Button></>}>
      <div className="space-y-3">
        <p className="text-sm text-muted">{t('bulk.help')}</p>
        <p className="text-xs text-muted">{t('bulk.categories')}: grains, vegetables, fruits, tubers, legumes, livestock, poultry, fish, processed, other_produce, seeds, fertilizers, tools</p>
        <input type="file" accept=".csv,text/csv" onChange={file} className="text-sm" aria-label={t('bulk.file')} />
        <Textarea rows={8} value={text} onChange={(e) => setText(e.target.value)} className="font-mono text-xs" />
        {report && <div className="rounded-xl bg-sand/70 p-3 text-sm"><div className="font-semibold">{t('bulk.done', { n: report.ok })}</div>{report.errors.map((x) => <div key={x} className="text-red-700 text-xs mt-1">{x}</div>)}</div>}
      </div>
    </Modal>
  );
}
