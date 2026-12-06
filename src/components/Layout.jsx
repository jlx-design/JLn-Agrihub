import { useEffect, useState } from 'react';
import { Home, Compass, Sprout, ClipboardList, MessageCircle, User, Bell, Search, Menu, X, Shield, Download, Globe, LogOut, Heart, ShoppingCart } from 'lucide-react';
import { useCart } from '../lib/cart';
import { Link, useRoute, navigate } from '../lib/router';
import { useSession } from '../lib/session';
import { useI18n, LANGUAGES } from '../lib/i18n';
import { neon } from '../lib/neon';
import { Logo, cx, Avatar } from './ui';
import { BRAND } from '../lib/config';
import { ThemeButton } from './ThemePicker';
import { useSettings } from '../lib/settings';

function useUnread(user) {
  const [counts, setCounts] = useState({ notes: 0, messages: 0 });
  useEffect(() => {
    if (!user) { setCounts({ notes: 0, messages: 0 }); return; }
    let stop = false;
    const load = async () => {
      if (document.hidden) return;
      try {
        const [n, m] = await Promise.all([
          neon.from('notifications').select('id', { count: 'exact', head: true }).is('read_at', null),
          neon.from('messages').select('id', { count: 'exact', head: true }).eq('recipient_id', user.id).is('read_at', null),
        ]);
        if (!stop) setCounts({ notes: n.count || 0, messages: m.count || 0 });
      } catch { /* offline */ }
    };
    load();
    const id = setInterval(load, 25000);
    const vis = () => !document.hidden && load();
    document.addEventListener('visibilitychange', vis);
    window.addEventListener('jln:refresh-counts', load);
    return () => { stop = true; clearInterval(id); document.removeEventListener('visibilitychange', vis); window.removeEventListener('jln:refresh-counts', load); };
  }, [user]);
  return counts;
}

export function refreshCounts() { window.dispatchEvent(new Event('jln:refresh-counts')); }

function useInstall() {
  const [evt, setEvt] = useState(null);
  useEffect(() => {
    const h = (e) => { e.preventDefault(); setEvt(e); };
    window.addEventListener('beforeinstallprompt', h);
    return () => window.removeEventListener('beforeinstallprompt', h);
  }, []);
  return evt ? async () => { evt.prompt(); await evt.userChoice.catch(() => {}); setEvt(null); } : null;
}

export function LanguagePicker({ compact, className }) {
  const { lang, setLang, t } = useI18n();
  const { user, profile } = useSession();
  const change = async (code) => {
    setLang(code);
    if (user && profile) { try { await neon.from('profiles').update({ language: code }).eq('id', user.id); } catch { /* ignore */ } }
  };
  return (
    <label className={cx('relative inline-flex items-center', className)}>
      <Globe className="h-4 w-4 absolute left-2.5 text-current opacity-70 pointer-events-none" aria-hidden />
      <span className="sr-only">{t('nav.language')}</span>
      <select value={lang} onChange={(e) => change(e.target.value)}
        className={cx('appearance-none bg-transparent border border-current/20 rounded-full pl-8 pr-3 h-9 text-[13px] font-medium cursor-pointer', compact && 'w-[7.5rem]')}>
        {LANGUAGES.map((l) => <option key={l.code} value={l.code} className="text-ink">{l.native}</option>)}
      </select>
    </label>
  );
}

export default function Layout({ children }) {
  const { path } = useRoute();
  const { user, profile, isAdmin, isSeller, canLearn, signOut } = useSession();
  const { t } = useI18n();
  const counts = useUnread(user);
  const { count: cartCount } = useCart();
  const install = useInstall();
  const settings = useSettings();
  const note = settings.announcement?.enabled && settings.announcement?.text ? settings.announcement.text : '';
  const [menu, setMenu] = useState(false);
  useEffect(() => setMenu(false), [path]);

  const active = (p) => (p === '/' ? path === '/' : path === p || path.startsWith(p + '/'));
  const publicNav = [
    { to: '/', label: t('nav.home') },
    { to: '/market', label: t('nav.marketplace') },
    { to: '/farmers', label: t('nav.farmers') },
    ...(canLearn ? [{ to: '/academy', label: t('nav.academy') }] : []),
    { to: '/insights', label: t('nav.weather'), wide: true },
    { to: '/about', label: t('nav.about'), wide: 'xxl' },
    { to: '/contact', label: t('nav.contact'), wide: 'xxl' },
  ];
  const bottom = [
    { to: '/', label: t('nav.home'), icon: Home },
    { to: '/market', label: t('nav.explore'), icon: Compass },
    user && isSeller ? { to: '/farm', label: profile?.role === 'supplier' ? t('nav.myBusiness') : t('nav.myFarm'), icon: Sprout } : { to: '/orders', label: t('nav.orders'), icon: ClipboardList },
    { to: '/cart', label: t('nav.cart'), icon: ShoppingCart, badge: cartCount },
    user ? { to: '/profile', label: t('nav.profile'), icon: User } : { to: '/signin', label: t('nav.signIn'), icon: User },
  ];
  const hideChrome = ['/signin', '/signup', '/reset', '/welcome'].includes(path);

  return (
    <div className={cx('min-h-dvh flex flex-col', !hideChrome && 'has-bottom-nav')}>
      {!hideChrome && (
        <header className="safe-top sticky top-0 z-40 bg-cream/95 backdrop-blur border-b border-line/60">
          <div className="max-w-6xl mx-auto px-4 h-16 flex items-center gap-3">
            <Link to="/" aria-label={BRAND.name} className="shrink-0"><Logo size={34} className="whitespace-nowrap" /></Link>
            <nav className="hidden lg:flex items-center gap-0.5 ml-4 min-w-0" aria-label="Main">
              {publicNav.map((n) => (
                <Link key={n.to} to={n.to} className={cx('px-3 h-9 items-center rounded-full text-[13px] font-medium whitespace-nowrap transition', n.wide === 'xxl' ? 'hidden 2xl:inline-flex' : n.wide ? 'hidden xl:inline-flex' : 'inline-flex', active(n.to) ? 'bg-leaf-100 text-forest-900 font-semibold' : 'text-muted hover:text-forest-900')}>{n.label}</Link>
              ))}
            </nav>
            <div className="flex-1" />
            <Link to="/search" className="h-10 w-10 rounded-full hover:bg-sand flex items-center justify-center" aria-label={t('nav.search')}><Search className="h-5 w-5 text-forest-900" /></Link>
            <ThemeButton className="hidden sm:flex" />
            <Link to="/cart" className="relative hidden lg:flex h-10 w-10 rounded-full hover:bg-sand items-center justify-center" aria-label={t('nav.cart')}>
              <ShoppingCart className="h-5 w-5 text-forest-900" />
              {cartCount > 0 && <span className="absolute top-1.5 right-1 min-w-4 h-4 px-1 rounded-full bg-gold-500 text-[10px] font-bold text-forest-950 flex items-center justify-center">{cartCount}</span>}
            </Link>
            {user && (
              <Link to="/messages" className="relative lg:hidden h-10 w-10 rounded-full hover:bg-sand flex items-center justify-center" aria-label={t('nav.messages')}>
                <MessageCircle className="h-5 w-5 text-forest-900" />
                {counts.messages > 0 && <span className="absolute top-1.5 right-1.5 min-w-4 h-4 px-1 rounded-full bg-gold-500 text-[10px] font-bold text-forest-950 flex items-center justify-center">{counts.messages}</span>}
              </Link>
            )}
            {user && (
              <Link to="/notifications" className="relative h-10 w-10 rounded-full hover:bg-sand flex items-center justify-center" aria-label={t('nav.notifications')}>
                <Bell className="h-5 w-5 text-forest-900" />
                {counts.notes > 0 && <span className="absolute top-1.5 right-1.5 min-w-4 h-4 px-1 rounded-full bg-gold-500 text-[10px] font-bold text-forest-950 flex items-center justify-center">{counts.notes > 9 ? '9+' : counts.notes}</span>}
              </Link>
            )}
            <div className="hidden lg:flex items-center gap-2 text-forest-900">
              <LanguagePicker />
              {user ? (
                <>
                  {isSeller && <Link to="/farm" className="px-3 h-9 inline-flex items-center rounded-full text-[13px] font-medium whitespace-nowrap hover:bg-sand">{profile?.role === 'supplier' ? t('nav.myBusiness') : t('nav.myFarm')}</Link>}
                  <Link to="/orders" className="px-3 h-9 inline-flex items-center rounded-full text-[13px] font-medium whitespace-nowrap hover:bg-sand">{t('nav.orders')}</Link>
                  <Link to="/messages" className="relative px-3 h-9 inline-flex items-center rounded-full text-[13px] font-medium whitespace-nowrap hover:bg-sand">{t('nav.messages')}{counts.messages > 0 && <span className="ml-1.5 rounded-full bg-gold-400 text-[11px] px-1.5">{counts.messages}</span>}</Link>
                  {isAdmin && <Link to="/admin" className="px-3 h-9 inline-flex items-center rounded-full text-[13px] font-medium whitespace-nowrap hover:bg-sand">{t('nav.admin')}</Link>}
                  <Link to="/profile" aria-label={t('nav.profile')}><Avatar src={profile?.avatar_url} name={profile?.full_name || user.name} size={36} /></Link>
                </>
              ) : (
                <>
                  <Link to="/signin" className="px-3.5 h-10 inline-flex items-center rounded-xl text-[13px] font-semibold whitespace-nowrap hover:bg-sand">{t('nav.signIn')}</Link>
                  <Link to="/signup" className="px-4 h-10 inline-flex items-center rounded-xl text-[13px] font-semibold whitespace-nowrap bg-forest-800 text-cream hover:bg-forest-700">{t('nav.join')}</Link>
                </>
              )}
            </div>
            <button className="lg:hidden h-10 w-10 rounded-full hover:bg-sand flex items-center justify-center" onClick={() => setMenu(true)} aria-label={t('nav.menu')}><Menu className="h-5 w-5 text-forest-900" /></button>
          </div>
        </header>
      )}
      {!hideChrome && note && <div className="bg-gold-400 text-forest-950 text-[13px] font-medium text-center px-4 py-2" role="status">{note}</div>}

      {menu && (
        <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true">
          <div className="absolute inset-0 bg-forest-950/50" onClick={() => setMenu(false)} />
          <div className="absolute right-0 top-0 bottom-0 w-[84%] max-w-sm bg-forest-900 text-cream p-5 overflow-y-auto fade-up flex flex-col">
            <div className="flex items-center justify-between mb-6">
              <Logo size={34} light />
              <button onClick={() => setMenu(false)} className="h-10 w-10 rounded-full hover:bg-white/10 flex items-center justify-center" aria-label={t('common.close')}><X className="h-5 w-5" /></button>
            </div>
            {user && profile && (
              <Link to="/profile" className="flex items-center gap-3 rounded-2xl bg-white/10 p-3 mb-4">
                <Avatar src={profile.avatar_url} name={profile.full_name} size={44} />
                <div className="min-w-0"><div className="font-bold truncate">{profile.full_name}</div><div className="text-xs opacity-75">{t('role.' + profile.role)}</div></div>
              </Link>
            )}
            <nav className="flex flex-col gap-1" aria-label="Menu">
              {publicNav.map((n) => <Link key={n.to} to={n.to} className={cx('px-3 py-3 rounded-xl text-[15px] font-medium', active(n.to) ? 'bg-white/15 font-semibold' : 'hover:bg-white/10')}>{n.label}</Link>)}
              {user && <>
                <div className="h-px bg-white/15 my-2" />
                {isSeller && <Link to="/farm" className="px-3 py-3 rounded-xl font-semibold hover:bg-white/10">{profile?.role === 'supplier' ? t('nav.myBusiness') : t('nav.myFarm')}</Link>}
                <Link to="/orders" className="px-3 py-3 rounded-xl font-semibold hover:bg-white/10">{t('nav.orders')}</Link>
                <Link to="/saved" className="px-3 py-3 rounded-xl font-semibold hover:bg-white/10 inline-flex items-center gap-2"><Heart className="h-4 w-4" />{t('nav.saved')}</Link>
                <Link to="/messages" className="px-3 py-3 rounded-xl font-semibold hover:bg-white/10">{t('nav.messages')}</Link>
                {isAdmin && <Link to="/admin" className="px-3 py-3 rounded-xl font-semibold hover:bg-white/10 inline-flex items-center gap-2"><Shield className="h-4 w-4" />{t('nav.admin')}</Link>}
              </>}
            </nav>
            <div className="mt-5 flex flex-wrap items-center gap-2"><LanguagePicker className="text-cream" /><ThemeButton light label={t('theme.title')} className="border border-white/20" /></div>
            {install && <button onClick={install} className="mt-4 inline-flex items-center gap-2 rounded-xl bg-gold-400 text-forest-950 font-semibold px-4 h-11"><Download className="h-4 w-4" />{t('pwa.install')}</button>}
            <div className="flex-1" />
            {user ? (
              <button onClick={async () => { await signOut(); navigate('/'); }} className="mt-6 inline-flex items-center gap-2 px-3 py-3 rounded-xl font-semibold hover:bg-white/10"><LogOut className="h-4 w-4" />{t('nav.signOut')}</button>
            ) : (
              <div className="mt-6 grid grid-cols-2 gap-2">
                <Link to="/signin" className="h-11 rounded-xl border border-white/30 font-semibold inline-flex items-center justify-center">{t('nav.signIn')}</Link>
                <Link to="/signup" className="h-11 rounded-xl bg-gold-400 text-forest-950 font-semibold inline-flex items-center justify-center">{t('nav.join')}</Link>
              </div>
            )}
          </div>
        </div>
      )}

      <main className={cx('flex-1 w-full', !hideChrome && 'pb-nav')}>{children}</main>

      {!hideChrome && path === '/' && <Footer install={install} />}

      {!hideChrome && (
        <nav className="lg:hidden fixed bottom-0 inset-x-0 z-40 bg-white/95 backdrop-blur border-t border-line shadow-[0_-4px_16px_-8px_rgba(11,39,22,.18)] safe-bottom" aria-label="Bottom">
          <div className="mx-auto max-w-lg grid grid-cols-5 h-16">
            {bottom.map((b) => {
              const on = active(b.to);
              const Icon = b.icon;
              return (
                <Link key={b.to} to={b.to} className={cx('relative flex flex-col items-center justify-center gap-1 text-[11px] font-semibold transition', on ? 'text-forest-800' : 'text-muted')} aria-current={on ? 'page' : undefined}>
                  {on && <span className="absolute top-0 h-1 w-10 rounded-b-full bg-leaf-500" aria-hidden />}
                  <Icon className="h-[22px] w-[22px]" strokeWidth={on ? 2.3 : 1.9} aria-hidden />
                  <span className="truncate max-w-full px-1">{b.label}</span>
                  {b.badge > 0 && <span className="absolute top-1.5 left-1/2 ml-2 min-w-4 h-4 px-1 rounded-full bg-gold-400 text-[10px] text-forest-950 flex items-center justify-center">{b.badge > 9 ? '9+' : b.badge}</span>}
                </Link>
              );
            })}
          </div>
        </nav>
      )}
    </div>
  );
}

function Footer({ install }) {
  const { t } = useI18n();
  const { canLearn } = useSession();
  return (
    <footer className="bg-forest-950 text-cream/85 mt-10">
      <div className="max-w-6xl mx-auto px-4 py-10 grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
        <div className="sm:col-span-2">
          <Logo size={40} light />
          <p className="mt-4 font-semibold text-gold-400">{t('brand.tagline')}</p>
          <p className="mt-2 text-sm max-w-md">{t('footer.about')}</p>
          {install && <button onClick={install} className="mt-4 inline-flex items-center gap-2 rounded-xl bg-gold-400 text-forest-950 font-semibold px-4 h-10 text-sm"><Download className="h-4 w-4" />{t('pwa.install')}</button>}
        </div>
        <div>
          <h3 className="font-bold text-cream mb-3">{t('footer.explore')}</h3>
          <ul className="space-y-2 text-sm">
            <li><Link to="/market" className="hover:text-gold-400">{t('nav.marketplace')}</Link></li>
            <li><Link to="/market?type=service" className="hover:text-gold-400">{t('footer.services')}</Link></li>
            <li><Link to="/farmers" className="hover:text-gold-400">{t('nav.farmers')}</Link></li>
            {canLearn && <li><Link to="/academy" className="hover:text-gold-400">{t('nav.academy')}</Link></li>}
            <li><Link to="/insights" className="hover:text-gold-400">{t('nav.insights')}</Link></li>
          </ul>
        </div>
        <div>
          <h3 className="font-bold text-cream mb-3">{t('footer.company')}</h3>
          <ul className="space-y-2 text-sm">
            <li><Link to="/about" className="hover:text-gold-400">{t('nav.about')}</Link></li>
            <li><Link to="/contact" className="hover:text-gold-400">{t('nav.contact')}</Link></li>
            <li><Link to="/signup?role=farmer" className="hover:text-gold-400">{t('home.joinFarmer')}</Link></li>
            <li><a href={'mailto:' + BRAND.email} className="hover:text-gold-400">{BRAND.email}</a></li>
          </ul>
        </div>
      </div>
      <div className="border-t border-white/10">
        <div className="max-w-6xl mx-auto px-4 py-5 text-xs flex flex-col sm:flex-row gap-2 justify-between">
          <span>© {new Date().getFullYear()} {BRAND.name}. {t('footer.rights')}</span>
          <span>{t('footer.noPayments')}</span>
        </div>
      </div>
    </footer>
  );
}
