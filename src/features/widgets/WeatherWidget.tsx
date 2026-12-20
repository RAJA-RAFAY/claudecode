import { useEffect, useMemo, useRef, useState } from 'react';
import { MapPin, RefreshCw, Search } from 'lucide-react';
import { Widget } from './Widget';
import { WeatherGlyph } from './WeatherGlyph';
import { useSettings } from '@/store/settings';
import { useAsync, useDebounced } from '@/lib/hooks';
import {
  describe, getForecast, guessPlaceFromTimeZone, hasWeatherAccess, requestWeatherAccess,
  searchPlaces, type Forecast, type Place,
} from '@/lib/weather';
import { isExtension } from '@/lib/browser';

/** Weather, from Open-Meteo. No API key, no geolocation prompt, no account. */
export function WeatherWidget({ span }: { span: 1 | 2 }) {
  const { settings, update } = useSettings();
  const { weather } = settings;
  const [picking, setPicking] = useState(false);

  const place = weather.place;
  const { data, loading, error, reload } = useAsync<Forecast | null>(
    () => (place ? getForecast(place, weather.unit) : Promise.resolve(null)),
    [place?.lat, place?.lon, weather.unit],
    null,
  );

  const unitLabel = weather.unit === 'celsius' ? '°' : '°';
  const cond = data ? describe(data.code) : null;

  const hourFmt = useMemo(
    () => new Intl.DateTimeFormat(undefined, { hour: 'numeric', hour12: settings.clock.format === '12h' }),
    [settings.clock.format],
  );

  if (!place || picking) {
    return (
      <Widget span={span} label="Weather" title="Weather">
        <PlacePicker
          onPick={(p) => {
            update({ weather: { ...weather, place: p } });
            setPicking(false);
          }}
          onCancel={place ? () => setPicking(false) : undefined}
        />
      </Widget>
    );
  }

  return (
    <Widget
      span={span}
      label={`Weather in ${place.name}`}
      trailing={
        <div className="widget-actions">
          <button type="button" className="iconbtn iconbtn--xs" aria-label="Change location" onClick={() => setPicking(true)}>
            <MapPin size={13} />
          </button>
          <button type="button" className="iconbtn iconbtn--xs" aria-label="Refresh weather" onClick={reload}>
            <RefreshCw size={13} className={loading ? 'spin' : undefined} />
          </button>
        </div>
      }
    >
      {error && <NetworkRecovery onRetry={reload} />}
      {!error && !data && <p className="widget-empty">{loading ? 'Loading…' : 'No data'}</p>}

      {data && cond && (
        <>
          <div className="wx-top">
            <div className="wx-left">
              <div className="wx-place truncate">{place.name}</div>
              <div className="wx-temp t-num">
                {data.tempNow}
                <span className="wx-deg">{unitLabel}</span>
              </div>
            </div>
            <div className="wx-right">
              <WeatherGlyph icon={cond.icon} isDay={data.isDay} size={30} className="wx-glyph" />
              <div className="wx-cond">{cond.label}</div>
              <div className="wx-hilo t-num">
                H:{data.high}
                {unitLabel} L:{data.low}
                {unitLabel}
              </div>
            </div>
          </div>

          {data.hourly.length > 0 && (
            <ul className="wx-hours" aria-label="Hourly forecast">
              {data.hourly.map((h) => {
                const c = describe(h.code);
                return (
                  <li key={h.time} className="wx-hour">
                    <span className="wx-hour-label">{hourFmt.format(h.time)}</span>
                    <WeatherGlyph icon={c.icon} isDay={h.isDay} size={17} />
                    <span className="wx-hour-temp t-num">
                      {h.temp}
                      {unitLabel}
                    </span>
                  </li>
                );
              })}
            </ul>
          )}
        </>
      )}
    </Widget>
  );
}

/**
 * Shown when a forecast request fails.
 *
 * Open-Meteo normally needs no host permission, so the usual cause is simply
 * being offline, but a blocked origin looks identical from here. Rather than
 * leaving a dead error message, this offers the one action that could fix it.
 */
function NetworkRecovery({ onRetry }: { onRetry: () => void }) {
  const [granted, setGranted] = useState<boolean | null>(null);

  useEffect(() => {
    let alive = true;
    void hasWeatherAccess().then((ok) => alive && setGranted(ok));
    return () => {
      alive = false;
    };
  }, []);

  return (
    <div className="perm">
      <p className="perm-text">Could not reach the forecast service.</p>
      <div className="st-actions">
        <button type="button" className="btn btn--sm" onClick={onRetry}>
          Try again
        </button>
        {isExtension && granted === false && (
          <button
            type="button"
            className="btn btn--sm btn--accent"
            onClick={async () => {
              if (await requestWeatherAccess()) {
                setGranted(true);
                onRetry();
              }
            }}
          >
            Allow access
          </button>
        )}
      </div>
    </div>
  );
}

/** City search, backed by the Open-Meteo geocoder. */
function PlacePicker({ onPick, onCancel }: { onPick: (p: Place) => void; onCancel?: () => void }) {
  const [q, setQ] = useState(() => guessPlaceFromTimeZone());
  const [results, setResults] = useState<Place[]>([]);
  const [state, setState] = useState<'idle' | 'loading' | 'error'>('idle');
  const debounced = useDebounced(q, 300);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (debounced.trim().length < 2) {
      setResults([]);
      return;
    }
    const ac = new AbortController();
    setState('loading');
    searchPlaces(debounced, ac.signal)
      .then((r) => {
        setResults(r);
        setState('idle');
      })
      .catch((e: unknown) => {
        if ((e as Error)?.name !== 'AbortError') setState('error');
      });
    return () => ac.abort();
  }, [debounced]);

  return (
    <div className="wx-picker">
      <label className="field">
        <Search size={14} aria-hidden="true" />
        <input
          ref={inputRef}
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Search for a city"
          aria-label="Search for a city"
          spellCheck={false}
        />
      </label>
      {state === 'error' && <NetworkRecovery onRetry={() => setQ((v) => `${v} `.trim())} />}
      <ul className="wx-results">
        {results.map((p) => (
          <li key={`${p.lat},${p.lon}`}>
            <button type="button" className="menu-item" onClick={() => onPick(p)}>
              <MapPin size={13} />
              <span className="truncate">{p.name}</span>
              <span className="menu-item-trail">{p.country}</span>
            </button>
          </li>
        ))}
      </ul>
      {onCancel && (
        <button type="button" className="btn btn--sm btn--ghost" onClick={onCancel}>
          Cancel
        </button>
      )}
      <p className="wx-note">
        Only the city you choose is sent to Open-Meteo. GlassOS never asks for your location.
      </p>
    </div>
  );
}
