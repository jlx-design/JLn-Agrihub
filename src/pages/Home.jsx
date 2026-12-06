import { useEffect, useState } from 'react';
import { Search, ArrowRight, Sprout, BadgeCheck, Coins, Truck, ShieldCheck, ClipboardList, Store, GraduationCap, Plus, Heart, MessageCircle, CloudSun, Mail, ShoppingBag } from 'lucide-react';
import { useT } from '../lib/i18n';
import { useSession } from '../lib/session';
import { Link, navigate } from '../lib/router';
import { neon, q } from '../lib/neon';
import { IMAGES, FOUNDER_NAME, BRAND } from '../lib/config';
import { Card, LinkButton, Empty, ErrorBox, Img } from '../components/ui';
import { ProductGrid, ProductSkeletons, useCategories, CatIcon, PRODUCT_SELECT, FarmerCard, SELLER_SELECT } from '../components/market';

function SearchBar() {
  const t = useT();
  const [v, setV] = useState('');
  return (
    <form onSubmit={(e) => { e.preventDefault(); navigate('/search?q=' + encodeURIComponent(v.trim())); }} className="relative" role="search">
      <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-forest-700" aria-hidden />
      <input value={v} onChange={(e) => setV(e.target.value)} placeholder={t('home.searchPlaceholder')} aria-label={t('nav.search')}
        className="w-full h-11 rounded-full bg-white border border-white pl-10 pr-[5.5rem] text-[14px] leading-[2.75rem] text-ink placeholder:text-ink/55 placeholder:truncate text-ellipsis shadow-card outline-none focus:ring-2 focus:ring-gold-400" />
      <button className="absolute right-1.5 top-1/2 -translate-y-1/2 h-8 px-3.5 rounded-full bg-forest-800 text-cream text-xs font-semibold leading-none whitespace-nowrap">{t('common.search')}</button>
    </form>
  );
}

function Section({ title, subtitle, link, linkLabel, children, className }) {
  const t = useT();
  return (
    <section className={'max-w-6xl mx-auto px-4 ' + (className || 'mt-9')}>
      <div className="flex items-end justify-between gap-4 mb-4">
        <div className="min-w-0">
          <h2 className="t-h2 text-forest-900">{title}</h2>
          {subtitle && <p className="t-small text-muted mt-1">{subtitle}</p>}
        </div>
        {link && <Link to={link} className="shrink-0 inline-flex items-center gap-1 pb-0.5 text-xs sm:text-[13px] font-semibold leading-none whitespace-nowrap text-leaf-600 hover:text-forest-800">{linkLabel || t('common.seeAll')}<ArrowRight className="h-4 w-4" /></Link>}
      </div>
      {children}
    </section>
  );
}

export default function Home() {
  const t = useT();
  const { user, profile, isSeller, canLearn } = useSession();
  const cats = useCategories();
  const [products, setProducts] = useState(null);
  const [farmers, setFarmers] = useState(null);
  const [services, setServices] = useState([]);
  const [articles, setArticles] = useState([]);
  const [error, setError] = useState(null);

  const load = async () => {
    setError(null);
    try {
      const [p, f, s, a] = await Promise.all([
        q(neon.from('products').select(PRODUCT_SELECT).eq('status', 'active').eq('kind', 'product').eq('moderation', 'approved').order('created_at', { ascending: false }).limit(8)),
        q(neon.from('sellers').select(SELLER_SELECT).eq('seller_type', 'farmer').order('rating', { ascending: false }).order('created_at', { ascending: false }).limit(6)),
        q(neon.from('products').select(PRODUCT_SELECT).eq('status', 'active').eq('kind', 'service').eq('moderation', 'approved').order('created_at', { ascending: false }).limit(4)),
        canLearn ? q(neon.from('articles').select('slug,title,summary,category,read_minutes,cover_url').eq('published', true).order('created_at', { ascending: false }).limit(3)) : Promise.resolve([]),
      ]);
      setProducts(p); setFarmers(f); setServices(s); setArticles(a);
    } catch (e) { setError(e); setProducts([]); setFarmers([]); }
  };
  useEffect(() => { load(); }, [canLearn]);

  const photoCats = cats.filter((c) => c.image_url);
  const otherCats = cats.filter((c) => !c.image_url);
  const firstName = (profile?.full_name || '').split(' ')[0];

  return (
    <div>
      {user && profile && (
        <section className="max-w-6xl mx-auto px-4 pt-4">
          <div className="flex items-center justify-between gap-3 rounded-2xl bg-white border border-line px-4 py-3">
            <div className="min-w-0 flex-1">
              <p className="t-caption text-muted leading-tight">{t('home.welcomeBack')}</p>
              <p className="t-h3 text-forest-900 truncate leading-snug">{t('home.hello', { name: firstName })}</p>
            </div>
            <div className="flex shrink-0 gap-2">
              {(isSeller ? [
                { to: '/farm/listings/new', icon: Plus, label: t('quick.addListing') },
                { to: '/farm/orders', icon: ClipboardList, label: t('quick.requests') },
                { to: '/insights', icon: CloudSun, label: t('quick.weather') },
              ] : [
                { to: '/orders', icon: ShoppingBag, label: t('quick.myOrders') },
                { to: '/saved', icon: Heart, label: t('quick.saved') },
                { to: '/messages', icon: MessageCircle, label: t('quick.messages') },
              ]).map((a) => (
                <Link key={a.to} to={a.to} aria-label={a.label} title={a.label} className="h-10 w-10 inline-flex items-center justify-center rounded-full bg-leaf-50 border border-leaf-200 text-leaf-600 hover:bg-leaf-100"><a.icon className="h-[18px] w-[18px]" /></Link>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Hero (original layout: photo with overlay, shop + sell actions) */}
      <section className="px-4 pt-4">
        <div className="relative max-w-6xl mx-auto rounded-3xl overflow-hidden bg-forest-950">
          <img src={IMAGES.hero} alt={t('home.heroAlt')} className="absolute inset-0 h-full w-full object-cover" fetchpriority="high" />
          <div className="absolute inset-0 bg-gradient-to-t from-forest-950/95 via-forest-950/60 to-forest-950/30 sm:bg-gradient-to-r sm:from-forest-950/90 sm:via-forest-950/55 sm:to-transparent" />
          <div className="relative px-5 sm:px-10 py-8 sm:py-14 max-w-xl">
            <span className="t-caption inline-flex items-center gap-1.5 text-white/90 bg-white/15 backdrop-blur px-3 py-1.5 rounded-full ring-1 ring-white/20"><Sprout className="h-3.5 w-3.5" />{t('home.badge')}</span>
            <h1 className="t-display mt-4 text-white">{t('home.heroTitle').split(/(?<=[.!?])\s+/).map((line) => <span key={line} className="block [text-wrap:balance]">{line}</span>)}</h1>
            <p className="t-lead mt-2.5 text-white/85 max-w-[32rem]">{t('home.heroText')}</p>
            <div className="mt-5 max-w-md"><SearchBar /></div>
            <div className="mt-4 flex flex-col min-[400px]:flex-row gap-2">
              <LinkButton href="#/market" variant="gold" className="rounded-full h-10 px-4 text-[13px] gap-1.5">{t('home.explore')}<ArrowRight className="h-4 w-4 shrink-0" /></LinkButton>
              <LinkButton href={user ? (isSeller ? '#/farm/listings/new' : '#/profile') : '#/signup?role=farmer'} variant="secondary" className="rounded-full h-10 px-4 text-[13px] gap-1.5 bg-white/10 text-white border-white/35 hover:bg-white/20"><Sprout className="h-4 w-4 shrink-0" />{t('home.sellCta')}</LinkButton>
            </div>
          </div>
        </div>
      </section>

      <Section title={t('home.categories')} subtitle={t('home.categoriesSub')} link="/market">
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {photoCats.map((c) => (
            <Link key={c.id} to={'/market?cat=' + c.id} className="group relative block aspect-[5/4] rounded-2xl overflow-hidden bg-sand">
              <Img src={c.image_url} alt={t('cat.' + c.id)} className="h-full w-full transition-transform duration-500 group-hover:scale-105" />
              <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/15 to-transparent" />
              <span className="absolute inset-x-0 bottom-0 p-2.5 sm:p-3 text-[12.5px] sm:text-sm font-semibold text-white leading-snug">{t('cat.' + c.id)}</span>
            </Link>
          ))}
        </div>
        {otherCats.length > 0 && (
          <div className="mt-3 flex gap-2 overflow-x-auto no-scrollbar -mx-4 px-4">
            {otherCats.map((c) => (
              <Link key={c.id} to={'/market?cat=' + c.id} className="shrink-0 inline-flex items-center gap-2 h-9 px-3.5 rounded-full bg-white border border-line text-[13px] font-medium whitespace-nowrap text-forest-900"><CatIcon name={c.icon} className="h-4 w-4 text-leaf-600" />{t('cat.' + c.id)}</Link>
            ))}
          </div>
        )}
      </Section>

      <section className="mt-9 border-y border-line bg-leaf-50">
        <div className="max-w-6xl mx-auto px-4 py-6 grid grid-cols-2 lg:grid-cols-4 gap-3">
          {[
            { icon: BadgeCheck, title: t('trustO.1.title'), text: t('trustO.1.text') },
            { icon: Coins, title: t('trustO.2.title'), text: t('trustO.2.text') },
            { icon: Truck, title: t('trustO.3.title'), text: t('trustO.3.text') },
            { icon: ShieldCheck, title: t('trustO.4.title'), text: t('trustO.4.text') },
          ].map((x) => (
            <div key={x.title} className="rounded-2xl bg-white border border-line/70 p-3.5 sm:p-4">
              <span className="h-9 w-9 rounded-xl bg-leaf-100 flex items-center justify-center mb-2"><x.icon className="h-[18px] w-[18px] text-forest-700" /></span>
              <h3 className="text-[13px] font-semibold leading-snug text-forest-900">{x.title}</h3>
              <p className="t-caption font-normal text-muted mt-1 leading-relaxed">{x.text}</p>
            </div>
          ))}
        </div>
      </section>

      <Section title={t('home.fresh')} subtitle={t('home.freshSub')} link="/market">
        <ErrorBox error={error} onRetry={load} />
        {products === null ? <ProductSkeletons n={4} /> : products.length ? <ProductGrid items={products} /> : (
          <Card><Empty icon={Sprout} title={t('home.noProducts')} text={t('home.noProductsText')} action={<LinkButton href="#/signup?role=farmer">{t('home.beFirst')}</LinkButton>} /></Card>
        )}
      </Section>

      <section className="mt-9 border-y border-line bg-sand/50">
        <Section title={t('home.farmers')} subtitle={t('home.farmersSub')} link="/farmers" className="py-8">
          {farmers === null ? <ProductSkeletons n={3} /> : farmers.length ? (
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4">{farmers.map((s) => <FarmerCard key={s.id} s={s} />)}</div>
          ) : <Card><Empty icon={Sprout} title={t('home.noFarmers')} text={t('home.noFarmersText')} action={<LinkButton href="#/signup?role=farmer">{t('home.joinFarmer')}</LinkButton>} /></Card>}
        </Section>
      </section>

      {services.length > 0 && (
        <Section title={t('home.services')} link="/market?type=service"><ProductGrid items={services} /></Section>
      )}

      <Section title={t('home.how')} subtitle={t('home.howSub')}>
        <div className="grid sm:grid-cols-3 gap-3">
          {[
            { icon: Sprout, title: t('howO.1.title'), text: t('howO.1.text') },
            { icon: BadgeCheck, title: t('howO.2.title'), text: t('howO.2.text') },
            { icon: Coins, title: t('howO.3.title'), text: t('howO.3.text') },
          ].map((s, i) => (
            <Card key={s.title} className="p-4">
              <div className="flex items-center gap-2.5 mb-2"><span className="h-9 w-9 rounded-xl bg-leaf-100 flex items-center justify-center"><s.icon className="h-[18px] w-[18px] text-forest-700" /></span><span className="t-eyebrow text-muted">{t('home.step', { n: i + 1 })}</span></div>
              <h3 className="t-h3 text-forest-900">{s.title}</h3>
              <p className="t-small text-muted mt-1">{s.text}</p>
            </Card>
          ))}
        </div>
        <div className="mt-4 rounded-2xl bg-forest-800 text-cream px-5 sm:px-8 py-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div><h3 className="t-h2 !text-lg sm:!text-xl">{t('home.areYouFarmer')}</h3><p className="t-small text-cream/80 mt-1">{t('home.areYouFarmerText')}</p></div>
          <LinkButton href={user ? '#/profile' : '#/signup?role=farmer'} variant="gold" className="shrink-0">{t('home.applyFarmer')}<ArrowRight className="h-4 w-4" /></LinkButton>
        </div>
      </Section>

      {articles.length > 0 && (
        <Section title={t('home.learn')} link="/academy">
          <div className="grid gap-3 sm:grid-cols-3">
            {articles.map((a) => (
              <Link key={a.slug} to={'/academy/' + a.slug}>
                <Card className="p-4 h-full hover:bg-leaf-50 transition flex gap-3">
                  <span className="h-10 w-10 shrink-0 rounded-xl bg-gold-100 flex items-center justify-center"><GraduationCap className="h-5 w-5 text-gold-600" /></span>
                  <div className="min-w-0"><span className="t-eyebrow text-leaf-600">{t('acat.' + a.category)}</span><h3 className="t-h3 text-forest-900 mt-0.5">{a.title}</h3><p className="t-small text-muted mt-1 line-clamp-2">{a.summary}</p></div>
                </Card>
              </Link>
            ))}
          </div>
        </Section>
      )}

      <section id="about" className="mt-10 border-y border-line bg-leaf-50">
        <div className="max-w-6xl mx-auto px-4 py-10 grid gap-6 lg:grid-cols-[1fr_220px] lg:gap-12 items-start">
          <div>
            <div className="flex items-center gap-2 text-leaf-600"><Sprout className="h-4 w-4" /><span className="t-eyebrow">{t('story.kicker')}</span></div>
            <h2 className="t-h1 mt-3 text-forest-900 max-w-[24ch]">{t('story.title')}</h2>
            <div className="mt-3 space-y-3 text-[14px] leading-[1.7] text-ink/80 max-w-[65ch]">
              <p>{t('story.p1', { name: FOUNDER_NAME })}</p>
              <p>{t('story.p2')}</p>
              <p>{t('story.p3')}</p>
            </div>
          </div>
          <div className="max-w-[220px] rounded-3xl bg-white border border-line p-3 shadow-card">
            <Img src={IMAGES.founder} alt={FOUNDER_NAME} className="aspect-square w-full rounded-2xl" />
            <p className="mt-3 px-1 t-h3 text-forest-900">{FOUNDER_NAME}</p>
            <p className="px-1 t-small text-muted">{t('story.role')}</p>
          </div>
        </div>
      </section>

      <section className="max-w-6xl mx-auto px-4 mt-9">
        <div className="rounded-3xl bg-gold-100 border border-gold-400/40 p-5 sm:p-7 flex flex-col sm:flex-row sm:items-center gap-4 justify-between">
          <div><h2 className="t-h2 text-forest-900">{t('home.contactTitle')}</h2><p className="t-small text-ink/75 mt-1">{t('home.contactText')}</p></div>
          <div className="flex flex-wrap gap-2 shrink-0">
            <LinkButton href={'mailto:' + BRAND.email} variant="primary"><Mail className="h-4 w-4" />{t('contact.email')}</LinkButton>
            <LinkButton href="#/contact" variant="secondary">{t('nav.contact')}</LinkButton>
          </div>
        </div>
      </section>
    </div>
  );
}
