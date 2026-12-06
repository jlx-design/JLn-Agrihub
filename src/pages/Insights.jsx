import { useEffect, useMemo, useState } from 'react';
import { CloudSun, CalendarRange, Sprout, BarChart3, Info } from 'lucide-react';
import { useT } from '../lib/i18n';
import { useSession } from '../lib/session';
import { neon, q } from '../lib/neon';
import { REGIONS } from '../lib/config';
import { money } from '../lib/format';
import { Card, Empty, Field, PageHeader, cx } from '../components/ui';
import { RegionSelect } from '../components/forms';
import WeatherCard from '../components/WeatherCard';

// General seasonal patterns for Ghana (educational, not a forecast).
// South & middle belt: two rainy seasons. North: one rainy season.
const CAL = {
  bimodal: ['dry', 'dry', 'prep', 'major', 'major', 'major', 'major', 'break', 'minor', 'minor', 'minor', 'dry'],
  unimodal: ['dry', 'dry', 'dry', 'prep', 'prep', 'rain', 'rain', 'rain', 'rain', 'rain', 'harvest', 'dry'],
};
const CROPS = {
  bimodal: ['maize', 'cassava', 'plantain', 'cocoyam', 'tomato', 'pepper', 'garden_egg', 'okra'],
  unimodal: ['maize', 'sorghum', 'millet', 'groundnut', 'soybean', 'cowpea', 'yam', 'rice'],
};
const TONE = { dry: 'bg-gold-100 text-gold-600', prep: 'bg-sand text-forest-800', major: 'bg-leaf-500 text-forest-950', minor: 'bg-leaf-200 text-forest-900', break: 'bg-gold-100 text-gold-600', rain: 'bg-leaf-500 text-forest-950', harvest: 'bg-gold-400 text-forest-950' };

export default function Insights() {
  const t = useT();
  const { profile } = useSession();
  const [region, setRegion] = useState(profile?.region || 'Greater Accra');
  const [prices, setPrices] = useState(null);
  const zone = REGIONS.find((r) => r.name === region)?.zone === 'north' ? 'unimodal' : 'bimodal';
  const month = new Date().getMonth();
  const phase = CAL[zone][month];

  useEffect(() => {
    q(neon.from('products').select('category,price,unit,kind').eq('moderation', 'approved').eq('status', 'active').limit(1000))
      .then(setPrices).catch(() => setPrices([]));
  }, []);
  const market = useMemo(() => {
    const m = {};
    for (const p of prices || []) {
      const k = p.category + '|' + p.unit;
      (m[k] = m[k] || { category: p.category, unit: p.unit, n: 0, sum: 0, min: Infinity, max: 0 });
      const x = m[k]; const v = Number(p.price);
      x.n++; x.sum += v; x.min = Math.min(x.min, v); x.max = Math.max(x.max, v);
    }
    return Object.values(m).sort((a, b) => b.n - a.n).slice(0, 12);
  }, [prices]);

  return (
    <div className="max-w-6xl mx-auto px-4 pt-5">
      <PageHeader title={t('insights.title')} subtitle={t('insights.subtitle')} />
      <div className="grid gap-4 grid-cols-[minmax(0,1fr)] lg:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)]">
        <div className="space-y-3 min-w-0">
          <Field label={t('form.region')}><RegionSelect value={region} onChange={(r) => setRegion(r || 'Greater Accra')} allowEmpty={false} /></Field>
          <WeatherCard region={region} />
        </div>
        <div className="space-y-4 min-w-0">
          <Card className="p-5">
            <h2 className="font-bold text-forest-900 flex items-center gap-2"><CalendarRange className="h-5 w-5 text-leaf-600" />{t('insights.calendar')}</h2>
            <p className="text-xs text-muted mt-1">{t('insights.zone.' + zone)}</p>
            <div className="mt-4 grid grid-cols-6 sm:grid-cols-12 gap-1">
              {CAL[zone].map((p, i) => (
                <div key={i} className={cx('rounded-lg p-1.5 text-center', TONE[p], i === month && 'ring-2 ring-forest-900')}>
                  <div className="text-[10px] font-bold">{new Date(2024, i, 1).toLocaleDateString(undefined, { month: 'short' })}</div>
                </div>
              ))}
            </div>
            <div className="mt-3 flex flex-wrap gap-2 text-[11px]">
              {[...new Set(CAL[zone])].map((p) => <span key={p} className={cx('rounded-full px-2 py-0.5 font-semibold', TONE[p])}>{t('season.' + p)}</span>)}
            </div>
            <div className="mt-4 rounded-2xl bg-leaf-50 border border-leaf-200 p-4">
              <div className="text-xs font-semibold uppercase tracking-wide text-leaf-600">{t('insights.now')}</div>
              <div className="font-bold text-forest-900 mt-0.5">{t('season.' + phase)}</div>
              <p className="text-sm text-ink/85 mt-1">{t('advice.' + phase)}</p>
            </div>
          </Card>
          <Card className="p-5">
            <h2 className="font-bold text-forest-900 flex items-center gap-2"><Sprout className="h-5 w-5 text-leaf-600" />{t('insights.crops')}</h2>
            <p className="text-xs text-muted mt-1">{t('insights.cropsHint')}</p>
            <div className="mt-3 flex flex-wrap gap-2">{CROPS[zone].map((c) => <span key={c} className="rounded-full bg-white border border-line px-3 py-1.5 text-sm font-semibold text-forest-900">{t('crop.name.' + c)}</span>)}</div>
          </Card>
        </div>
      </div>

      <Card className="p-5 mt-4">
        <h2 className="font-bold text-forest-900 flex items-center gap-2"><BarChart3 className="h-5 w-5 text-gold-500" />{t('insights.market')}</h2>
        <p className="text-xs text-muted mt-1">{t('insights.marketHint')}</p>
        {prices === null ? <p className="text-sm text-muted mt-4">{t('common.loading')}</p> : market.length === 0 ? <Empty icon={BarChart3} title={t('insights.noMarket')} /> : (
          <div className="overflow-x-auto mt-3"><table className="w-full text-sm">
            <thead className="text-left text-xs text-muted"><tr><th className="py-2">{t('filter.category')}</th><th>{t('listing.unit')}</th><th className="text-right">{t('insights.avg')}</th><th className="text-right">{t('insights.range')}</th><th className="text-right">{t('insights.listings')}</th></tr></thead>
            <tbody className="divide-y divide-line/70">{market.map((m) => (
              <tr key={m.category + m.unit}><td className="py-2">{t('cat.' + m.category)}</td><td>{m.unit}</td><td className="text-right font-semibold">{money(m.sum / m.n)}</td><td className="text-right text-muted">{money(m.min)} – {money(m.max)}</td><td className="text-right">{m.n}</td></tr>
            ))}</tbody>
          </table></div>
        )}
      </Card>
      <p className="mt-3 text-xs text-muted flex gap-1.5"><Info className="h-4 w-4 shrink-0" />{t('insights.disclaimer')}</p>
    </div>
  );
}
