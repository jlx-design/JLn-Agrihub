import { useCallback, useEffect, useState } from 'react';
import { Wheat, Carrot, Apple, Sprout, Beef, Egg, Fish, Package, FlaskConical, Wrench, Tractor, Truck, Heart, MapPin, Star, ShoppingCart, ArrowRight } from 'lucide-react';
import { IMAGES } from '../lib/config';
import { useCart } from '../lib/cart';
import { Link, navigate } from '../lib/router';
import { useT } from '../lib/i18n';
import { useSession } from '../lib/session';
import { neon, q } from '../lib/neon';
import { money, num } from '../lib/format';
import { Img, Verified, cx, useToast, Avatar } from './ui';

const ICONS = { wheat: Wheat, carrot: Carrot, apple: Apple, sprout: Sprout, beef: Beef, egg: Egg, fish: Fish, package: Package, flask: FlaskConical, wrench: Wrench, tractor: Tractor, truck: Truck };
export const CatIcon = ({ name, className }) => { const I = ICONS[name] || Sprout; return <I className={className} aria-hidden />; };

let catCache = null;
export const catImage = (id) => catCache?.find((c) => c.id === id)?.image_url || null;

export function useCategories() {
  const [cats, setCats] = useState(catCache || []);
  useEffect(() => {
    if (catCache) return;
    q(neon.from('categories').select('*').eq('active', true).order('sort')).then((c) => { catCache = c; setCats(c); }).catch(() => {});
  }, []);
  return cats;
}

// Favourites for the signed-in user, shared across the page.
let favSet = null;
const favListeners = new Set();
export function useFavorites() {
  const { user } = useSession();
  const [, force] = useState(0);
  useEffect(() => {
    const l = () => force((x) => x + 1);
    favListeners.add(l);
    if (user && !favSet) {
      favSet = new Set();
      q(neon.from('favorites').select('product_id')).then((rows) => { favSet = new Set(rows.map((r) => r.product_id)); favListeners.forEach((f) => f()); }).catch(() => {});
    }
    if (!user) favSet = null;
    return () => favListeners.delete(l);
  }, [user]);
  const toggle = useCallback(async (id) => {
    if (!user) { navigate('/signin?next=' + encodeURIComponent('/product/' + id)); return; }
    favSet = favSet || new Set();
    const on = favSet.has(id);
    on ? favSet.delete(id) : favSet.add(id);
    favListeners.forEach((f) => f());
    try {
      if (on) await q(neon.from('favorites').delete().eq('product_id', id));
      else await q(neon.from('favorites').insert({ product_id: id }));
    } catch (e) {
      on ? favSet.add(id) : favSet.delete(id);
      favListeners.forEach((f) => f());
      throw e;
    }
    return !on;
  }, [user]);
  return { has: (id) => !!favSet?.has(id), toggle };
}

export function FavButton({ id, className }) {
  const t = useT();
  const toast = useToast();
  const { has, toggle } = useFavorites();
  const on = has(id);
  return (
    <button
      onClick={async (e) => { e.preventDefault(); e.stopPropagation(); try { const r = await toggle(id); if (r !== undefined) toast(r ? t('fav.added') : t('fav.removed')); } catch (err) { toast(t(err.message), 'error'); } }}
      aria-pressed={on} aria-label={on ? t('fav.remove') : t('fav.add')}
      className={cx('h-9 w-9 rounded-full bg-white/95 shadow flex items-center justify-center transition active:scale-90', className)}>
      <Heart className={cx('h-[18px] w-[18px]', on ? 'fill-red-500 text-red-500' : 'text-forest-900')} />
    </button>
  );
}

export const PRODUCT_SELECT = 'id,name,price,unit,quantity_available,min_order,images,category,kind,status,region,created_at,user_id,seller_id,seller:sellers(id,name,verification_status,seller_type,region)';

export function ProductCard({ p }) {
  const t = useT();
  const soldOut = p.status === 'sold_out' || (p.kind === 'product' && Number(p.quantity_available) <= 0);
  return (
    <Link to={'/product/' + p.id} className="group block bg-white rounded-2xl shadow-card border border-line/60 overflow-hidden hover:-translate-y-0.5 transition">
      <div className="relative aspect-[4/3]">
        <Img src={p.images?.[0] || catImage(p.category)} alt={p.name} className="h-full w-full" />
        <FavButton id={p.id} className="absolute top-2 right-2" />
        {soldOut && <span className="absolute left-2 top-2 rounded-full bg-forest-950/80 text-cream text-[11px] font-semibold px-2 py-0.5">{t('product.soldOut')}</span>}
        {p.kind === 'service' && <span className="absolute left-2 top-2 rounded-full bg-gold-400 text-forest-950 text-[11px] font-semibold px-2 py-0.5">{t('product.service')}</span>}
      </div>
      <div className="p-3">
        <h3 className="text-[14px] sm:text-[15px] font-semibold text-forest-900 leading-snug line-clamp-2 min-h-[2.6em]">{p.name}</h3>
        <div className="mt-1 flex items-baseline gap-1">
          <span className="text-[15px] font-bold text-forest-800 tabular-nums">{money(p.price)}</span>
          <span className="text-xs text-muted">/ {t('unit.' + p.unit) === 'unit.' + p.unit ? p.unit : t('unit.' + p.unit)}</span>
        </div>
        <div className="mt-1.5 flex items-center gap-1 text-xs text-muted min-w-0">
          <MapPin className="h-3.5 w-3.5 shrink-0" aria-hidden /><span className="truncate">{p.region || p.seller?.region}</span>
        </div>
        {p.seller && (
          <div className="mt-0.5 flex items-center gap-1.5 text-xs font-medium text-forest-800 min-w-0">
            <span className="truncate font-semibold">{p.seller.name}</span><Verified status={p.seller.verification_status} compact />
          </div>
        )}
        <div className="mt-2 flex items-center justify-between gap-2">
          {p.kind === 'product' && !soldOut ? <span className="text-[11px] text-muted truncate">{t('product.available', { n: num(p.quantity_available), unit: p.unit })}</span> : <span />}
          {!soldOut && <AddToCart p={p} />}
        </div>
      </div>
    </Link>
  );
}

export function AddToCart({ p, className, label }) {
  const t = useT();
  const toast = useToast();
  const { add } = useCart();
  return (
    <button onClick={(e) => { e.preventDefault(); e.stopPropagation(); add(p); toast(t('cart.added', { name: p.name })); }}
      aria-label={t('cart.add')} className={cx('shrink-0 inline-flex items-center justify-center gap-1.5 rounded-full bg-forest-800 text-cream font-semibold hover:bg-forest-700 active:scale-95 transition', label ? 'h-11 px-4 text-[15px] rounded-xl' : 'h-8 w-8', className)}>
      <ShoppingCart className={label ? 'h-5 w-5' : 'h-4 w-4'} />{label}
    </button>
  );
}

export function Stars({ value = 0, count, size = 14 }) {
  const v = Math.round(Number(value) * 2) / 2;
  return (
    <span className="inline-flex items-center gap-0.5" aria-label={`${Number(value).toFixed(1)} / 5`}>
      {[1, 2, 3, 4, 5].map((i) => <Star key={i} style={{ width: size, height: size }} className={i <= v ? 'fill-gold-400 text-gold-400' : 'text-line'} aria-hidden />)}
      {count != null && <span className="text-xs text-muted ml-1">({count})</span>}
    </span>
  );
}

export function FarmerCard({ s }) {
  const t = useT();
  return (
    <Link to={'/seller/' + s.id} className="block h-full rounded-2xl bg-white border border-line/70 shadow-card overflow-hidden hover:-translate-y-0.5 transition">
      <div className="relative h-28">
        <Img src={s.cover_url || IMAGES.farmCover} alt="" className="h-full w-full" />
        <div className="absolute -bottom-6 left-4"><Avatar src={s.photo_url} name={s.name} size={52} className="ring-4 ring-white" /></div>
      </div>
      <div className="p-4 pt-8">
        <div className="flex items-center gap-1.5 min-w-0"><h3 className="t-h3 text-forest-900 truncate">{s.name}</h3><Verified status={s.verification_status} compact /></div>
        <p className="text-xs text-muted mt-0.5 flex items-center gap-1"><MapPin className="h-3 w-3" />{s.location_label || s.region}</p>
        {(s.farm_types?.length > 0 || s.services?.length > 0) && <p className="text-xs text-muted mt-1 truncate">{(s.farm_types?.length ? s.farm_types.map((x) => t('farmType.' + x)) : s.services).join(' · ')}</p>}
        {s.bio && <p className="text-[13px] text-ink/75 mt-1.5 line-clamp-2">{s.bio}</p>}
        <div className="mt-3 flex items-center justify-between">
          <Stars value={s.rating} count={s.review_count} size={13} />
          <span className="text-xs font-semibold text-leaf-600 inline-flex items-center gap-1">{t('farmers.view')}<ArrowRight className="h-3.5 w-3.5" /></span>
        </div>
      </div>
    </Link>
  );
}

export const SELLER_SELECT = 'id,name,seller_type,region,location_label,photo_url,cover_url,bio,farm_types,services,verification_status,rating,review_count,created_at';

export function ProductGrid({ items }) {
  return <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4">{items.map((p) => <ProductCard key={p.id} p={p} />)}</div>;
}

export function ProductSkeletons({ n = 8 }) {
  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4">
      {Array.from({ length: n }).map((_, i) => <div key={i} className="rounded-2xl bg-white border border-line/60 overflow-hidden"><div className="aspect-[4/3] bg-sand animate-pulse" /><div className="p-3 space-y-2"><div className="h-4 bg-sand rounded animate-pulse" /><div className="h-4 w-1/2 bg-sand rounded animate-pulse" /></div></div>)}
    </div>
  );
}
