import { useEffect, useState } from 'react';
import { REGIONS } from './config';

// Live weather from Open-Meteo (free, no key). Data is real; we never invent values.
const cache = new Map();

export async function fetchWeather(lat, lon) {
  const key = lat.toFixed(2) + ',' + lon.toFixed(2);
  const hit = cache.get(key);
  if (hit && Date.now() - hit.at < 15 * 60 * 1000) return hit.data;
  const url = 'https://api.open-meteo.com/v1/forecast?latitude=' + lat + '&longitude=' + lon +
    '&current=temperature_2m,relative_humidity_2m,precipitation,wind_speed_10m,weather_code' +
    '&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_sum,precipitation_probability_max' +
    '&timezone=auto&forecast_days=7';
  const res = await fetch(url);
  if (!res.ok) throw new Error('weather');
  const data = await res.json();
  cache.set(key, { at: Date.now(), data });
  return data;
}

export function regionCoords(name) {
  return REGIONS.find((r) => r.name === name) || REGIONS.find((r) => r.name === 'Greater Accra');
}

export function useWeather(regionName) {
  const [state, setState] = useState({ loading: true, data: null, error: null });
  useEffect(() => {
    let live = true;
    const r = regionCoords(regionName);
    setState((s) => ({ ...s, loading: true, error: null }));
    fetchWeather(r.lat, r.lon)
      .then((data) => live && setState({ loading: false, data, error: null }))
      .catch(() => live && setState({ loading: false, data: null, error: 'weather.unavailable' }));
    return () => { live = false; };
  }, [regionName]);
  return state;
}

// WMO weather codes grouped into a few simple conditions.
export function condition(code) {
  if (code === 0) return 'clear';
  if ([1, 2].includes(code)) return 'partly';
  if (code === 3) return 'cloudy';
  if ([45, 48].includes(code)) return 'fog';
  if ([51, 53, 55, 56, 57].includes(code)) return 'drizzle';
  if ([61, 63, 65, 66, 67, 80, 81, 82].includes(code)) return 'rain';
  if ([95, 96, 99].includes(code)) return 'storm';
  return 'cloudy';
}
