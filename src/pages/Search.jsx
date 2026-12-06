import { useEffect, useState } from 'react';
import { Search as SearchIcon, Store, Users, Wrench, BookOpen, MapPin } from 'lucide-react';
import { useT } from '../lib/i18n';
import { useSession } from '../lib/session';
import { Link, navigate } from '../lib/router';
import { neon, q } from '../lib/neon';
import { Avatar, Card, Empty, ErrorBox, Input, Loading, Tabs, Verified } from '../components/ui';
import { ProductGrid, PRODUCT_SELECT } from '../components/market';

const clean = (s) => s.replace(/[,()%*]/g, ' ').trim();

export default function SearchPage({ query }) {
  const { canLearn } = useSession();
  const t = useT();
  const term = query.q || '';
  const [text, setText] = useState(term);
  const [tab, setTab] = useState('all');
  const [res, setRes] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    setText(term);
    if (!term.trim()) { setRes(null); return; }
    setRes('loading'); setError(null);
    const s = clean(term);
    Promise.all([
      q(neon.from('products').select(PRODUCT_SELECT).eq('moderation', 'approved').neq('status', 'paused').eq('kind', 'product').or(`name.ilike.%${s}%,description.ilike.%${s}%,category.ilike.%${s}%`).limit(24)),
      q(neon.from('products').select(PRODUCT_SELECT).eq('moderation', 'approved').neq('status', 'paused').eq('kind', 'service').or(`name.ilike.%${s}%,description.ilike.%${s}%`).limit(12)),
      q(neon.from('sellers').select('id,name,seller_type,region,location_label,photo_url,verification_status').or(`name.ilike.%${s}%,bio.ilike.%${s}%,region.ilike.%${s}%,location_label.ilike.%${s}%`).limit(20)),
      canLearn ? q(neon.from('articles').select('slug,title,summary,category').eq('published', true).or(`title.ilike.%${s}%,summary.ilike.%${s}%,body.ilike.%${s}%`).limit(10)) : Promise.resolve([]),
    ]).then(([products, services, sellers, articles]) => setRes({ products, services, farmers: sellers.filter((x) => x.seller_type === 'farmer'), suppliers: sellers.filter((x) => x.seller_type === 'supplier'), articles }))
      .catch((e) => { setError(e); setRes(null); });
  }, [term, canLearn]);

  const ready = res && res !== 'loading';
  const total = ready ? res.products.length + res.services.length + res.farmers.length + res.suppliers.length + res.articles.length : 0;
  const tabs = ready ? [
    { value: 'all', label: t('common.all'), count: total },
    { value: 'products', label: t('search.products'), count: res.products.length },
    { value: 'services', label: t('search.services'), count: res.services.length },
    { value: 'farmers', label: t('search.farmers'), count: res.farmers.length },
    { value: 'suppliers', label: t('search.suppliers'), count: res.suppliers.length },
    { value: 'articles', label: t('search.learning'), count: res.articles.length },
  ] : [];
  const show = (k) => tab === 'all' || tab === k;

  return (
    <div className="max-w-6xl mx-auto px-4 pt-5">
      <form onSubmit={(e) => { e.preventDefault(); navigate('/search?q=' + encodeURIComponent(text.trim()), { replace: true }); }} className="relative" role="search">
        <SearchIcon className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-muted" aria-hidden />
        <Input autoFocus value={text} onChange={(e) => setText(e.target.value)} placeholder={t('home.searchPlaceholder')} className="pl-12 h-14 rounded-2xl text-base" aria-label={t('nav.search')} />
      </form>
      <div className="mt-5">
        <ErrorBox error={error} />
        {!term ? <Empty icon={SearchIcon} title={t('search.prompt')} text={t('search.promptText')} />
          : res === 'loading' ? <Loading /> : ready && total === 0 ? <Empty icon={SearchIcon} title={t('search.none', { q: term })} text={t('search.noneText')} />
          : ready && (
            <>
              <Tabs tabs={tabs} value={tab} onChange={setTab} />
              <div className="space-y-8">
                {show('products') && res.products.length > 0 && <Block title={t('search.products')} icon={Store}><ProductGrid items={res.products} /></Block>}
                {show('services') && res.services.length > 0 && <Block title={t('search.services')} icon={Wrench}><ProductGrid items={res.services} /></Block>}
                {show('farmers') && res.farmers.length > 0 && <Block title={t('search.farmers')} icon={Users}><SellerList items={res.farmers} /></Block>}
                {show('suppliers') && res.suppliers.length > 0 && <Block title={t('search.suppliers')} icon={Wrench}><SellerList items={res.suppliers} /></Block>}
                {show('articles') && res.articles.length > 0 && (
                  <Block title={t('search.learning')} icon={BookOpen}>
                    <div className="grid gap-3 sm:grid-cols-2">{res.articles.map((a) => <Link key={a.slug} to={'/academy/' + a.slug}><Card className="p-4 hover:bg-leaf-50"><div className="text-[11px] font-semibold uppercase text-leaf-600">{t('acat.' + a.category)}</div><div className="t-h3 text-forest-900">{a.title}</div><p className="text-sm text-muted line-clamp-2">{a.summary}</p></Card></Link>)}</div>
                  </Block>
                )}
              </div>
            </>
          )}
      </div>
    </div>
  );
}

function Block({ title, icon: Icon, children }) {
  return <section><h2 className="t-h3 text-forest-900 mb-3 flex items-center gap-2"><Icon className="h-5 w-5 text-leaf-600" />{title}</h2>{children}</section>;
}

function SellerList({ items }) {
  return (
    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
      {items.map((s) => (
        <Link key={s.id} to={'/seller/' + s.id}>
          <Card className="p-3 flex items-center gap-3 hover:bg-leaf-50">
            <Avatar src={s.photo_url} name={s.name} size={48} />
            <div className="min-w-0"><div className="font-bold text-forest-900 flex items-center gap-1.5"><span className="truncate">{s.name}</span><Verified status={s.verification_status} compact /></div><div className="text-xs text-muted flex items-center gap-1"><MapPin className="h-3 w-3" />{s.location_label || s.region}</div></div>
          </Card>
        </Link>
      ))}
    </div>
  );
}
