import { useEffect, useMemo, useState } from 'react';
import { Users, Eye, MousePointerClick, UserPlus, Package, ClipboardList, MessageCircle, Star, Smartphone, Download, Search, Trash2, BadgeCheck } from 'lucide-react';
import { useT, LANGUAGES } from '../lib/i18n';
import { useSession } from '../lib/session';
import { navigate } from '../lib/router';
import { neon, q } from '../lib/neon';
import { date, num } from '../lib/format';
import { THEMES, getThemeId } from '../lib/theme';
import { useSettings } from '../lib/settings';
import { ThemeGrid } from '../components/ThemePicker';
import { Avatar, Badge, Button, Card, ErrorBox, Field, Input, Loading, Select, Stat, Textarea, useToast, cx } from '../components/ui';

function useLoad(fn, deps = []) {
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);
  const load = async () => { setError(null); try { setData(await fn()); } catch (e) { setError(e); } };
  useEffect(() => { load(); }, deps);
  return { data, error, load, setData };
}

// ---------- tiny chart helpers (inline SVG, follows the active theme) ----------
function Bars({ rows, valueKey = 'n', second, height = 120 }) {
  const max = Math.max(1, ...rows.map((r) => Math.max(r[valueKey] || 0, second ? r[second] || 0 : 0)));
  const w = Math.max(rows.length * 12, 60);
  return (
    <div>
      <svg viewBox={`0 0 ${w} ${height}`} preserveAspectRatio="none" className="w-full h-32" role="img">
        {rows.map((r, i) => {
          const h = ((r[valueKey] || 0) / max) * (height - 6);
          const h2 = second ? ((r[second] || 0) / max) * (height - 6) : 0;
          return (
            <g key={r.d}>
              <rect x={i * 12 + 1} y={height - h} width={10} height={h} rx="2" style={{ fill: 'var(--color-leaf-500)' }}><title>{r.d}: {r[valueKey] || 0}</title></rect>
              {second && <rect x={i * 12 + 3.5} y={height - h2} width={5} height={h2} rx="1.5" style={{ fill: 'var(--color-forest-800)' }} />}
            </g>
          );
        })}
      </svg>
      <div className="flex justify-between text-[10px] text-muted mt-1"><span>{rows[0]?.d?.slice(5)}</span><span>{rows[rows.length - 1]?.d?.slice(5)}</span></div>
    </div>
  );
}

function HBars({ rows, empty }) {
  const list = rows.filter((r) => r.n > 0);
  const max = Math.max(1, ...list.map((r) => r.n));
  if (!list.length) return <p className="text-sm text-muted py-2">{empty}</p>;
  return (
    <ul className="space-y-2">
      {list.map((r) => (
        <li key={r.label}>
          <div className="flex justify-between text-[13px] gap-3"><span className="truncate text-forest-900">{r.label}</span><span className="font-semibold text-forest-900 shrink-0">{num(r.n)}</span></div>
          <div className="h-2 rounded-full bg-sand mt-1 overflow-hidden"><div className="h-full rounded-full" style={{ width: Math.max(4, (r.n / max) * 100) + '%', background: 'var(--color-leaf-500)' }} /></div>
        </li>
      ))}
    </ul>
  );
}

const obj = (o) => Object.entries(o || {}).map(([label, n]) => ({ label, n: Number(n) }));
const sum = (rows, k = 'n') => rows.reduce((a, r) => a + (r[k] || 0), 0);

export function AnalyticsTab() {
  const t = useT();
  const [days, setDays] = useState(30);
  const { data, error, load } = useLoad(() => q(neon.rpc('admin_analytics', { p_days: days })), [days]);
  if (error) return <ErrorBox error={error} onRetry={load} />;
  if (!data) return <Loading />;
  const lang = (c) => LANGUAGES.find((l) => l.code === c)?.native || c;
  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3">
        <p className="text-sm text-muted">{t('an.note')}</p>
        <Select value={days} onChange={(e) => setDays(Number(e.target.value))} className="max-w-36 shrink-0">{[7, 30, 90, 365].map((d) => <option key={d} value={d}>{t('an.lastDays', { n: d })}</option>)}</Select>
      </div>
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <Stat label={t('an.visitors')} value={data.visitors} icon={Eye} />
        <Stat label={t('an.today')} value={data.visitors_today} icon={Eye} tone="gold" />
        <Stat label={t('an.views')} value={data.page_views} icon={MousePointerClick} />
        <Stat label={t('an.signedIn')} value={data.signed_in_visitors} icon={Users} />
        <Stat label={t('an.accounts')} value={data.accounts_total} icon={Users} />
        <Stat label={t('an.newUsers')} value={data.new_users} icon={UserPlus} tone="gold" />
        <Stat label={t('an.listings')} value={data.listings} icon={Package} />
        <Stat label={t('an.orders')} value={data.orders_total} icon={ClipboardList} />
        <Stat label={t('an.messages')} value={data.messages} icon={MessageCircle} />
        <Stat label={t('an.reviews')} value={data.reviews} icon={Star} />
        <Stat label={t('an.avgRating')} value={data.avg_rating} icon={Star} />
        <Stat label={t('an.suspended')} value={data.suspended} icon={Users} />
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        <Card className="p-5"><h2 className="t-h3 text-forest-900 mb-1">{t('an.visitsChart')}</h2><p className="text-xs text-muted mb-3">{t('an.visitsHint')}</p><Bars rows={data.visits_by_day} valueKey="views" second="visitors" /></Card>
        <Card className="p-5"><h2 className="t-h3 text-forest-900 mb-1">{t('an.signupsChart')}</h2><p className="text-xs text-muted mb-3">{t('an.total', { n: sum(data.signups_by_day) })}</p><Bars rows={data.signups_by_day} /></Card>
        <Card className="p-5"><h2 className="t-h3 text-forest-900 mb-1">{t('an.ordersChart')}</h2><p className="text-xs text-muted mb-3">{t('an.total', { n: sum(data.orders_by_day) })}</p><Bars rows={data.orders_by_day} /></Card>
        <Card className="p-5"><h2 className="t-h3 text-forest-900 mb-3">{t('an.topPages')}</h2><HBars rows={data.top_pages.map((r) => ({ label: r.path, n: r.n }))} empty={t('an.noData')} /></Card>
        <Card className="p-5"><h2 className="t-h3 text-forest-900 mb-3">{t('an.byRole')}</h2><HBars rows={obj(data.by_role).map((r) => ({ ...r, label: t('role.' + r.label) }))} empty={t('an.noData')} /></Card>
        <Card className="p-5"><h2 className="t-h3 text-forest-900 mb-3">{t('an.sellers')}</h2><HBars rows={obj(data.sellers_by_status).map((r) => ({ ...r, label: t('verify.' + r.label) }))} empty={t('an.noData')} /></Card>
        <Card className="p-5"><h2 className="t-h3 text-forest-900 mb-3">{t('an.devices')}</h2><HBars rows={obj(data.devices)} empty={t('an.noData')} /></Card>
        <Card className="p-5"><h2 className="t-h3 text-forest-900 mb-3">{t('an.languages')}</h2><HBars rows={obj(data.languages).map((r) => ({ ...r, label: lang(r.label) }))} empty={t('an.noData')} /></Card>
        <Card className="p-5"><h2 className="t-h3 text-forest-900 mb-3">{t('an.orderStatus')}</h2><HBars rows={obj(data.orders_by_status).map((r) => ({ ...r, label: t('status.' + r.label) }))} empty={t('an.noData')} /></Card>
        <Card className="p-5"><h2 className="t-h3 text-forest-900 mb-3">{t('an.categories')}</h2><HBars rows={data.listings_by_category.map((r) => ({ label: r.name || '—', n: r.n }))} empty={t('an.noData')} /></Card>
        <Card className="p-5 lg:col-span-2"><h2 className="t-h3 text-forest-900 mb-3">{t('an.regions')}</h2><HBars rows={data.top_regions.map((r) => ({ label: r.name, n: r.n }))} empty={t('an.noData')} /></Card>
      </div>
    </div>
  );
}

// ---------- Users ----------
const ROLES = ['buyer', 'farmer', 'supplier', 'admin'];
function csvCell(v) { const s = String(v ?? ''); return /[",\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; }

export function UsersPro() {
  const t = useT();
  const toast = useToast();
  const { user } = useSession();
  const [s, setS] = useState('');
  const [role, setRole] = useState('');
  const [status, setStatus] = useState('');
  const { data, error, load } = useLoad(() => q(neon.rpc('admin_users')));
  const update = async (p, patch) => {
    if (p.id === user.id && (patch.role || patch.account_status)) return toast(t('admin.notSelf'), 'error');
    if (!confirm(t('admin.confirm'))) return;
    try { await q(neon.from('profiles').update(patch).eq('id', p.id)); toast(t('admin.saved')); load(); } catch (e) { toast(t(e.message), 'error'); }
  };
  const shown = useMemo(() => (data || []).filter((p) => (!role || p.role === role) && (!status || p.account_status === status) &&
    (!s || [p.full_name, p.email, p.phone, p.region].join(' ').toLowerCase().includes(s.toLowerCase()))), [data, s, role, status]);
  const exportCsv = () => {
    const rows = [['Name', 'Email', 'Phone', 'Region', 'Role', 'Status', 'Seller approval', 'Joined', 'Last active'], ...shown.map((p) => [p.full_name, p.email, p.phone, p.region, p.role, p.account_status, p.seller_status, p.created_at, p.last_seen])];
    const blob = new Blob([rows.map((r) => r.map(csvCell).join(',')).join('\n')], { type: 'text/csv' });
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'jln-agrihub-users.csv'; a.click(); URL.revokeObjectURL(a.href);
  };
  return (
    <div>
      <div className="flex flex-col sm:flex-row gap-2 mb-3">
        <div className="relative flex-1"><Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted" /><Input value={s} onChange={(e) => setS(e.target.value)} placeholder={t('users.search')} className="pl-9" /></div>
        <Select value={role} onChange={(e) => setRole(e.target.value)} className="sm:max-w-40"><option value="">{t('common.all')}</option>{ROLES.map((r) => <option key={r} value={r}>{t('role.' + r)}</option>)}</Select>
        <Select value={status} onChange={(e) => setStatus(e.target.value)} className="sm:max-w-40"><option value="">{t('users.anyStatus')}</option><option value="active">{t('users.active')}</option><option value="suspended">{t('admin.suspended')}</option></Select>
        <Button variant="secondary" onClick={exportCsv} disabled={!shown.length}><Download className="h-4 w-4" />CSV</Button>
      </div>
      <p className="text-xs text-muted mb-2">{t('users.count', { n: shown.length })}</p>
      <ErrorBox error={error} onRetry={load} />
      {!data ? <Loading /> : (
        <Card className="divide-y divide-line/70">{shown.map((p) => (
          <div key={p.id} className="p-3 flex flex-col lg:flex-row lg:items-center gap-3">
            <div className="flex items-center gap-3 flex-1 min-w-0">
              <Avatar src={p.avatar_url} name={p.full_name} size={40} />
              <div className="min-w-0">
                <div className="font-semibold text-forest-900 truncate flex items-center gap-1.5">{p.full_name}{p.seller_status === 'verified' && <BadgeCheck className="h-4 w-4 text-leaf-600 shrink-0" />}</div>
                <div className="text-xs text-muted truncate">{p.email || '—'}</div>
                <div className="text-xs text-muted">{p.phone || '—'} · {p.region || '—'} · {t('users.joined')} {date(p.created_at)}{p.last_seen ? ' · ' + t('users.lastActive') + ' ' + date(p.last_seen) : ''}</div>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {p.account_status === 'suspended' && <Badge tone="red">{t('admin.suspended')}</Badge>}
              {p.seller_status && p.seller_status !== 'verified' && <Badge tone={p.seller_status === 'pending' ? 'gold' : 'gray'}>{t('verify.' + p.seller_status)}</Badge>}
              <Select value={p.role} onChange={(e) => update(p, { role: e.target.value })} className="h-9 w-32 text-sm">{ROLES.map((r) => <option key={r} value={r}>{t('role.' + r)}</option>)}</Select>
              <Button size="sm" variant={p.account_status === 'active' ? 'outlineDanger' : 'secondary'} onClick={() => update(p, { account_status: p.account_status === 'active' ? 'suspended' : 'active' })}>{p.account_status === 'active' ? t('admin.suspend') : t('admin.reactivate')}</Button>
              <Button size="sm" variant="ghost" onClick={() => navigate('/messages/' + p.id)}>{t('nav.messages')}</Button>
            </div>
          </div>
        ))}{!shown.length && <p className="p-6 text-center text-sm text-muted">{t('users.none')}</p>}</Card>
      )}
    </div>
  );
}

// ---------- Reviews moderation ----------
export function ReviewsTab() {
  const t = useT();
  const toast = useToast();
  const { data, error, load } = useLoad(() => q(neon.from('reviews').select('*, sellers(name)').order('created_at', { ascending: false }).limit(200)));
  const remove = async (r) => {
    if (!confirm(t('reviews.confirmDelete'))) return;
    try { await q(neon.from('reviews').delete().eq('id', r.id)); toast(t('admin.saved')); load(); } catch (e) { toast(t(e.message), 'error'); }
  };
  if (error) return <ErrorBox error={error} onRetry={load} />;
  if (!data) return <Loading />;
  return (
    <Card className="divide-y divide-line/70">
      {data.map((r) => (
        <div key={r.id} className="p-4 flex items-start gap-3">
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 text-sm"><span className="font-semibold text-forest-900">{r.author_name || '—'}</span><span className="text-muted">→ {r.sellers?.name || '—'}</span><span className="text-gold-600 font-semibold">{'★'.repeat(r.rating)}</span></div>
            <p className="text-sm text-ink/80 mt-1 break-words">{r.comment || '—'}</p>
            <p className="text-xs text-muted mt-1">{date(r.created_at)}</p>
          </div>
          <Button size="sm" variant="outlineDanger" onClick={() => remove(r)}><Trash2 className="h-4 w-4" /></Button>
        </div>
      ))}
      {!data.length && <p className="p-6 text-center text-sm text-muted">{t('reviews.none')}</p>}
    </Card>
  );
}

// ---------- Site settings ----------
async function saveSetting(key, value) {
  await q(neon.from('app_settings').upsert({ key, value, updated_at: new Date().toISOString() }, { onConflict: 'key' }));
  window.dispatchEvent(new Event('jln:settings'));
}

export function SettingsTab() {
  const t = useT();
  const toast = useToast();
  const settings = useSettings();
  const [theme, setThemeId] = useState(null);
  const [ann, setAnn] = useState(null);
  useEffect(() => { if (theme === null && settings.theme) setThemeId(settings.theme.default || 'classic'); if (ann === null && settings.announcement) setAnn(settings.announcement); }, [settings]);
  if (theme === null || ann === null) return <Loading />;
  const save = async (key, value) => { try { await saveSetting(key, value); toast(t('admin.saved')); } catch (e) { toast(t(e.message), 'error'); } };
  return (
    <div className="space-y-4">
      <Card className="p-5">
        <h2 className="t-h3 text-forest-900">{t('settings.theme')}</h2>
        <p className="text-sm text-muted mt-1 mb-4">{t('settings.themeText')}</p>
        <ThemeGrid value={theme} onPick={setThemeId} />
        <div className="mt-4 flex items-center gap-3"><Button onClick={() => save('theme', { default: theme })}>{t('common.save')}</Button><span className="text-xs text-muted">{t('settings.themeHint')}</span></div>
      </Card>
      <Card className="p-5">
        <h2 className="t-h3 text-forest-900">{t('settings.announce')}</h2>
        <p className="text-sm text-muted mt-1 mb-4">{t('settings.announceText')}</p>
        <label className="flex items-center gap-2 text-sm font-medium text-forest-900 mb-3"><input type="checkbox" checked={!!ann.enabled} onChange={(e) => setAnn({ ...ann, enabled: e.target.checked })} className="h-4 w-4 accent-[var(--color-leaf-600)]" />{t('settings.announceOn')}</label>
        <Field label={t('settings.announceMsg')}><Textarea rows={2} maxLength={200} value={ann.text || ''} onChange={(e) => setAnn({ ...ann, text: e.target.value })} /></Field>
        <div className="mt-3"><Button onClick={() => save('announcement', { enabled: !!ann.enabled, text: (ann.text || '').trim() })}>{t('common.save')}</Button></div>
      </Card>
    </div>
  );
}
