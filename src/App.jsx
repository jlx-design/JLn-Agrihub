import { Component, useEffect } from 'react';
import { RouterProvider, useRoute, match, navigate } from './lib/router';
import { I18nProvider, useT, useI18n } from './lib/i18n';
import { trackView } from './lib/track';
import { SessionProvider, useSession } from './lib/session';
import { ToastProvider, Loading, Empty, LinkButton } from './components/ui';
import Layout from './components/Layout';
import Home from './pages/Home';
import Market from './pages/Market';
import ProductPage from './pages/Product';
import SellerPage from './pages/Seller';
import { SignIn, SignUp, Reset } from './pages/Auth';
import Welcome from './pages/Welcome';
import FarmHub from './pages/FarmHub';
import ListingForm from './pages/ListingForm';
import Orders, { OrderDetail } from './pages/Orders';
import Messages from './pages/Messages';
import Saved from './pages/Saved';
import Notifications from './pages/Notifications';
import Profile from './pages/Profile';
import Academy, { Article } from './pages/Academy';
import Insights from './pages/Insights';
import { About, Contact } from './pages/Info';
import SearchPage from './pages/Search';
import Admin from './pages/Admin';
import AdminVerify from './pages/AdminVerify';
import Farmers from './pages/Farmers';
import Cart from './pages/Cart';
import { CartProvider } from './lib/cart';
import LanguageGate from './components/LanguageGate';
import { ShieldAlert, Compass } from 'lucide-react';

// [pattern, component, access] access: 'public' | 'user' | 'seller' | 'admin'
const ROUTES = [
  ['/', Home, 'public'],
  ['/market', Market, 'public'],
  ['/product/:id', ProductPage, 'public'],
  ['/seller/:id', SellerPage, 'public'],
  ['/farmers', Farmers, 'public'],
  ['/cart', Cart, 'public'],
  ['/academy', Academy, 'learn'],
  ['/academy/:slug', Article, 'learn'],
  ['/insights', Insights, 'public'],
  ['/about', About, 'public'],
  ['/contact', Contact, 'public'],
  ['/search', SearchPage, 'public'],
  ['/signin', SignIn, 'guest'],
  ['/signup', SignUp, 'guest'],
  ['/reset', Reset, 'public'],
  ['/welcome', Welcome, 'auth'],
  ['/farm', FarmHub, 'seller'],
  ['/farm/:tab', FarmHub, 'seller'],
  ['/farm/listings/new', ListingForm, 'seller'],
  ['/farm/listings/:id/edit', ListingForm, 'seller'],
  ['/orders', Orders, 'user'],
  ['/orders/:id', OrderDetail, 'user'],
  ['/messages', Messages, 'user'],
  ['/messages/:userId', Messages, 'user'],
  ['/saved', Saved, 'user'],
  ['/notifications', Notifications, 'user'],
  ['/profile', Profile, 'user'],
  ['/admin', Admin, 'admin'],
  ['/admin/:tab', Admin, 'admin'],
];

function resolve(path) {
  for (const [pattern, C, access] of ROUTES) {
    const params = match(pattern, path);
    if (params) return { C, access, params };
  }
  return null;
}

function Router() {
  const { path, query } = useRoute();
  const s = useSession();
  const t = useT();
  const hit = resolve(path);
  const { lang } = useI18n();
  useEffect(() => { trackView(path, lang); }, [path]);

  useEffect(() => {
    const splash = document.getElementById('splash');
    if (splash && !s.loading) splash.remove();
  }, [s.loading]);

  useEffect(() => {
    if (s.loading || !hit) return;
    const next = encodeURIComponent(path + (Object.keys(query).length ? '?' + new URLSearchParams(query) : ''));
    if (hit.access === 'guest' && s.user) navigate(s.profile ? (query.next ? decodeURIComponent(query.next) : '/') : '/welcome', { replace: true });
    else if (['auth', 'user', 'seller', 'admin', 'learn'].includes(hit.access) && !s.user) navigate('/signin?next=' + next, { replace: true });
    else if (s.user && !s.profile && hit.access !== 'auth' && hit.access !== 'public') navigate('/welcome?next=' + next, { replace: true });
  }, [s.loading, s.user, s.profile, hit, path, query]);

  if (s.loading) return <Loading />;
  if (!hit) return <Empty icon={Compass} title={t('err.notFound')} text={t('err.notFoundText')} action={<LinkButton href="#/">{t('nav.home')}</LinkButton>} />;
  const needUser = ['auth', 'user', 'seller', 'admin', 'learn'].includes(hit.access);
  if (needUser && !s.user) return <Loading />;
  if (needUser && hit.access !== 'auth' && !s.profile) return <Loading />;
  if (s.suspended && hit.access !== 'public' && hit.access !== 'user') {
    return <Empty icon={ShieldAlert} title={t('account.suspended')} text={t('account.suspendedText')} />;
  }
  if (hit.access === 'seller' && !s.isSeller) {
    return <Empty icon={ShieldAlert} title={t('err.sellersOnly')} text={t('err.sellersOnlyText')} action={<LinkButton href="#/profile">{t('profile.becomeSeller')}</LinkButton>} />;
  }
  if (hit.access === 'learn' && !s.canLearn) return <Empty icon={ShieldAlert} title={t('academy.restricted')} text={t('academy.restrictedText')} action={<LinkButton href="#/">{t('nav.home')}</LinkButton>} />;
  if (hit.access === 'admin' && !s.isAdmin) return <Empty icon={ShieldAlert} title={t('err.forbidden')} text={t('err.forbiddenText')} />;
  if (hit.access === 'admin' && s.needs2fa) return <AdminVerify />;
  const C = hit.C;
  return <div className="fade-up" key={path}><C params={hit.params} query={query} /></div>;
}

class Boundary extends Component {
  constructor(p) { super(p); this.state = { err: null }; }
  static getDerivedStateFromError(err) { return { err }; }
  componentDidCatch(err) { console.error(err); }
  render() {
    if (this.state.err) {
      return (
        <div className="max-w-md mx-auto p-8 text-center">
          <h1 className="text-xl font-bold text-forest-900">Something went wrong</h1>
          <p className="text-muted mt-2 text-sm">Please reload the page. If this keeps happening, contact us.</p>
          <button className="mt-4 h-11 px-5 rounded-xl bg-forest-800 text-cream font-semibold" onClick={() => location.reload()}>Reload</button>
        </div>
      );
    }
    return this.props.children;
  }
}

export default function App() {
  return (
    <Boundary>
      <I18nProvider>
        <RouterProvider>
          <SessionProvider>
            <ToastProvider>
              <CartProvider>
                <Layout>
                  <Router />
                </Layout>
                <LanguageGate />
              </CartProvider>
            </ToastProvider>
          </SessionProvider>
        </RouterProvider>
      </I18nProvider>
    </Boundary>
  );
}
