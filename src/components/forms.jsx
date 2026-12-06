import { useRef, useState } from 'react';
import { Camera, ImagePlus, X } from 'lucide-react';
import { useT } from '../lib/i18n';
import { uploadImage } from '../lib/neon';
import { REGIONS, FARM_TYPES } from '../lib/config';
import { phoneOk } from '../lib/format';
import { Avatar, Field, Input, Select, Spinner, Textarea, cx, useToast, Img } from './ui';

export function RegionSelect({ value, onChange, required, allowEmpty = true }) {
  const t = useT();
  return (
    <Select value={value || ''} onChange={(e) => onChange(e.target.value)} required={required}>
      {allowEmpty && <option value="">{t('form.chooseRegion')}</option>}
      {REGIONS.map((r) => <option key={r.name} value={r.name}>{r.name}</option>)}
    </Select>
  );
}

export function AvatarPicker({ value, name, onChange, kind = 'profile', size = 88 }) {
  const t = useT();
  const toast = useToast();
  const ref = useRef();
  const [busy, setBusy] = useState(false);
  const pick = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setBusy(true);
    try { onChange(await uploadImage(file, kind, 600)); } catch (err) { toast(t(err.message), 'error'); } finally { setBusy(false); }
  };
  return (
    <div className="relative inline-block">
      <Avatar src={value} name={name} size={size} />
      <button type="button" onClick={() => ref.current.click()} className="absolute bottom-0 right-0 h-9 w-9 rounded-full bg-forest-800 text-cream flex items-center justify-center shadow" aria-label={t('form.changePhoto')}>
        {busy ? <Spinner className="h-4 w-4 text-cream" /> : <Camera className="h-4 w-4" />}
      </button>
      <input ref={ref} type="file" accept="image/*" className="hidden" onChange={pick} />
    </div>
  );
}

export function CoverPicker({ value, onChange }) {
  const t = useT();
  const toast = useToast();
  const ref = useRef();
  const [busy, setBusy] = useState(false);
  const pick = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setBusy(true);
    try { onChange(await uploadImage(file, 'cover', 1600)); } catch (err) { toast(t(err.message), 'error'); } finally { setBusy(false); }
  };
  return (
    <button type="button" onClick={() => ref.current.click()} className="relative w-full h-28 rounded-2xl overflow-hidden border border-dashed border-line bg-sand/60 flex items-center justify-center text-sm font-semibold text-muted">
      {value ? <Img src={value} className="absolute inset-0 h-full w-full" /> : null}
      <span className="relative inline-flex items-center gap-2 rounded-full bg-white/90 px-3 py-1.5">{busy ? <Spinner className="h-4 w-4" /> : <ImagePlus className="h-4 w-4" />}{t('form.coverPhoto')}</span>
      <input ref={ref} type="file" accept="image/*" className="hidden" onChange={pick} />
    </button>
  );
}

export function ImagesPicker({ value = [], onChange, max = 6 }) {
  const t = useT();
  const toast = useToast();
  const ref = useRef();
  const [busy, setBusy] = useState(0);
  const pick = async (e) => {
    const files = Array.from(e.target.files || []).slice(0, max - value.length);
    e.target.value = '';
    if (!files.length) return;
    setBusy(files.length);
    let next = [...value];
    for (const f of files) {
      try { next = [...next, await uploadImage(f, 'product')]; onChange(next); } catch (err) { toast(t(err.message), 'error'); }
      setBusy((b) => b - 1);
    }
  };
  return (
    <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
      {value.map((src, i) => (
        <div key={src} className="relative aspect-square rounded-xl overflow-hidden border border-line">
          <Img src={src} className="h-full w-full" />
          {i === 0 && <span className="absolute left-1 bottom-1 rounded-full bg-forest-900/80 text-cream text-[10px] px-1.5 py-0.5">{t('form.cover')}</span>}
          <button type="button" onClick={() => onChange(value.filter((x) => x !== src))} className="absolute right-1 top-1 h-7 w-7 rounded-full bg-white/95 flex items-center justify-center shadow" aria-label={t('common.remove')}><X className="h-4 w-4" /></button>
        </div>
      ))}
      {Array.from({ length: busy }).map((_, i) => <div key={'b' + i} className="aspect-square rounded-xl bg-sand flex items-center justify-center"><Spinner /></div>)}
      {value.length + busy < max && (
        <button type="button" onClick={() => ref.current.click()} className="aspect-square rounded-xl border-2 border-dashed border-line hover:border-leaf-400 flex flex-col items-center justify-center gap-1 text-xs font-semibold text-muted">
          <ImagePlus className="h-6 w-6" />{t('form.addPhoto')}
        </button>
      )}
      <input ref={ref} type="file" accept="image/*" multiple className="hidden" onChange={pick} />
    </div>
  );
}

export function MultiToggle({ options, value = [], onChange, labelFor }) {
  return (
    <div className="flex flex-wrap gap-2">
      {options.map((o) => {
        const on = value.includes(o);
        return (
          <button key={o} type="button" aria-pressed={on} onClick={() => onChange(on ? value.filter((x) => x !== o) : [...value, o])}
            className={cx('h-9 px-3.5 rounded-full text-sm font-semibold border transition', on ? 'bg-forest-800 text-cream border-forest-800' : 'bg-white border-line text-forest-900')}>
            {labelFor ? labelFor(o) : o}
          </button>
        );
      })}
    </div>
  );
}

// Seller (farm or business) details, used in onboarding and profile.
export function SellerFields({ v, set, type, errs = {} }) {
  const t = useT();
  const farmer = type !== 'supplier';
  const [svc, setSvc] = useState('');
  return (
    <div className="space-y-4">
      <Field label={farmer ? t('seller.farmName') : t('seller.businessName')} error={errs.name} required>
        <Input value={v.name || ''} onChange={(e) => set({ name: e.target.value })} maxLength={100} />
      </Field>
      <div className="grid sm:grid-cols-2 gap-3">
        <Field label={t('form.region')} error={errs.region} required><RegionSelect value={v.region} onChange={(region) => set({ region })} /></Field>
        <Field label={t('seller.district')}><Input value={v.district || ''} onChange={(e) => set({ district: e.target.value })} maxLength={60} /></Field>
      </div>
      <Field label={t('seller.locationLabel')} hint={t('seller.locationHint')}><Input value={v.location_label || ''} onChange={(e) => set({ location_label: e.target.value })} maxLength={120} /></Field>
      <div className="rounded-xl bg-sand/60 p-3 flex items-center gap-3">
        <div className="flex-1 text-xs text-muted">{v.latitude != null ? t('seller.pinSet', { lat: Number(v.latitude).toFixed(4), lon: Number(v.longitude).toFixed(4) }) : t('seller.pinHint')}</div>
        <button type="button" className="h-9 px-3 rounded-lg bg-white border border-line text-sm font-semibold" onClick={() => navigator.geolocation?.getCurrentPosition((p) => set({ latitude: Number(p.coords.latitude.toFixed(5)), longitude: Number(p.coords.longitude.toFixed(5)) }), () => alert(t('seller.pinFail')), { enableHighAccuracy: true, timeout: 15000 })}>{t('seller.usePin')}</button>
        {v.latitude != null && <button type="button" className="text-xs text-muted underline" onClick={() => set({ latitude: null, longitude: null })}>{t('common.remove')}</button>}
      </div>
      {farmer ? (
        <>
          <Field label={t('seller.farmTypes')}><MultiToggle options={FARM_TYPES} value={v.farm_types || []} onChange={(farm_types) => set({ farm_types })} labelFor={(o) => t('farmType.' + o)} /></Field>
          <Field label={t('seller.farmSize')} hint={t('seller.farmSizeHint')}><Input value={v.farm_size || ''} onChange={(e) => set({ farm_size: e.target.value })} maxLength={40} /></Field>
        </>
      ) : (
        <Field label={t('seller.services')} hint={t('seller.servicesHint')}>
          <div className="flex gap-2">
            <Input value={svc} onChange={(e) => setSvc(e.target.value)} maxLength={40} onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); if (svc.trim()) { set({ services: [...(v.services || []), svc.trim()] }); setSvc(''); } } }} />
            <button type="button" className="h-11 px-4 rounded-xl bg-leaf-100 font-semibold text-forest-800" onClick={() => { if (svc.trim()) { set({ services: [...(v.services || []), svc.trim()] }); setSvc(''); } }}>{t('common.add')}</button>
          </div>
          <div className="flex flex-wrap gap-1.5 mt-2">
            {(v.services || []).map((s) => <button type="button" key={s} onClick={() => set({ services: v.services.filter((x) => x !== s) })} className="inline-flex items-center gap-1 rounded-full bg-gold-100 text-gold-600 text-xs font-semibold px-2.5 py-1">{s}<X className="h-3 w-3" /></button>)}
          </div>
        </Field>
      )}
      <Field label={farmer ? t('seller.aboutFarm') : t('seller.aboutBusiness')}><Textarea rows={4} maxLength={2000} value={v.bio || ''} onChange={(e) => set({ bio: e.target.value })} /></Field>
      <Field label={t('seller.publicPhone')} hint={t('seller.publicPhoneHint')} error={errs.contact_phone}>
        <Input type="tel" value={v.contact_phone || ''} onChange={(e) => set({ contact_phone: e.target.value })} />
      </Field>
    </div>
  );
}

export function validateSeller(v, t) {
  const e = {};
  if (!v.name || v.name.trim().length < 2) e.name = t('val.name');
  if (!v.region) e.region = t('val.region');
  if (v.contact_phone && !phoneOk(v.contact_phone)) e.contact_phone = t('val.phone');
  return e;
}

export function sellerPayload(v, type) {
  return {
    seller_type: type === 'supplier' ? 'supplier' : 'farmer',
    name: v.name.trim(), region: v.region, district: v.district?.trim() || null, location_label: v.location_label?.trim() || null,
    farm_types: type === 'supplier' ? [] : v.farm_types || [], services: type === 'supplier' ? v.services || [] : [],
    farm_size: v.farm_size?.trim() || null, bio: v.bio?.trim() || null, contact_phone: v.contact_phone?.trim() || null,
    photo_url: v.photo_url || null, cover_url: v.cover_url || null,
    latitude: v.latitude ?? null, longitude: v.longitude ?? null,
  };
}
