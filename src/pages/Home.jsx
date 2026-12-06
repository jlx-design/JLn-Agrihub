import { useEffect, useState } from 'react';
import { Search, ArrowRight, Sprout, ShoppingBag, MessageCircle, BadgeCheck, ShieldCheck, Users, Handshake, ClipboardList, Store, GraduationCap, Plus, Heart, CloudSun, Truck, Wrench } from 'lucide-react';
import { useT } from '../lib/i18n';
import { useSession } from '../lib/session';
import { Link, navigate } from '../lib/router';
import { neon, q } from '../lib/neon';
import { Card, LinkButton, Empty, ErrorBox, Img } from '../components/ui';
import { ProductGrid, ProductSkeletons, useCategories, CatIcon, PRODUCT_SELECT } from '../components/market';
import { FieldsArt } from '../components/art';
import WeatherCard from '../components/WeatherCard';

function SearchBar({ big }) {
  const t = useT();
  const [v, setV] = useState('');
  return (
    <form onSubmit={(e) => { e.preventDefault(); navigate('/search?q=' + encodeURIComponent(v.trim())); }} className="relative" role="search">
      <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-muted" aria-hidden />
      <input value={v} onChange={(e) => setV(e.target.value)} placeholder={t('home.searchPlaceholder')} aria-label={t('nav.search')}
        className={'w-full rounded-2xl bg-white border border-line pl-12 pr-28 text-[15px] shadow-card outline-none focus:ring-2 focus:ring-leaf-200 ' + (big ? 'h-14' : 'h-12')} />
      <button className="absolute right-1.5 top-1/2 -translate-y-1/2 h-11 px-4 rounded-xl bg-forest-800 text-cream text-sm font-semibold">{t('common.search')}</button>
    </form>
  );
}

function Section({ title, link, linkLabel, children, className }) {
  return (
    <section className={'max-w-6xl mx-auto px-4 mt-10 ' + (className || '')}>
      <div className="flex items-end justify-between gap-3 mb-4">
        <h2 className="text-xl sm:text-2xl font-extrabold text-forest-900 tracking-tight">{title}</h2>
        {link && <Link to={link} className="text-sm font-semibold text-leaf-600 inline-flex items-center gap-1 shrink-0">{linkLabel}<ArrowRight className="h-4 w-4" /></Link>}
      </div>
      {children}
    </section>
  );
}

export default function Home() {
  const t = useT();
  const { user, profile, isSeller } = useSession();
  const cats = useCategories();
  const [products, setProducts] = useState(null);
  const [services, setServices] = useState([]);
  const [articles, setArticles] = useState([]);
  const [stats, setStats] = useState(null);
  const [error, setError] = useState(null);

  const load = async () => {
    setError(null);
    try {
      const [p, s, a, st] = await Promise.all([
        q(neon.from('products').select(PRODUCT_SELECT).eq('status', 'active').eq('kind', 'product').eq('moderation', 'approved').order('created_at', { ascending: false }).limit(8)),
        q(neon.from('products').select(PRODUCT_SELECT).eq('status', 'active').eq('kind', 'service').eq('moderation', 'approved').order('created_at', { ascending: false }).limit(4)),
        q(neon.from('articles').select('slug,title,summary,category,read_minutes,cover_url').eq('published', true).order('created_at', { ascending: false }).limit(3)),
        q(neon.rpc('public_stats')),
      ]);
      setProducts(p); setServices(s); setArticles(a); setStats(st);
    } catch (e) { setError(e); setProducts([]); }
  };
  useEffect(() => { load(); }, []);

  const firstName = (profile?.full_name || '').split(' ')[0];

  return (
    <div>
      {user && profile ? (
        <section className="max-w-6xl mx-auto px-4 pt-5">
          <div className="grid gap-4 lg:grid-cols-[1.3fr_1fr]">
            <div className="rounded-3xl bg-gradient-to-br from-forest-900 to-forest-700 text-cream p-5 sm:p-7 hero-pattern relative overflow-hidden">
              <p className="text-cream/80 text-sm">{t('home.welcomeBack')}</p>
              <h1 className="text-2xl sm:text-3xl font-extrabold mt-0.5">{t('home.hello', { name: firstName })}</h1>
              <p className="text-cream/80 text-sm mt-1">{t('role.' + profile.role)}{profile.region ? ' · ' + profile.region : ''}</p>
              <div className="mt-5"><SearchBar /></div>
              <div className="mt-5 grid grid-cols-4 gap-2">
                {(isSeller ? [
                  { to: '/farm/listings/new', icon: Plus, label: t('quick.addListing') },
                  { to: '/farm/orders', icon: ClipboardList, label: t('quick.requests') },
                  { to: '/farm/records', icon: Sprout, label: t('quick.myCrops') },
                  { to: '/insights', icon: CloudSun, label: t('quick.weather') },
                ] : [
                  { to: '/market', icon: Store, label: t('quick.shop') },
                  { to: '/orders', icon: ShoppingBag, label: t('quick.myOrders') },
                  { to: '/saved', icon: Heart, label: t('quick.saved') },
                  { to: '/messages', icon: MessageCircle, label: t('quick.messages') },
                ]).map((a) => (
                  <Link key={a.to} to={a.to} className="flex flex-col items-center gap-1.5 rounded-2xl bg-white/10 hover:bg-white/15 py-3 text-center">
                    <a.icon className="h-5 w-5 text-gold-400" aria-hidden /><span className="text-[11px] sm:text-xs font-semibold leading-tight px-1">{a.label}</span>
                  </Link>
                ))}
              </div>
            </div>
            <WeatherCard region={profile.region} />
          </div>
        </section>
      ) : (
        <section className="bg-forest-900 text-cream hero-pattern">
          <div className="max-w-6xl mx-auto px-4 pt-8 pb-10 sm:pt-14 sm:pb-16 grid gap-8 lg:grid-cols-2 items-center">
            <div>
              <span className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-xs font-semibold text-gold-400"><Sprout className="h-4 w-4" />{t('home.badge')}</span>
              <h1 className="mt-4 text-3xl sm:text-5xl font-extrabold tracking-tight leading-[1.1]">{t('home.heroTitle')}</h1>
              <p className="mt-4 text-cream/85 text-base sm:text-lg max-w-xl">{t('home.heroText')}</p>
              <div className="mt-6 max-w-xl"><SearchBar big /></div>
              <div className="mt-5 flex flex-wrap gap-3">
                <LinkButton href="#/market" variant="gold" size="lg">{t('home.explore')}<ArrowRight className="h-5 w-5" /></LinkButton>
                <LinkButton href="#/signup?role=farmer" variant="secondary" size="lg" className="bg-transparent text-cream border-white/30 hover:bg-white/10">{t('home.joinFarmer')}</LinkButton>
              </div>
            </div>
            <FieldsArt className="w-full max-w-lg mx-auto drop-shadow-2xl" />
          </div>
        </section>
      )}

      <Section title={t('home.categories')} link="/market" linkLabel={t('common.seeAll')}>
        <div className="flex gap-3 overflow-x-auto no-scrollbar -mx-4 px-4 pb-1 sm:grid sm:grid-cols-7 sm:overflow-visible">
          {cats.map((c) => (
            <Link key={c.id} to={'/market?cat=' + c.id} className="shrink-0 w-20 sm:w-auto flex flex-col items-center gap-2 text-center group">
              <span className="h-16 w-16 rounded-2xl bg-white border border-line/70 shadow-card flex items-center justify-center group-hover:bg-leaf-100 transition"><CatIcon name={c.icon} className="h-7 w-7 text-forest-700" /></span>
              <span className="text-xs font-semibold text-forest-900 leading-tight">{t('cat.' + c.id)}</span>
            </Link>
          ))}
        </div>
      </Section>

      <Section title={t('home.fresh')} link="/market" linkLabel={t('common.seeAll')}>
        <ErrorBox error={error} onRetry={load} />
        {products === null ? <ProductSkeletons n={4} /> : products.length ? <ProductGrid items={products} /> : (
          <Card><Empty icon={Store} title={t('home.noProducts')} text={t('home.noProductsText')} action={<LinkButton href="#/signup?role=farmer">{t('home.beFirst')}</LinkButton>} /></Card>
        )}
      </Section>

      {services.length > 0 && (
        <Section title={t('home.services')} link="/market?type=service" linkLabel={t('common.seeAll')}>
          <ProductGrid items={services} />
        </Section>
      )}

      {!user && (
        <Section title={t('home.how')}>
          <div className="grid gap-3 sm:grid-cols-4">
            {[
              { icon: Users, title: t('how.1.title'), text: t('how.1.text') },
              { icon: Store, title: t('how.2.title'), text: t('how.2.text') },
              { icon: ClipboardList, title: t('how.3.title'), text: t('how.3.text') },
              { icon: Handshake, title: t('how.4.title'), text: t('how.4.text') },
            ].map((s, i) => (
              <Card key={i} className="p-5">
                <div className="flex items-center gap-3"><span className="h-10 w-10 rounded-xl bg-leaf-100 flex items-center justify-center"><s.icon className="h-5 w-5 text-forest-700" /></span><span className="text-gold-600 font-extrabold">0{i + 1}</span></div>
                <h3 className="mt-3 font-bold text-forest-900">{s.title}</h3>
                <p className="mt-1 text-sm text-muted">{s.text}</p>
              </Card>
            ))}
          </div>
        </Section>
      )}

      {!user && (
        <Section title={t('home.benefits')}>
          <div className="grid gap-4 md:grid-cols-3">
            {[
              { icon: Sprout, title: t('benefit.farmers'), items: [t('benefit.f1'), t('benefit.f2'), t('benefit.f3'), t('benefit.f4')], cta: ['#/signup?role=farmer', t('home.joinFarmer')] },
              { icon: ShoppingBag, title: t('benefit.buyers'), items: [t('benefit.b1'), t('benefit.b2'), t('benefit.b3'), t('benefit.b4')], cta: ['#/signup?role=buyer', t('home.joinBuyer')] },
              { icon: Wrench, title: t('benefit.suppliers'), items: [t('benefit.s1'), t('benefit.s2'), t('benefit.s3')], cta: ['#/signup?role=supplier', t('home.joinSupplier')] },
            ].map((b) => (
              <Card key={b.title} className="p-5 flex flex-col">
                <b.icon className="h-8 w-8 text-leaf-600" aria-hidden />
                <h3 className="mt-3 text-lg font-bold text-forest-900">{b.title}</h3>
                <ul className="mt-3 space-y-2 text-sm text-ink/85 flex-1">{b.items.map((x) => <li key={x} className="flex gap-2"><BadgeCheck className="h-4 w-4 text-leaf-600 shrink-0 mt-0.5" />{x}</li>)}</ul>
                <LinkButton href={b.cta[0]} variant="soft" className="mt-4">{b.cta[1]}</LinkButton>
              </Card>
            ))}
          </div>
        </Section>
      )}

      {stats && Number(stats.listings) > 0 && (
        <Section title={t('home.platform')}>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {[['listings', t('stats.listings')], ['sellers', t('stats.sellers')], ['verified_sellers', t('stats.verified')], ['regions', t('stats.regions')]].map(([k, label]) => (
              <Card key={k} className="p-4 text-center"><div className="text-3xl font-extrabold text-forest-800">{stats[k]}</div><div className="text-xs text-muted mt-1">{label}</div></Card>
            ))}
          </div>
          <p className="text-xs text-muted mt-2">{t('stats.note')}</p>
        </Section>
      )}

      <Section title={t('home.learn')} link="/academy" linkLabel={t('common.seeAll')}>
        <div className="grid gap-3 sm:grid-cols-3">
          {articles.map((a) => (
            <Link key={a.slug} to={'/academy/' + a.slug} className="block">
              <Card className="overflow-hidden h-full hover:-translate-y-0.5 transition">
                {a.cover_url ? <Img src={a.cover_url} className="h-32 w-full" /> : <div className="h-24 bg-gradient-to-br from-leaf-100 to-gold-100 flex items-center justify-center"><GraduationCap className="h-8 w-8 text-forest-700" /></div>}
                <div className="p-4">
                  <span className="text-[11px] font-semibold uppercase tracking-wide text-leaf-600">{t('acat.' + a.category)}</span>
                  <h3 className="font-bold text-forest-900 mt-1 leading-snug">{a.title}</h3>
                  <p className="text-sm text-muted mt-1 line-clamp-2">{a.summary}</p>
                </div>
              </Card>
            </Link>
          ))}
        </div>
      </Section>

      <Section title={t('home.trust')}>
        <div className="grid gap-3 sm:grid-cols-3">
          {[
            { icon: BadgeCheck, title: t('trust.1.title'), text: t('trust.1.text') },
            { icon: ShieldCheck, title: t('trust.2.title'), text: t('trust.2.text') },
            { icon: Truck, title: t('trust.3.title'), text: t('trust.3.text') },
          ].map((x) => (
            <div key={x.title} className="rounded-2xl bg-leaf-50 border border-leaf-200 p-5">
              <x.icon className="h-6 w-6 text-forest-700" aria-hidden />
              <h3 className="mt-2 font-bold text-forest-900">{x.title}</h3>
              <p className="text-sm text-muted mt-1">{x.text}</p>
            </div>
          ))}
        </div>
      </Section>

      {!user && (
        <section className="max-w-6xl mx-auto px-4 mt-10">
          <div className="rounded-3xl bg-gold-100 border border-gold-400/40 p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center gap-4 justify-between">
            <div>
              <h2 className="text-xl font-extrabold text-forest-900">{t('home.ctaTitle')}</h2>
              <p className="text-sm text-ink/80 mt-1">{t('home.ctaText')}</p>
            </div>
            <div className="flex gap-2 shrink-0">
              <LinkButton href="#/signup">{t('nav.join')}</LinkButton>
              <LinkButton href="#/contact" variant="secondary">{t('nav.contact')}</LinkButton>
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
