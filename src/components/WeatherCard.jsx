import { Sun, CloudSun, Cloud, CloudFog, CloudDrizzle, CloudRain, CloudLightning, Droplets, Wind, Umbrella, MapPin } from 'lucide-react';
import { useT } from '../lib/i18n';
import { useWeather, condition } from '../lib/weather';
import { cx, Skeleton } from './ui';

const ICON = { clear: Sun, partly: CloudSun, cloudy: Cloud, fog: CloudFog, drizzle: CloudDrizzle, rain: CloudRain, storm: CloudLightning };
export const WxIcon = ({ code, className }) => { const I = ICON[condition(code)] || Cloud; return <I className={className} aria-hidden />; };

export default function WeatherCard({ region, className, compact }) {
  const t = useT();
  const { loading, data, error } = useWeather(region);
  if (loading) return <Skeleton className={cx('h-40 rounded-3xl', className)} />;
  if (error || !data) {
    return <div className={cx('rounded-3xl bg-forest-900 text-cream p-5 text-sm', className)}>{t('weather.unavailable')}</div>;
  }
  const c = data.current;
  return (
    <div className={cx('rounded-3xl bg-forest-900 text-cream p-4 sm:p-5 relative overflow-hidden max-w-full min-w-0', className)}>
      <div className="absolute -right-8 -top-8 h-40 w-40 rounded-full bg-gold-400/20" aria-hidden />
      <div className="relative flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex items-center gap-1.5 text-sm text-cream/80"><MapPin className="h-4 w-4" aria-hidden />{region || 'Greater Accra'}</div>
          <div className="mt-1 flex items-end gap-2">
            <span className="text-5xl font-bold tracking-tight">{Math.round(c.temperature_2m)}°</span>
            <span className="pb-2 text-sm font-semibold">{t('wx.' + condition(c.weather_code))}</span>
          </div>
        </div>
        <WxIcon code={c.weather_code} className="h-14 w-14 text-gold-400" />
      </div>
      <div className="relative mt-4 grid grid-cols-3 gap-1.5 sm:gap-2 text-[11px] sm:text-xs">
        <div className="rounded-2xl bg-white/10 p-2 sm:p-2.5 min-w-0"><Droplets className="h-4 w-4 mb-1 text-leaf-400" aria-hidden />{c.relative_humidity_2m}%<div className="text-cream/70">{t('weather.humidity')}</div></div>
        <div className="rounded-2xl bg-white/10 p-2 sm:p-2.5 min-w-0"><Umbrella className="h-4 w-4 mb-1 text-leaf-400" aria-hidden />{c.precipitation} mm<div className="text-cream/70">{t('weather.rain')}</div></div>
        <div className="rounded-2xl bg-white/10 p-2 sm:p-2.5 min-w-0"><Wind className="h-4 w-4 mb-1 text-leaf-400" aria-hidden />{Math.round(c.wind_speed_10m)} km/h<div className="text-cream/70">{t('weather.wind')}</div></div>
      </div>
      {!compact && data.daily && (
        <div className="relative mt-4 flex gap-2 overflow-x-auto no-scrollbar">
          {data.daily.time.map((d, i) => (
            <div key={d} className="shrink-0 w-[3.75rem] sm:w-16 rounded-2xl bg-white/5 p-2 text-center text-xs">
              <div className="text-cream/70">{new Date(d).toLocaleDateString(undefined, { weekday: 'short' })}</div>
              <WxIcon code={data.daily.weather_code[i]} className="h-5 w-5 mx-auto my-1 text-gold-400" />
              <div className="font-semibold">{Math.round(data.daily.temperature_2m_max[i])}°<span className="text-cream/60"> {Math.round(data.daily.temperature_2m_min[i])}°</span></div>
              <div className="text-leaf-400">{data.daily.precipitation_probability_max?.[i] ?? 0}%</div>
            </div>
          ))}
        </div>
      )}
      <div className="relative mt-3 text-[10px] text-cream/50">{t('weather.source')}</div>
    </div>
  );
}
