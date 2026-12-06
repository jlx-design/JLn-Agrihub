import { useEffect, useState } from 'react';
import { Heart } from 'lucide-react';
import { useT } from '../lib/i18n';
import { neon, q } from '../lib/neon';
import { Card, Empty, ErrorBox, LinkButton, PageHeader } from '../components/ui';
import { ProductGrid, ProductSkeletons, PRODUCT_SELECT } from '../components/market';

export default function Saved() {
  const t = useT();
  const [items, setItems] = useState(null);
  const [error, setError] = useState(null);
  const load = async () => {
    setError(null);
    try {
      const rows = await q(neon.from('favorites').select('created_at, product:products(' + PRODUCT_SELECT + ')').order('created_at', { ascending: false }));
      setItems(rows.map((r) => r.product).filter(Boolean));
    } catch (e) { setError(e); setItems([]); }
  };
  useEffect(() => { load(); }, []);
  return (
    <div className="max-w-6xl mx-auto px-4 pt-5">
      <PageHeader title={t('saved.title')} subtitle={t('saved.subtitle')} />
      <ErrorBox error={error} onRetry={load} />
      {items === null ? <ProductSkeletons n={4} /> : items.length ? <ProductGrid items={items} /> : (
        <Card><Empty icon={Heart} title={t('saved.none')} text={t('saved.noneText')} action={<LinkButton href="#/market">{t('home.explore')}</LinkButton>} /></Card>
      )}
    </div>
  );
}
