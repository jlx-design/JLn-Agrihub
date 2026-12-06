import { useEffect, useState } from 'react';
import { MapPin, MessageCircle, Phone, Store, Calendar, Ruler } from 'lucide-react';
import { useT } from '../lib/i18n';
import { useSession } from '../lib/session';
import { navigate } from '../lib/router';
import { neon, q } from '../lib/neon';
import { date } from '../lib/format';
import { Avatar, Badge, Button, Card, Empty, ErrorBox, Img, Loading, PageHeader, Verified } from '../components/ui';
import { ProductGrid, PRODUCT_SELECT } from '../components/market';

export default function SellerPage({ params }) {
  const t = useT();
  const { user } = useSession();
  const [s, setS] = useState(null);
  const [items, setItems] = useState([]);
  const [error, setError] = useState(null);

  const load = async () => {
    setError(null);
    try {
      const rows = await q(neon.from('sellers').select('*').eq('id', params.id).limit(1));
      if (!rows[0]) { setS(false); return; }
      setS(rows[0]);
      setItems(await q(neon.from('products').select(PRODUCT_SELECT).eq('seller_id', params.id).eq('moderation', 'approved').neq('status', 'paused').order('created_at', { ascending: false })));
    } catch (e) { setError(e); }
  };
  useEffect(() => { load(); }, [params.id]);

  if (error) return <div className="max-w-3xl mx-auto p-4"><ErrorBox error={error} onRetry={load} /></div>;
  if (s === null) return <Loading />;
  if (s === false) return <Empty icon={Store} title={t('seller.notFound')} />;

  return (
    <div className="max-w-6xl mx-auto px-4 pt-4">
      <PageHeader title="" back="/market" />
      <div className="-mt-3 rounded-3xl overflow-hidden bg-white border border-line/60 shadow-card">
        {s.cover_url ? <Img src={s.cover_url} className="h-36 sm:h-52 w-full" /> : <div className="h-28 sm:h-40 bg-gradient-to-br from-forest-800 to-leaf-500 hero-pattern" />}
        <div className="p-5 -mt-12 sm:-mt-14">
          <Avatar src={s.photo_url} name={s.name} size={88} className="ring-4 ring-white" />
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <h1 className="text-2xl font-extrabold text-forest-900">{s.name}</h1>
            <Verified status={s.verification_status} />
          </div>
          <div className="mt-1 flex flex-wrap gap-x-4 gap-y-1 text-sm text-muted">
            <span className="inline-flex items-center gap-1"><Store className="h-4 w-4" />{t('role.' + (s.seller_type === 'supplier' ? 'supplier' : 'farmer'))}</span>
            <span className="inline-flex items-center gap-1"><MapPin className="h-4 w-4" />{[s.location_label, s.district, s.region].filter(Boolean).join(', ')}</span>
            {s.farm_size && <span className="inline-flex items-center gap-1"><Ruler className="h-4 w-4" />{s.farm_size}</span>}
            <span className="inline-flex items-center gap-1"><Calendar className="h-4 w-4" />{t('seller.since', { date: date(s.created_at, { month: 'short', year: 'numeric' }) })}</span>
          </div>
          {(s.farm_types?.length > 0 || s.services?.length > 0) && (
            <div className="mt-3 flex flex-wrap gap-1.5">
              {s.farm_types?.map((x) => <Badge key={x} tone="green">{t('farmType.' + x)}</Badge>)}
              {s.services?.map((x) => <Badge key={x} tone="gold">{x}</Badge>)}
            </div>
          )}
          {s.bio && <p className="mt-4 text-ink/85 whitespace-pre-line leading-relaxed max-w-3xl">{s.bio}</p>}
          {s.verification_status !== 'verified' && <p className="mt-3 text-xs text-muted">{t('seller.notVerifiedYet')}</p>}
          <div className="mt-5 flex flex-wrap gap-2">
            {(!user || user.id !== s.user_id) && <Button onClick={() => (user ? navigate('/messages/' + s.user_id) : navigate('/signin?next=' + encodeURIComponent('/seller/' + s.id)))}><MessageCircle className="h-5 w-5" />{t('seller.message')}</Button>}
            {s.contact_phone && <a href={'tel:' + s.contact_phone} className="inline-flex items-center gap-2 h-11 px-4 rounded-xl border border-line bg-white font-semibold text-forest-900"><Phone className="h-4 w-4" />{s.contact_phone}</a>}
          </div>
        </div>
      </div>
      <h2 className="text-xl font-extrabold text-forest-900 mt-8 mb-4">{t('seller.listings', { n: items.length })}</h2>
      {items.length ? <ProductGrid items={items} /> : <Card><Empty icon={Store} title={t('seller.noListings')} /></Card>}
    </div>
  );
}
