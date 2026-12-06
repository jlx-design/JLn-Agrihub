import { useEffect, useState } from 'react';
import { Users, Sprout, Wrench, ShieldCheck, Package, ClipboardList, BadgeCheck, EyeOff, Eye, Plus, Pencil, Trash2, Search } from 'lucide-react';
import { useT, builtIn, LANGUAGES } from '../lib/i18n';
import { useSession } from '../lib/session';
import { Link, navigate } from '../lib/router';
import { neon, q } from '../lib/neon';
import { ARTICLE_CATEGORIES, STATUSES } from '../lib/config';
import { date, money, num } from '../lib/format';
import { Avatar, Badge, Button, Card, Empty, ErrorBox, Field, Img, Input, Loading, Modal, Select, Stat, StatusBadge, Tabs, Textarea, useToast } from '../components/ui';
import { CatIcon } from '../components/market';
import { Markdown } from './Academy';
import { AnalyticsTab, UsersPro, ReviewsTab, SettingsTab } from './AdminExtra';

export default function Admin({ params }) {
  const t = useT();
  const tab = params.tab || 'overview';
  const tabs = ['overview', 'analytics', 'verify', 'users', 'listings', 'orders', 'reviews', 'categories', 'content', 'translations', 'settings', 'audit'].map((v) => ({ value: v, label: t('admin.tab.' + v) }));
  return (
    <div className="max-w-6xl mx-auto px-4 pt-5">
      <h1 className="t-h1 text-forest-900 mb-4 flex items-center gap-2"><ShieldCheck className="h-6 w-6 text-leaf-600" />{t('admin.title')}</h1>
      <Tabs tabs={tabs} value={tab} onChange={(v) => navigate(v === 'overview' ? '/admin' : '/admin/' + v, { replace: true })} />
      {tab === 'overview' && <Overview />}
      {tab === 'verify' && <Verify />}
      {tab === 'analytics' && <AnalyticsTab />}
      {tab === 'users' && <UsersPro />}
      {tab === 'reviews' && <ReviewsTab />}
      {tab === 'settings' && <SettingsTab />}
      {tab === 'listings' && <ListingsTab />}
      {tab === 'orders' && <OrdersTab />}
      {tab === 'categories' && <CategoriesTab />}
      {tab === 'content' && <ContentTab />}
      {tab === 'translations' && <TranslationsTab />}
      {tab === 'audit' && <AuditTab />}
    </div>
  );
}

function useLoad(fn, deps = []) {
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);
  const load = async () => { setError(null); try { setData(await fn()); } catch (e) { setError(e); } };
  useEffect(() => { load(); }, deps);
  return { data, error, load };
}

function Overview() {
  const t = useT();
  const { data, error, load } = useLoad(() => q(neon.rpc('admin_overview')));
  if (error) return <ErrorBox error={error} onRetry={load} />;
  if (!data) return <Loading />;
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <Stat label={t('admin.users')} value={data.users} icon={Users} />
        <Stat label={t('admin.farmers')} value={data.farmers} icon={Sprout} />
        <Stat label={t('admin.suppliers')} value={data.suppliers} icon={Wrench} />
        <Stat label={t('admin.buyers')} value={data.buyers} icon={Users} />
        <Stat label={t('admin.pendingVerify')} value={data.pending_verifications} icon={BadgeCheck} tone="gold" />
        <Stat label={t('admin.listings')} value={data.listings} icon={Package} />
        <Stat label={t('admin.openOrders')} value={data.open_enquiries} icon={ClipboardList} tone="gold" />
        <Stat label={t('admin.completedOrders')} value={data.completed_enquiries} icon={ClipboardList} />
      </div>
      <Card className="p-5">
        <h2 className="t-h3 text-forest-900 mb-3">{t('admin.byStatus')}</h2>
        {Object.keys(data.by_status || {}).length === 0 ? <p className="text-sm text-muted">{t('admin.noOrders')}</p> : (
          <div className="space-y-2">{STATUSES.filter((s) => data.by_status[s]).map((s) => (
            <div key={s} className="flex items-center gap-3"><div className="w-40"><StatusBadge status={s} /></div><div className="flex-1 h-2.5 rounded-full bg-sand"><div className="h-2.5 rounded-full bg-leaf-500" style={{ width: (data.by_status[s] / data.enquiries) * 100 + '%' }} /></div><span className="text-sm font-semibold w-8 text-right">{data.by_status[s]}</span></div>
          ))}</div>
        )}
      </Card>
    </div>
  );
}

function Verify() {
  const t = useT();
  const toast = useToast();
  const [filter, setFilter] = useState('pending');
  const { data, error, load } = useLoad(() => {
    let r = neon.from('sellers').select('*').order('updated_at', { ascending: false }).limit(200);
    if (filter) r = r.eq('verification_status', filter);
    return q(r);
  }, [filter]);
  const [note, setNote] = useState({});
  const decide = async (s, status) => {
    try { await q(neon.from('sellers').update({ verification_status: status, verification_note: note[s.id] || null }).eq('id', s.id)); toast(t('admin.saved')); load(); } catch (e) { toast(t(e.message), 'error'); }
  };
  return (
    <div>
      <div className="flex gap-2 mb-4"><Select value={filter} onChange={(e) => setFilter(e.target.value)} className="max-w-xs">{['pending', 'unverified', 'verified', 'rejected', ''].map((s) => <option key={s} value={s}>{s ? t('verify.' + s) : t('common.all')}</option>)}</Select></div>
      <ErrorBox error={error} onRetry={load} />
      {!data ? <Loading /> : data.length === 0 ? <Card><Empty icon={BadgeCheck} title={t('admin.nothing')} /></Card> : (
        <div className="space-y-3">{data.map((s) => (
          <Card key={s.id} className="p-4">
            <div className="flex items-start gap-3">
              <Avatar src={s.photo_url} name={s.name} size={48} />
              <div className="flex-1 min-w-0">
                <Link to={'/seller/' + s.id} className="font-bold text-forest-900 hover:underline">{s.name}</Link>
                <div className="text-xs text-muted">{t('role.' + s.seller_type)} · {[s.location_label, s.district, s.region].filter(Boolean).join(', ')} · {date(s.created_at)}</div>
                {s.bio && <p className="text-sm mt-1 line-clamp-2">{s.bio}</p>}
                {s.contact_phone && <div className="text-xs mt-1">{s.contact_phone}</div>}
              </div>
              <Badge tone={s.verification_status === 'verified' ? 'green' : s.verification_status === 'pending' ? 'gold' : s.verification_status === 'rejected' ? 'red' : 'gray'}>{t('verify.' + s.verification_status)}</Badge>
            </div>
            <div className="mt-3 flex flex-col sm:flex-row gap-2">
              <Input placeholder={t('admin.notePh')} value={note[s.id] ?? s.verification_note ?? ''} onChange={(e) => setNote({ ...note, [s.id]: e.target.value })} />
              <div className="flex gap-2 shrink-0">
                <Button onClick={() => decide(s, 'verified')}><BadgeCheck className="h-4 w-4" />{t('admin.approve')}</Button>
                <Button variant="outlineDanger" onClick={() => decide(s, 'rejected')}>{t('admin.reject')}</Button>
              </div>
            </div>
            <p className="text-[11px] text-muted mt-2">{t('admin.verifyHint')}</p>
          </Card>
        ))}</div>
      )}
    </div>
  );
}

function UsersTab() {
  const t = useT();
  const toast = useToast();
  const { user } = useSession();
  const [s, setS] = useState('');
  const [role, setRole] = useState('');
  const { data, error, load } = useLoad(() => {
    let r = neon.from('profiles').select('*').order('created_at', { ascending: false }).limit(300);
    if (role) r = r.eq('role', role);
    return q(r);
  }, [role]);
  const update = async (p, patch) => {
    if (p.id === user.id && (patch.role || patch.account_status)) return toast(t('admin.notSelf'), 'error');
    if (!confirm(t('admin.confirm'))) return;
    try { await q(neon.from('profiles').update(patch).eq('id', p.id)); toast(t('admin.saved')); load(); } catch (e) { toast(t(e.message), 'error'); }
  };
  const shown = (data || []).filter((p) => !s || (p.full_name + ' ' + (p.phone || '') + ' ' + (p.region || '')).toLowerCase().includes(s.toLowerCase()));
  return (
    <div>
      <div className="flex flex-col sm:flex-row gap-2 mb-4">
        <div className="relative flex-1"><Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted" /><Input value={s} onChange={(e) => setS(e.target.value)} placeholder={t('admin.searchUsers')} className="pl-9" /></div>
        <Select value={role} onChange={(e) => setRole(e.target.value)} className="sm:max-w-48"><option value="">{t('common.all')}</option>{['buyer', 'farmer', 'supplier', 'admin'].map((r) => <option key={r} value={r}>{t('role.' + r)}</option>)}</Select>
      </div>
      <ErrorBox error={error} onRetry={load} />
      {!data ? <Loading /> : (
        <Card className="divide-y divide-line/70">{shown.map((p) => (
          <div key={p.id} className="p-3 flex flex-col sm:flex-row sm:items-center gap-3">
            <div className="flex items-center gap-3 flex-1 min-w-0">
              <Avatar src={p.avatar_url} name={p.full_name} size={40} />
              <div className="min-w-0"><div className="font-semibold text-forest-900 truncate">{p.full_name}</div><div className="text-xs text-muted">{p.phone || '—'} · {p.region || '—'} · {date(p.created_at)}</div></div>
            </div>
            <div className="flex items-center gap-2">
              {p.account_status === 'suspended' && <Badge tone="red">{t('admin.suspended')}</Badge>}
              <Select value={p.role} onChange={(e) => update(p, { role: e.target.value })} className="h-9 w-36 text-sm">{['buyer', 'farmer', 'supplier', 'admin'].map((r) => <option key={r} value={r}>{t('role.' + r)}</option>)}</Select>
              <Button size="sm" variant={p.account_status === 'active' ? 'outlineDanger' : 'secondary'} onClick={() => update(p, { account_status: p.account_status === 'active' ? 'suspended' : 'active' })}>{p.account_status === 'active' ? t('admin.suspend') : t('admin.reactivate')}</Button>
              <Button size="sm" variant="ghost" onClick={() => navigate('/messages/' + p.id)}>{t('nav.messages')}</Button>
            </div>
          </div>
        ))}</Card>
      )}
    </div>
  );
}

function ListingsTab() {
  const t = useT();
  const toast = useToast();
  const [mod, setMod] = useState('');
  const [s, setS] = useState('');
  const { data, error, load } = useLoad(() => {
    let r = neon.from('products').select('*, seller:sellers(id,name)').order('created_at', { ascending: false }).limit(300);
    if (mod) r = r.eq('moderation', mod);
    return q(r);
  }, [mod]);
  const setModeration = async (p, moderation) => {
    const note = moderation === 'hidden' ? prompt(t('admin.hideReason')) : null;
    if (moderation === 'hidden' && note === null) return;
    try { await q(neon.from('products').update({ moderation, moderation_note: note || null }).eq('id', p.id)); toast(t('admin.saved')); load(); } catch (e) { toast(t(e.message), 'error'); }
  };
  const shown = (data || []).filter((p) => !s || (p.name + ' ' + (p.seller?.name || '')).toLowerCase().includes(s.toLowerCase()));
  return (
    <div>
      <div className="flex flex-col sm:flex-row gap-2 mb-4">
        <div className="relative flex-1"><Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted" /><Input value={s} onChange={(e) => setS(e.target.value)} placeholder={t('admin.searchListings')} className="pl-9" /></div>
        <Select value={mod} onChange={(e) => setMod(e.target.value)} className="sm:max-w-48"><option value="">{t('common.all')}</option><option value="approved">{t('admin.visible')}</option><option value="hidden">{t('product.hidden')}</option></Select>
      </div>
      <ErrorBox error={error} onRetry={load} />
      {!data ? <Loading /> : shown.length === 0 ? <Card><Empty icon={Package} title={t('admin.nothing')} /></Card> : (
        <div className="space-y-2">{shown.map((p) => (
          <Card key={p.id} className="p-3 flex items-center gap-3">
            <Img src={p.images?.[0]} className="h-14 w-14 rounded-xl shrink-0" />
            <div className="flex-1 min-w-0">
              <Link to={'/product/' + p.id} className="font-semibold text-forest-900 hover:underline truncate block">{p.name}</Link>
              <div className="text-xs text-muted truncate">{p.seller?.name} · {money(p.price)}/{p.unit} · {t('cat.' + p.category)}</div>
              {p.moderation_note && <div className="text-xs text-red-700 truncate">{p.moderation_note}</div>}
            </div>
            {p.moderation === 'approved'
              ? <Button size="sm" variant="outlineDanger" onClick={() => setModeration(p, 'hidden')}><EyeOff className="h-4 w-4" /><span className="hidden sm:inline">{t('admin.hide')}</span></Button>
              : <Button size="sm" variant="secondary" onClick={() => setModeration(p, 'approved')}><Eye className="h-4 w-4" /><span className="hidden sm:inline">{t('admin.restore')}</span></Button>}
          </Card>
        ))}</div>
      )}
    </div>
  );
}

function OrdersTab() {
  const t = useT();
  const [status, setStatus] = useState('');
  const { data, error, load } = useLoad(() => {
    let r = neon.from('enquiries').select('*').order('created_at', { ascending: false }).limit(300);
    if (status) r = r.eq('status', status);
    return q(r);
  }, [status]);
  return (
    <div>
      <Select value={status} onChange={(e) => setStatus(e.target.value)} className="max-w-xs mb-4"><option value="">{t('common.all')}</option>{STATUSES.map((s) => <option key={s} value={s}>{t('status.' + s)}</option>)}</Select>
      <ErrorBox error={error} onRetry={load} />
      {!data ? <Loading /> : data.length === 0 ? <Card><Empty icon={ClipboardList} title={t('admin.noOrders')} /></Card> : (
        <Card className="overflow-x-auto"><table className="w-full text-sm min-w-[640px]">
          <thead className="bg-sand/70 text-left text-xs text-muted"><tr><th className="p-3">Ref</th><th>{t('sales.item')}</th><th>{t('admin.buyer')}</th><th className="text-right">{t('order.estTotal')}</th><th>{t('admin.status')}</th><th>{t('sales.date')}</th></tr></thead>
          <tbody className="divide-y divide-line/70">{data.map((o) => (
            <tr key={o.id} className="hover:bg-leaf-50 cursor-pointer" onClick={() => navigate('/orders/' + o.id)}>
              <td className="p-3 font-mono text-xs">{o.ref}</td><td>{o.product_name}<div className="text-xs text-muted">{num(o.quantity)} {o.unit}</div></td><td>{o.buyer_name}</td>
              <td className="text-right font-semibold">{money(Number(o.agreed_price ?? o.unit_price) * Number(o.quantity))}</td><td><StatusBadge status={o.status} /></td><td className="whitespace-nowrap">{date(o.created_at)}</td>
            </tr>
          ))}</tbody>
        </table></Card>
      )}
    </div>
  );
}

const ICONS = ['wheat', 'carrot', 'apple', 'sprout', 'beef', 'egg', 'fish', 'package', 'flask', 'wrench', 'tractor', 'truck'];

function CategoriesTab() {
  const t = useT();
  const toast = useToast();
  const { data, error, load } = useLoad(() => q(neon.from('categories').select('*').order('sort')));
  const [v, setV] = useState({ id: '', kind: 'product', icon: 'sprout', sort: 200 });
  const save = async (c, patch) => { try { await q(neon.from('categories').update(patch).eq('id', c.id)); load(); } catch (e) { toast(t(e.message), 'error'); } };
  const add = async (e) => {
    e.preventDefault();
    if (!/^[a-z_]{2,40}$/.test(v.id)) return toast(t('admin.catIdHint'), 'error');
    try { await q(neon.from('categories').insert({ ...v, sort: Number(v.sort) })); setV({ id: '', kind: 'product', icon: 'sprout', sort: 200 }); load(); toast(t('admin.saved')); } catch (e2) { toast(t(e2.message), 'error'); }
  };
  if (error) return <ErrorBox error={error} onRetry={load} />;
  if (!data) return <Loading />;
  return (
    <div className="space-y-4">
      <Card className="divide-y divide-line/70">{data.map((c) => (
        <div key={c.id} className="p-3 flex items-center gap-3">
          <span className="h-10 w-10 rounded-xl bg-leaf-100 flex items-center justify-center"><CatIcon name={c.icon} className="h-5 w-5 text-forest-700" /></span>
          <div className="flex-1"><div className="font-semibold">{t('cat.' + c.id)}</div><div className="text-xs text-muted">{c.id} · {c.kind}</div></div>
          <Input type="number" className="w-20 h-9" defaultValue={c.sort} onBlur={(e) => Number(e.target.value) !== c.sort && save(c, { sort: Number(e.target.value) })} aria-label="Sort" />
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" className="h-5 w-5 accent-forest-700" checked={c.active} onChange={() => save(c, { active: !c.active })} />{t('admin.active')}</label>
        </div>
      ))}</Card>
      <Card className="p-4">
        <h2 className="t-h3 text-forest-900 mb-3">{t('admin.addCategory')}</h2>
        <form onSubmit={add} className="grid sm:grid-cols-5 gap-2 items-end">
          <Field label="ID" hint={t('admin.catIdHint')} className="sm:col-span-2"><Input value={v.id} onChange={(e) => setV({ ...v, id: e.target.value.toLowerCase() })} placeholder="e.g. spices" /></Field>
          <Field label={t('listing.type')}><Select value={v.kind} onChange={(e) => setV({ ...v, kind: e.target.value })}><option value="product">{t('listing.kind.product')}</option><option value="service">{t('listing.kind.service')}</option></Select></Field>
          <Field label="Icon"><Select value={v.icon} onChange={(e) => setV({ ...v, icon: e.target.value })}>{ICONS.map((i) => <option key={i}>{i}</option>)}</Select></Field>
          <Button type="submit"><Plus className="h-4 w-4" />{t('common.add')}</Button>
        </form>
        <p className="text-xs text-muted mt-2">{t('admin.catNameHint')}</p>
      </Card>
    </div>
  );
}

function ContentTab() {
  const t = useT();
  const toast = useToast();
  const { data, error, load } = useLoad(() => q(neon.from('articles').select('*').order('created_at', { ascending: false })));
  const [edit, setEdit] = useState(null);
  const del = async (a) => { if (!confirm(t('common.confirmDelete'))) return; try { await q(neon.from('articles').delete().eq('id', a.id)); load(); } catch (e) { toast(t(e.message), 'error'); } };
  if (error) return <ErrorBox error={error} onRetry={load} />;
  if (!data) return <Loading />;
  return (
    <div>
      <Button className="mb-4" onClick={() => setEdit({ slug: '', category: 'farming_guides', language: 'en', title: '', summary: '', body: '', read_minutes: 4, published: false, cover_url: '' })}><Plus className="h-4 w-4" />{t('admin.newArticle')}</Button>
      <Card className="divide-y divide-line/70">{data.map((a) => (
        <div key={a.id} className="p-3 flex items-center gap-3">
          <div className="flex-1 min-w-0"><div className="font-semibold truncate">{a.title}</div><div className="text-xs text-muted">{t('acat.' + a.category)} · {a.language} · {date(a.updated_at)}</div></div>
          <Badge tone={a.published ? 'green' : 'gray'}>{a.published ? t('admin.published') : t('admin.draft')}</Badge>
          <Button size="sm" variant="secondary" onClick={() => setEdit(a)} aria-label={t('common.edit')}><Pencil className="h-4 w-4" /></Button>
          <Button size="sm" variant="outlineDanger" onClick={() => del(a)} aria-label={t('common.delete')}><Trash2 className="h-4 w-4" /></Button>
        </div>
      ))}</Card>
      {edit && <ArticleEditor a={edit} onClose={() => setEdit(null)} onSaved={() => { setEdit(null); load(); toast(t('admin.saved')); }} />}
    </div>
  );
}

function ArticleEditor({ a, onClose, onSaved }) {
  const t = useT();
  const [v, setV] = useState({ ...a, summary: a.summary || '', cover_url: a.cover_url || '' });
  const [preview, setPreview] = useState(false);
  const [err, setErr] = useState(null);
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setV({ ...v, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value });
  const save = async () => {
    const slug = (v.slug || v.title).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 80);
    if (v.title.trim().length < 3 || !v.body.trim() || slug.length < 3) return setErr(t('val.required'));
    setBusy(true); setErr(null);
    const row = { slug, category: v.category, language: v.language, title: v.title.trim(), summary: v.summary.trim() || null, body: v.body, read_minutes: Number(v.read_minutes) || 4, published: !!v.published, cover_url: v.cover_url.trim() || null };
    try {
      if (a.id) await q(neon.from('articles').update(row).eq('id', a.id));
      else await q(neon.from('articles').insert(row));
      onSaved();
    } catch (e) { setErr(e); } finally { setBusy(false); }
  };
  return (
    <Modal open onClose={onClose} title={a.id ? t('admin.editArticle') : t('admin.newArticle')} footer={<><Button variant="secondary" onClick={() => setPreview(!preview)}>{preview ? t('common.edit') : t('admin.preview')}</Button><Button loading={busy} onClick={save}>{t('common.save')}</Button></>}>
      {preview ? <Markdown text={v.body} /> : (
        <div className="space-y-3">
          <Field label={t('admin.articleTitle')} required><Input value={v.title} onChange={set('title')} /></Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label={t('filter.category')}><Select value={v.category} onChange={set('category')}>{ARTICLE_CATEGORIES.map((c) => <option key={c} value={c}>{t('acat.' + c)}</option>)}</Select></Field>
            <Field label={t('nav.language')}><Select value={v.language} onChange={set('language')}>{['en', 'ak', 'fat', 'gaa', 'ee', 'dag', 'ha'].map((l) => <option key={l}>{l}</option>)}</Select></Field>
          </div>
          <Field label={t('admin.summary')}><Textarea rows={2} maxLength={400} value={v.summary} onChange={set('summary')} /></Field>
          <Field label={t('admin.body')} hint={t('admin.bodyHint')} required><Textarea rows={12} value={v.body} onChange={set('body')} className="font-mono text-sm" /></Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label={t('admin.minutes')}><Input type="number" min="1" value={v.read_minutes} onChange={set('read_minutes')} /></Field>
            <Field label={t('admin.slug')}><Input value={v.slug} onChange={set('slug')} placeholder="auto" /></Field>
          </div>
          <Field label={t('admin.coverUrl')}><Input value={v.cover_url} onChange={set('cover_url')} placeholder="https://" /></Field>
          <label className="flex items-center gap-2 font-semibold text-sm"><input type="checkbox" className="h-5 w-5 accent-forest-700" checked={!!v.published} onChange={set('published')} />{t('admin.publish')}</label>
          <ErrorBox error={err} />
        </div>
      )}
    </Modal>
  );
}

function AuditTab() {
  const t = useT();
  const { data, error, load } = useLoad(() => q(neon.from('audit_log').select('*').order('created_at', { ascending: false }).limit(200)));
  if (error) return <ErrorBox error={error} onRetry={load} />;
  if (!data) return <Loading />;
  if (!data.length) return <Card><Empty icon={ShieldCheck} title={t('admin.noAudit')} /></Card>;
  return (
    <Card className="overflow-x-auto"><table className="w-full text-sm min-w-[600px]">
      <thead className="bg-sand/70 text-left text-xs text-muted"><tr><th className="p-3">{t('sales.date')}</th><th>{t('admin.action')}</th><th>{t('admin.target')}</th><th>{t('admin.details')}</th></tr></thead>
      <tbody className="divide-y divide-line/70">{data.map((a) => (
        <tr key={a.id}><td className="p-3 whitespace-nowrap">{new Date(a.created_at).toLocaleString()}</td><td>{a.action}</td><td className="font-mono text-xs">{a.target_type}:{(a.target_id || '').slice(0, 8)}</td><td className="text-xs text-muted">{JSON.stringify(a.details)}</td></tr>
      ))}</tbody>
    </table></Card>
  );
}

function TranslationsTab() {
  const t = useT();
  const toast = useToast();
  const [lang, setLang] = useState('ak');
  const [s, setS] = useState('');
  const [missing, setMissing] = useState(false);
  const [limit, setLimit] = useState(60);
  const { data, error, load } = useLoad(() => q(neon.from('translations').select('key,text').eq('language', lang)), [lang]);
  const [draft, setDraft] = useState({});
  if (error) return <ErrorBox error={error} onRetry={load} />;
  if (!data) return <Loading />;
  const saved = Object.fromEntries(data.map((r) => [r.key, r.text]));
  const en = builtIn.en;
  const keys = Object.keys(en).filter((k) => {
    const cur = saved[k] ?? builtIn[lang]?.[k] ?? '';
    if (missing && cur) return false;
    const x = s.toLowerCase();
    return !x || k.toLowerCase().includes(x) || en[k].toLowerCase().includes(x) || cur.toLowerCase().includes(x);
  });
  const done = Object.keys(en).filter((k) => saved[k] ?? builtIn[lang]?.[k]).length;
  const save = async (k) => {
    const text = (draft[k] ?? '').trim();
    try {
      if (!text) await q(neon.from('translations').delete().eq('language', lang).eq('key', k));
      else await q(neon.from('translations').upsert({ language: lang, key: k, text }));
      toast(t('admin.saved')); setDraft((d) => { const n = { ...d }; delete n[k]; return n; }); load();
      window.dispatchEvent(new Event('jln:translations'));
    } catch (e) { toast(t(e.message), 'error'); }
  };
  return (
    <div>
      <div className="flex flex-col sm:flex-row gap-2 mb-3">
        <Select value={lang} onChange={(e) => { setLang(e.target.value); setDraft({}); }} className="sm:max-w-56">{LANGUAGES.map((l) => <option key={l.code} value={l.code}>{l.native} — {l.name}</option>)}</Select>
        <div className="relative flex-1"><Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted" /><Input value={s} onChange={(e) => setS(e.target.value)} placeholder={t('admin.searchText')} className="pl-9" /></div>
        <label className="flex items-center gap-2 text-sm font-semibold px-2"><input type="checkbox" className="h-5 w-5 accent-forest-700" checked={missing} onChange={(e) => setMissing(e.target.checked)} />{t('admin.missingOnly')}</label>
      </div>
      <p className="text-xs text-muted mb-3">{t('admin.translated', { done, total: Object.keys(en).length })} · {t('admin.translationsHint')}</p>
      <Card className="divide-y divide-line/70">
        {keys.slice(0, limit).map((k) => {
          const cur = saved[k] ?? builtIn[lang]?.[k] ?? '';
          const val = draft[k] ?? cur;
          return (
            <div key={k} className="p-3">
              <div className="text-[11px] font-mono text-muted">{k}{saved[k] != null && <Badge tone="gold" className="ml-2">{t('admin.edited')}</Badge>}</div>
              <div className="text-sm text-ink/80 mt-0.5">{en[k]}</div>
              <div className="mt-2 flex gap-2">
                <Input value={val} onChange={(e) => setDraft({ ...draft, [k]: e.target.value })} placeholder={t('admin.typeTranslation')} className="h-10" />
                <Button size="sm" className="h-10" disabled={draft[k] === undefined} onClick={() => save(k)}>{t('common.save')}</Button>
              </div>
            </div>
          );
        })}
      </Card>
      {keys.length > limit && <div className="flex justify-center mt-4"><Button variant="secondary" onClick={() => setLimit(limit + 60)}>{t('common.loadMore')}</Button></div>}
    </div>
  );
}
