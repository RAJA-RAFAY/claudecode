/* =============================================================================
   Weather
   ---------------------------------------------------------------------------
   Backed by Open-Meteo, which needs no API key and no account. Two deliberate
   privacy choices:

     · GlassOS never asks for the geolocation permission. The user picks a city
       by name; the first guess comes from the time zone the browser already
       reports, which involves no network call and no coordinates.
     · Only the chosen city's rounded coordinates leave the browser, and only
       while the weather widget is switched on.

   Responses are cached for fifteen minutes in extension storage.
   ========================================================================== */
import { load, save } from './storage';
import { hasPermission, requestPermission } from './browser';

/**
 * Open-Meteo serves permissive CORS headers, so these are normally reachable
 * with no host permission at all. They are declared as optional origins so
 * that if a request is ever blocked (by a stricter browser policy, or an
 * enterprise rule) GlassOS can offer to ask for access instead of simply
 * showing an error it cannot act on.
 */
export const WEATHER_ORIGINS = [
  'https://api.open-meteo.com/*',
  'https://geocoding-api.open-meteo.com/*',
];

export const hasWeatherAccess = (): Promise<boolean> =>
  hasPermission(WEATHER_ORIGINS as string[]);

export const requestWeatherAccess = (): Promise<boolean> =>
  requestPermission(WEATHER_ORIGINS as string[]);

export interface Place { name: string; lat: number; lon: number; country?: string }

export interface Forecast {
  tempNow: number;
  high: number;
  low: number;
  code: number;
  isDay: boolean;
  hourly: Array<{ time: number; temp: number; code: number; isDay: boolean }>;
  fetchedAt: number;
  place: string;
}

const CACHE_KEY = 'weatherCache';
const TTL = 15 * 60 * 1000;

/** WMO weather codes → a short label and the icon name used by the widget. */
export function describe(code: number): { label: string; icon: WeatherIcon } {
  if (code === 0) return { label: 'Clear', icon: 'sun' };
  if (code === 1) return { label: 'Mostly Clear', icon: 'sun-cloud' };
  if (code === 2) return { label: 'Partly Cloudy', icon: 'sun-cloud' };
  if (code === 3) return { label: 'Cloudy', icon: 'cloud' };
  if (code === 45 || code === 48) return { label: 'Fog', icon: 'fog' };
  if (code >= 51 && code <= 57) return { label: 'Drizzle', icon: 'drizzle' };
  if (code >= 61 && code <= 67) return { label: 'Rain', icon: 'rain' };
  if (code >= 71 && code <= 77) return { label: 'Snow', icon: 'snow' };
  if (code >= 80 && code <= 82) return { label: 'Showers', icon: 'rain' };
  if (code === 85 || code === 86) return { label: 'Snow Showers', icon: 'snow' };
  if (code >= 95) return { label: 'Thunderstorms', icon: 'storm' };
  return { label: 'Unknown', icon: 'cloud' };
}

export type WeatherIcon =
  | 'sun' | 'sun-cloud' | 'cloud' | 'fog' | 'drizzle' | 'rain' | 'snow' | 'storm';

/** A first guess at the user's city, derived from the time zone alone. */
export function guessPlaceFromTimeZone(): string {
  try {
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
    const city = tz.split('/').pop();
    return city ? city.replace(/_/g, ' ') : 'London';
  } catch {
    return 'London';
  }
}

export async function searchPlaces(query: string, signal?: AbortSignal): Promise<Place[]> {
  const q = query.trim();
  if (q.length < 2) return [];
  const url = new URL('https://geocoding-api.open-meteo.com/v1/search');
  url.searchParams.set('name', q);
  url.searchParams.set('count', '6');
  url.searchParams.set('language', 'en');
  url.searchParams.set('format', 'json');
  const res = await fetch(url, { signal });
  if (!res.ok) throw new Error(`Geocoding failed (${res.status})`);
  const json = (await res.json()) as {
    results?: Array<{ name: string; latitude: number; longitude: number; country?: string; admin1?: string }>;
  };
  return (json.results ?? []).map((r) => ({
    name: r.admin1 && r.admin1 !== r.name ? `${r.name}, ${r.admin1}` : r.name,
    lat: r.latitude,
    lon: r.longitude,
    country: r.country,
  }));
}

export async function getForecast(place: Place, unit: 'celsius' | 'fahrenheit'): Promise<Forecast> {
  const cacheId = `${place.lat.toFixed(2)},${place.lon.toFixed(2)},${unit}`;
  const cached = await load<Record<string, Forecast>>(CACHE_KEY, {});
  const hit = cached[cacheId];
  if (hit && Date.now() - hit.fetchedAt < TTL) return hit;

  const url = new URL('https://api.open-meteo.com/v1/forecast');
  // Coordinates are rounded to two decimals (roughly a kilometre) which is
  // plenty for a forecast and well short of pinpointing anyone.
  url.searchParams.set('latitude', place.lat.toFixed(2));
  url.searchParams.set('longitude', place.lon.toFixed(2));
  url.searchParams.set('current', 'temperature_2m,weather_code,is_day');
  url.searchParams.set('hourly', 'temperature_2m,weather_code,is_day');
  url.searchParams.set('daily', 'temperature_2m_max,temperature_2m_min');
  url.searchParams.set('forecast_days', '2');
  url.searchParams.set('timezone', 'auto');
  if (unit === 'fahrenheit') url.searchParams.set('temperature_unit', 'fahrenheit');

  const res = await fetch(url);
  if (!res.ok) throw new Error(`Forecast failed (${res.status})`);
  const j = (await res.json()) as {
    current: { temperature_2m: number; weather_code: number; is_day: number };
    hourly: { time: string[]; temperature_2m: number[]; weather_code: number[]; is_day: number[] };
    daily: { temperature_2m_max: number[]; temperature_2m_min: number[] };
  };

  const nowMs = Date.now();
  const hourly = j.hourly.time
    .map((t, i) => ({
      time: new Date(t).getTime(),
      temp: Math.round(j.hourly.temperature_2m[i]),
      code: j.hourly.weather_code[i],
      isDay: j.hourly.is_day[i] === 1,
    }))
    // The API returns the whole day from midnight; keep the next six hours.
    .filter((h) => h.time >= nowMs - 30 * 60 * 1000)
    .slice(0, 6);

  const forecast: Forecast = {
    tempNow: Math.round(j.current.temperature_2m),
    high: Math.round(j.daily.temperature_2m_max[0]),
    low: Math.round(j.daily.temperature_2m_min[0]),
    code: j.current.weather_code,
    isDay: j.current.is_day === 1,
    hourly,
    fetchedAt: Date.now(),
    place: place.name,
  };

  await save(CACHE_KEY, { ...cached, [cacheId]: forecast });
  return forecast;
}
