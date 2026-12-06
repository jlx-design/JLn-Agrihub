import { useState } from 'react';
import { LogOut, BadgeCheck, Bell, Sprout, Wrench, KeyRound, Store, Download } from 'lucide-react';
import { useT, useI18n, LANGUAGES } from '../lib/i18n';
import { useSession } from '../lib/session';
import { navigate, Link } from '../lib/router';
import { neon, q, auth } from '../lib/neon';
import { BUYER_TYPES } from '../lib/config';
import { phoneOk } from '../lib/format';
import { Badge, Button, Card, ErrorBox, Field, Input, PageHeader, Select, Textarea, useToast } from '../components/ui';
import { AvatarPicker, CoverPicker, RegionSelect, SellerFields, validateSeller, sellerPayload } from '../components/forms';

export default function Profile() {
  const t = useT();
  const { user, profile, seller, isSeller, signOut } = useSession();
  return (
    <div className="max-w-3xl mx-auto px-4 pt-5 space-y-5">
      <PageHeader title={t('profile.title')} subtitle={user?.email} />
      <PersonalCard />
      {isSeller && seller && <SellerCard />}
      {!isSeller && profile?.role !== 'admin' && <BecomeSeller />}
      {isSeller && !seller && <BecomeSeller />}
      <PrefsCard />
      <Card className="p-5 space-y-3">
        <h2 className="font-bold text-forest-900">{t('profile.account')}</h2>
        <Link to="/saved" className="block text-sm font-semibold text-forest-800 hover:underline">{t('nav.saved')}</Link>
        <Link to="/orders" className="block text-sm font-semibold text-forest-800 hover:underline">{t('nav.orders')}</Link>
        <PasswordReset />
        <Button variant="outlineDanger" onClick={async () => { await signOut(); navigate('/'); }}><LogOut className="h-4 w-4" />{t('nav.signOut')}</Button>
      </Card>
    </div>
  );
}

function PersonalCard() {
  const t = useT();
  const toast = useToast();
  const { setLang } = useI18n();
  const { user, profile, refresh } = useSession();
  const [v, setV] = useState({ ...profile, phone: profile.phone || '', business_name: profile.business_name || '', delivery_address: profile.delivery_address || '' });
  const [err, setErr] = useState(null);
  const [busy, setBusy] = useState(false);
  const save = async (e) => {
    e.preventDefault();
    if (v.full_name.trim().length < 2) return setErr(t('val.name'));
    if (v.phone && !phoneOk(v.phone)) return setErr(t('val.phone'));
    setBusy(true); setErr(null);
    try {
      await q(neon.from('profiles').update({
        full_name: v.full_name.trim(), phone: v.phone.trim() || null, region: v.region || null, language: v.language, avatar_url: v.avatar_url || null,
        buyer_type: v.buyer_type || null, business_name: v.business_name.trim() || null, delivery_address: v.delivery_address.trim() || null,
      }).eq('id', user.id));
      setLang(v.language);
      await refresh();
      toast(t('common.saved'));
    } catch (e2) { setErr(e2); } finally { setBusy(false); }
  };
  return (
    <Card className="p-5">
      <form onSubmit={save} className="space-y-4" noValidate>
        <div className="flex items-center gap-4">
          <AvatarPicker value={v.avatar_url} name={v.full_name} onChange={(avatar_url) => setV({ ...v, avatar_url })} />
          <div><div className="font-bold text-lg text-forest-900">{profile.full_name}</div><Badge tone="green">{t('role.' + profile.role)}</Badge></div>
        </div>
        <Field label={t('form.fullName')} required><Input value={v.full_name} onChange={(e) => setV({ ...v, full_name: e.target.value })} /></Field>
        <div className="grid sm:grid-cols-2 gap-3">
          <Field label={t('form.phone')} hint={t('profile.phonePrivate')}><Input type="tel" value={v.phone} onChange={(e) => setV({ ...v, phone: e.target.value })} /></Field>
          <Field label={t('form.region')}><RegionSelect value={v.region} onChange={(region) => setV({ ...v, region })} /></Field>
        </div>
        <Field label={t('nav.language')}><Select value={v.language} onChange={(e) => setV({ ...v, language: e.target.value })}>{LANGUAGES.map((l) => <option key={l.code} value={l.code}>{l.native} — {l.name}</option>)}</Select></Field>
        {profile.role === 'buyer' && (
          <>
            <div className="grid sm:grid-cols-2 gap-3">
              <Field label={t('buyer.type')}><Select value={v.buyer_type || 'individual'} onChange={(e) => setV({ ...v, buyer_type: e.target.value })}>{BUYER_TYPES.map((b) => <option key={b} value={b}>{t('buyerType.' + b)}</option>)}</Select></Field>
              <Field label={t('buyer.business')}><Input value={v.business_name} onChange={(e) => setV({ ...v, business_name: e.target.value })} /></Field>
            </div>
            <Field label={t('buyer.address')} hint={t('profile.phonePrivate')}><Textarea rows={2} value={v.delivery_address} onChange={(e) => setV({ ...v, delivery_address: e.target.value })} /></Field>
          </>
        )}
        <ErrorBox error={err} />
        <Button type="submit" loading={busy}>{t('common.saveChanges')}</Button>
      </form>
    </Card>
  );
}

function SellerCard() {
  const t = useT();
  const toast = useToast();
  const { seller, profile, refresh } = useSession();
  const type = seller.seller_type;
  const [v, setV] = useState({ ...seller });
  const [errs, setErrs] = useState({});
  const [err, setErr] = useState(null);
  const [busy, setBusy] = useState(false);
  const save = async (e) => {
    e.preventDefault();
    const x = validateSeller(v, t); setErrs(x);
    if (Object.keys(x).length) return;
    setBusy(true); setErr(null);
    try { await q(neon.from('sellers').update(sellerPayload(v, type)).eq('id', seller.id)); await refresh(); toast(t('common.saved')); } catch (e2) { setErr(e2); } finally { setBusy(false); }
  };
  const requestVerify = async () => {
    try { await q(neon.from('sellers').update({ verification_status: 'pending' }).eq('id', seller.id)); await refresh(); toast(t('verify.requested')); } catch (e2) { toast(t(e2.message), 'error'); }
  };
  return (
    <Card className="p-5">
      <div className="flex items-start justify-between gap-3 mb-4">
        <div><h2 className="font-bold text-forest-900">{type === 'supplier' ? t('profile.business') : t('profile.farm')}</h2><p className="text-xs text-muted">{t('profile.publicNote')}</p></div>
        <Link to={'/seller/' + seller.id} className="text-sm font-semibold text-leaf-600 inline-flex items-center gap-1 shrink-0"><Store className="h-4 w-4" />{t('profile.viewPublic')}</Link>
      </div>
      <div className="rounded-2xl bg-sand/60 p-4 mb-4">
        <div className="flex items-center gap-2 font-semibold text-forest-900"><BadgeCheck className="h-5 w-5 text-leaf-600" />{t('verify.title')}: <Badge tone={seller.verification_status === 'verified' ? 'green' : seller.verification_status === 'pending' ? 'gold' : seller.verification_status === 'rejected' ? 'red' : 'gray'}>{t('verify.' + seller.verification_status)}</Badge></div>
        <p className="text-sm text-muted mt-1">{t('verify.explain')}</p>
        {seller.verification_note && <p className="text-sm mt-1 text-red-700">{seller.verification_note}</p>}
        {['unverified', 'rejected'].includes(seller.verification_status) && <Button size="sm" className="mt-3" onClick={requestVerify}>{t('verify.request')}</Button>}
      </div>
      <form onSubmit={save} className="space-y-4" noValidate>
        <div className="flex items-end gap-4">
          <AvatarPicker value={v.photo_url} name={v.name} kind="profile" onChange={(photo_url) => setV({ ...v, photo_url })} size={72} />
          <div className="flex-1"><CoverPicker value={v.cover_url} onChange={(cover_url) => setV({ ...v, cover_url })} /></div>
        </div>
        <SellerFields v={v} set={(p) => setV({ ...v, ...p })} type={type} errs={errs} />
        <ErrorBox error={err} />
        <Button type="submit" loading={busy}>{t('common.saveChanges')}</Button>
      </form>
    </Card>
  );
}

function BecomeSeller() {
  const t = useT();
  const toast = useToast();
  const { user, profile, refresh } = useSession();
  const [type, setType] = useState(null);
  const [v, setV] = useState({ region: profile.region || '' });
  const [errs, setErrs] = useState({});
  const [err, setErr] = useState(null);
  const [busy, setBusy] = useState(false);
  const save = async (e) => {
    e.preventDefault();
    const x = validateSeller(v, t); setErrs(x);
    if (Object.keys(x).length) return;
    setBusy(true); setErr(null);
    try {
      if (profile.role !== 'admin') await q(neon.from('profiles').update({ role: type }).eq('id', user.id));
      await q(neon.from('sellers').insert(sellerPayload(v, type)));
      await refresh();
      toast(t('profile.sellerCreated'));
      navigate('/farm');
    } catch (e2) { setErr(e2); } finally { setBusy(false); }
  };
  return (
    <Card className="p-5">
      <h2 className="font-bold text-forest-900">{t('profile.becomeSeller')}</h2>
      <p className="text-sm text-muted mt-1">{t('profile.becomeSellerText')}</p>
      {!type ? (
        <div className="mt-4 grid grid-cols-2 gap-2">
          <Button variant="soft" onClick={() => setType('farmer')}><Sprout className="h-4 w-4" />{t('welcome.farmer')}</Button>
          <Button variant="soft" onClick={() => setType('supplier')}><Wrench className="h-4 w-4" />{t('welcome.supplier')}</Button>
        </div>
      ) : (
        <form onSubmit={save} className="mt-4 space-y-4" noValidate>
          <SellerFields v={v} set={(p) => setV({ ...v, ...p })} type={type} errs={errs} />
          <ErrorBox error={err} />
          <div className="flex gap-2"><Button variant="secondary" onClick={() => setType(null)}>{t('common.cancel')}</Button><Button type="submit" loading={busy}>{t('profile.createSeller')}</Button></div>
        </form>
      )}
    </Card>
  );
}

function PrefsCard() {
  const t = useT();
  const toast = useToast();
  const { user, profile, refresh } = useSession();
  const keys = ['notify_enquiries', 'notify_messages', 'notify_listings', 'notify_account'];
  const toggle = async (k) => {
    try { await q(neon.from('profiles').update({ [k]: !profile[k] }).eq('id', user.id)); await refresh(); toast(t('common.saved')); } catch (e) { toast(t(e.message), 'error'); }
  };
  return (
    <Card className="p-5">
      <h2 className="font-bold text-forest-900 flex items-center gap-2"><Bell className="h-5 w-5 text-leaf-600" />{t('prefs.title')}</h2>
      <p className="text-xs text-muted mt-1 mb-3">{t('prefs.hint')}</p>
      <div className="space-y-2">
        {keys.map((k) => (
          <label key={k} className="flex items-center justify-between gap-3 rounded-xl border border-line p-3 cursor-pointer">
            <span className="text-sm font-semibold">{t('prefs.' + k)}</span>
            <input type="checkbox" role="switch" className="h-5 w-5 accent-forest-700" checked={!!profile[k]} onChange={() => toggle(k)} />
          </label>
        ))}
      </div>
    </Card>
  );
}

function PasswordReset() {
  const t = useT();
  const toast = useToast();
  const { user } = useSession();
  const [busy, setBusy] = useState(false);
  const go = async () => {
    setBusy(true);
    try {
      const base = window.location.href.split('#')[0].split('?')[0];
      await auth.requestPasswordReset({ email: user.email, redirectTo: base + '#/reset' });
      toast(t('auth.resetSent'));
    } catch (e) { toast(t(e.message || 'err.generic'), 'error'); } finally { setBusy(false); }
  };
  return <Button variant="secondary" loading={busy} onClick={go}><KeyRound className="h-4 w-4" />{t('profile.changePassword')}</Button>;
}
