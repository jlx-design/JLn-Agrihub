import { useEffect, useState } from 'react';
import { Search, Users } from 'lucide-react';
import { useT } from '../lib/i18n';
import { neon, q } from '../lib/neon';
import { Card, Chips, Empty, ErrorBox, Input, PageHeader, Select, Skeleton } from '../components/ui';
import { RegionSelect } from '../components/forms';
import { FarmerCard, SELLER_SELECT } from '../components/market';

export default function Farmers({ query }) {
  const t = useT();
  const [type, setType] = useState(query.type || 'farmer');
  const [region, setRegion] = useState('');
  const [verified, setVerified] = useState(false);
  const [text, setText] = useState('');
  const [items, setItems] = useState(null);
  const [error, setError] = useState(null);
  const load = async () => {
    setError(null); setItems(null);
    try {
      let r = neon.from('sellers').select(SELLER_SELECT).order('rating', { ascending: false }).order('created_at', { ascending: false }).limit(200);
      if (type) r = r.eq('seller_type', type);
      if (region) r = r.eq('region', region);
      if (verified) r = r.eq('verification_status', 'verified');
      setItems(await q(r));
    } catch (e) { setError(e); setItems([]); }
  };
  useEffect(() => { load(); }, [type, region, verified]);
  const s = text.trim().toLowerCase();
  const shown = (items || []).filter((x) => !s || (x.name + ' ' + (x.bio || '') + ' ' + (x.location_label || '')).toLowerCase().includes(s));
  return (
    <div className="max-w-6xl mx-auto px-4 pt-5">
      <PageHeader title={t('farmers.title')} subtitle={t('farmers.subtitle')} />
      <Chips items={[{ value: 'farmer', label: t('search.farmers') }, { value: 'supplier', label: t('search.suppliers') }, { value: '', label: t('common.all') }]} value={type} onChange={setType} />
      <div className="mt-3 grid gap-2 sm:grid-cols-[1fr_220px_auto]">
        <div className="relative"><Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-5 w-5 text-muted" /><Input value={text} onChange={(e) => setText(e.target.value)} placeholder={t('farmers.search')} className="pl-11" aria-label={t('farmers.search')} /></div>
        <RegionSelect value={region} onChange={setRegion} />
        <label className="flex items-center gap-2 h-11 px-3 rounded-xl bg-white border border-line text-sm font-semibold cursor-pointer"><input type="checkbox" className="h-5 w-5 accent-forest-700" checked={verified} onChange={(e) => setVerified(e.target.checked)} />{t('farmers.verifiedOnly')}</label>
      </div>
      <div className="mt-5">
        <ErrorBox error={error} onRetry={load} />
        {items === null ? <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">{[1, 2, 3].map((i) => <Skeleton key={i} className="h-64" />)}</div>
          : shown.length === 0 ? <Card><Empty icon={Users} title={t('farmers.none')} /></Card>
          : <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">{shown.map((x) => <FarmerCard key={x.id} s={x} />)}</div>}
      </div>
    </div>
  );
}
