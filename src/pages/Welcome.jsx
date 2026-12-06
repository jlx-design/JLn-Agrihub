import { useEffect, useState } from 'react';
import { Sprout, ShoppingBag, Wrench, ArrowRight, ArrowLeft } from 'lucide-react';
import { useT, useI18n, LANGUAGES } from '../lib/i18n';
import { useSession } from '../lib/session';
import { navigate } from '../lib/router';
import { neon, q } from '../lib/neon';
import { BUYER_TYPES } from '../lib/config';
import { phoneOk } from '../lib/format';
import { Button, ErrorBox, Field, Input, Logo, Select, Spinner, cx } from '../components/ui';
import { RegionSelect, SellerFields, validateSeller, sellerPayload } from '../components/forms';

export default function Welcome({ query }) {
  const t = useT();
  const { lang, setLang } = useI18n();
  const { user, profile, refresh } = useSession();
  let pre = null;
  try { pre = localStorage.getItem('jln.role'); } catch { /* ignore */ }
  const [step, setStep] = useState(profile ? 2 : 1);
  const [role, setRole] = useState(profile?.role && profile.role !== 'admin' ? profile.role : (['farmer', 'buyer', 'supplier'].includes(pre) ? pre : ''));
  const [v, setV] = useState({ full_name: profile?.full_name || user?.name || '', phone: profile?.phone || '', region: profile?.region || '', buyer_type: 'individual', business_name: '' });
  const [sv, setSv] = useState({ region: '' });
  const [errs, setErrs] = useState({});
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState(null);
  const next = query.next ? decodeURIComponent(query.next) : null;
  const [admin, setAdmin] = useState(false);
  const [checking, setChecking] = useState(true);
  const [adminNote, setAdminNote] = useState('');
  useEffect(() => {
    if (!user) return undefined;
    let live = true;
    const check = async (left) => {
      let res = null;
      try { res = await neon.rpc('is_bootstrap_admin'); } catch (e) { res = { error: e }; }
      if (!live) return;
      if (res?.data === true) { setAdmin(true); setRole('buyer'); setStep(2); setChecking(false); return; }
      if (res?.error && left > 0) { setTimeout(() => check(left - 1), 800); return; }
      if (res?.error) setAdminNote(String(res.error.message || res.error));
      setChecking(false);
    };
    check(3);
    return () => { live = false; };
  }, [user?.id]);

  const roles = [
    { id: 'farmer', icon: Sprout, title: t('welcome.farmer'), text: t('welcome.farmerText') },
    { id: 'buyer', icon: ShoppingBag, title: t('welcome.buyer'), text: t('welcome.buyerText') },
    { id: 'supplier', icon: Wrench, title: t('welcome.supplier'), text: t('welcome.supplierText') },
  ];
  const seller = !admin && (role === 'farmer' || role === 'supplier');

  const finish = async (e) => {
    e.preventDefault();
    const x = {};
    if (v.full_name.trim().length < 2) x.full_name = t('val.name');
    if (v.phone && !phoneOk(v.phone)) x.phone = t('val.phone');
    if (!v.region) x.region = t('val.region');
    const sx = seller ? validateSeller({ ...sv, region: sv.region || v.region }, t) : {};
    setErrs({ ...x, ...Object.fromEntries(Object.entries(sx).map(([k, val]) => ['s_' + k, val])) });
    if (Object.keys(x).length || Object.keys(sx).length) return;
    setBusy(true); setErr(null);
    try {
      const row = {
        full_name: v.full_name.trim(), phone: v.phone.trim() || null, region: v.region, role, language: lang,
        buyer_type: role === 'buyer' ? v.buyer_type : null, business_name: role === 'buyer' ? v.business_name.trim() || null : null,
      };
      if (profile) await q(neon.from('profiles').update(row).eq('id', user.id));
      else await q(neon.from('profiles').insert(row));
      if (seller) {
        const existing = await q(neon.from('sellers').select('id').eq('user_id', user.id).limit(1));
        const payload = sellerPayload({ ...sv, region: sv.region || v.region, contact_phone: sv.contact_phone || '' }, role);
        if (existing[0]) await q(neon.from('sellers').update(payload).eq('id', existing[0].id));
        else await q(neon.from('sellers').insert(payload));
      }
      try { localStorage.removeItem('jln.role'); } catch { /* ignore */ }
      const s = await refresh();
      navigate(next || (s.profile?.role === 'admin' ? '/admin' : s.profile?.role === 'farmer' || s.profile?.role === 'supplier' ? '/farm' : '/'), { replace: true });
    } catch (e2) { setErr(e2); } finally { setBusy(false); }
  };

  if (user && checking) return <div className="min-h-[60vh] grid place-items-center"><Spinner className="h-7 w-7" /></div>;
  return (
    <div className="min-h-dvh max-w-xl mx-auto px-5 py-6">
      <div className="flex items-center justify-between">
        <Logo size={36} />
        <select value={lang} onChange={(e) => setLang(e.target.value)} className="h-9 rounded-full border border-line bg-white px-3 text-sm font-semibold" aria-label={t('nav.language')}>
          {LANGUAGES.map((l) => <option key={l.code} value={l.code}>{l.native}</option>)}
        </select>
      </div>
      <div className="mt-6 flex gap-1.5" aria-hidden>{[1, 2].map((i) => <span key={i} className={cx('h-1.5 flex-1 rounded-full', step >= i ? 'bg-leaf-500' : 'bg-line')} />)}</div>

      {step === 1 ? (
        <div className="mt-8">
          <h1 className="t-h1 text-forest-900">{t('welcome.title')}</h1>
          <p className="t-small text-muted mt-1.5">{t('welcome.subtitle')}</p>
          <div className="mt-6 space-y-3">
            {roles.map((r) => (
              <button key={r.id} onClick={() => setRole(r.id)} aria-pressed={role === r.id}
                className={cx('w-full text-left rounded-3xl border-2 p-4 flex gap-4 items-center transition bg-white', role === r.id ? 'border-leaf-500 bg-leaf-50 shadow-card' : 'border-line hover:border-leaf-200')}>
                <span className={cx('h-14 w-14 rounded-2xl flex items-center justify-center shrink-0', role === r.id ? 'bg-forest-800 text-gold-400' : 'bg-leaf-100 text-forest-700')}><r.icon className="h-7 w-7" /></span>
                <span><span className="block font-bold text-forest-900 text-lg">{r.title}</span><span className="block text-sm text-muted">{r.text}</span></span>
              </button>
            ))}
          </div>
          <Button size="lg" className="w-full mt-6" disabled={!role} onClick={() => setStep(2)}>{t('common.continue')}<ArrowRight className="h-5 w-5" /></Button>
          {adminNote && <p className="mt-3 text-xs text-muted break-words">Admin check failed: {adminNote}</p>}
        </div>
      ) : (
        <form onSubmit={finish} className="mt-8 space-y-4" noValidate>
          {admin ? (
            <div className="rounded-2xl bg-gold-100 border border-gold-400/50 p-4">
              <h1 className="t-h1 text-forest-900">{t('welcome.adminTitle')}</h1>
              <p className="t-small text-ink/75 mt-1">{t('welcome.adminText')}</p>
            </div>
          ) : (
            <>
              <button type="button" onClick={() => setStep(1)} className="inline-flex items-center gap-1 text-sm font-semibold text-leaf-600"><ArrowLeft className="h-4 w-4" />{t('welcome.changeRole')}</button>
              <h1 className="t-h1 text-forest-900">{t('welcome.details')}</h1>
            </>
          )}
          <Field label={t('form.fullName')} error={errs.full_name} required><Input value={v.full_name} onChange={(e) => setV({ ...v, full_name: e.target.value })} autoComplete="name" /></Field>
          <div className="grid sm:grid-cols-2 gap-3">
            <Field label={t('form.phone')} hint={t('welcome.phoneHint')} error={errs.phone}><Input type="tel" value={v.phone} onChange={(e) => setV({ ...v, phone: e.target.value })} autoComplete="tel" /></Field>
            <Field label={t('form.region')} error={errs.region} required><RegionSelect value={v.region} onChange={(region) => setV({ ...v, region })} /></Field>
          </div>
          {role === 'buyer' && !admin && (
            <div className="grid sm:grid-cols-2 gap-3">
              <Field label={t('buyer.type')}><Select value={v.buyer_type} onChange={(e) => setV({ ...v, buyer_type: e.target.value })}>{BUYER_TYPES.map((b) => <option key={b} value={b}>{t('buyerType.' + b)}</option>)}</Select></Field>
              <Field label={t('buyer.business')}><Input value={v.business_name} onChange={(e) => setV({ ...v, business_name: e.target.value })} /></Field>
            </div>
          )}
          {seller && (
            <div className="rounded-3xl bg-white border border-line p-4 sm:p-5">
              <h2 className="t-h3 text-forest-900 mb-3">{role === 'supplier' ? t('welcome.businessDetails') : t('welcome.farmDetails')}</h2>
              <SellerFields v={{ ...sv, region: sv.region || v.region }} set={(p) => setSv({ ...sv, ...p })} type={role}
                errs={{ name: errs.s_name, region: errs.s_region, contact_phone: errs.s_contact_phone }} />
            </div>
          )}
          <ErrorBox error={err} />
          <Button type="submit" size="lg" className="w-full" loading={busy}>{t('welcome.finish')}</Button>
        </form>
      )}
    </div>
  );
}
